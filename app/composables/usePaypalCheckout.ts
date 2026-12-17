/**
 * PayPal JS SDK helpers shared by /plan-checkout and /shop/checkout.
 *
 * Two flows run on the same Medusa provider (pp_paypal_paypal):
 *   card   — PayPal Card Fields (hosted card inputs, 3DS policy). The order is
 *            created bound to a card payment source.
 *   wallet — PayPal account checkout. The payment session is created with
 *            data.paypal_flow = 'wallet', so the order has a PayPal payment
 *            source; PayPal's own button opens the PayPal login window and,
 *            once the buyer approves, /complete authorizes the order.
 * Switching flow creates a new payment session (Medusa replaces the old one).
 */
export type PaypalFlow = 'card' | 'wallet'

type Fetcher = <T = any>(path: string, opts?: any) => Promise<T>

export function loadPayPalSDK(clientId: string, clientToken: string, currency: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const w = window as any
    if (w.paypal) return resolve(w.paypal)
    const script = document.createElement('script')
    script.src = 'https://www.paypal.com/sdk/js?' + new URLSearchParams({
      'client-id': clientId,
      components: 'buttons,card-fields',
      currency,
      intent: 'authorize',
    }).toString()
    script.setAttribute('data-client-token', clientToken)
    script.onload = () => resolve(w.paypal)
    script.onerror = () => reject(new Error('Failed to load PayPal SDK'))
    document.head.appendChild(script)
  })
}

/** Create (or replace) the cart's PayPal payment session; returns the PayPal order id. */
export async function createPaypalSession(medusaFetch: Fetcher, cartId: string, flow: PaypalFlow): Promise<string> {
  const pc = await medusaFetch<{ payment_collection: any }>('/store/payment-collections', {
    method: 'POST',
    body: { cart_id: cartId },
  })
  const res = await medusaFetch<{ payment_collection: any }>(
    `/store/payment-collections/${pc.payment_collection.id}/payment-sessions`,
    {
      method: 'POST',
      body: { provider_id: 'pp_paypal_paypal', ...(flow === 'wallet' ? { data: { paypal_flow: 'wallet' } } : {}) },
    },
  )
  const session = (res.payment_collection.payment_sessions || []).find(
    (s: any) => s.provider_id === 'pp_paypal_paypal',
  )
  const orderId = session?.data?.id
  if (!orderId) throw new Error('PayPal payment could not be started.')
  return orderId
}

export async function getPaypalClientToken(medusaFetch: Fetcher): Promise<string> {
  const res = await medusaFetch<{ client_token: string }>('/store/paypal/client-token', { method: 'POST', body: {} })
  return res.client_token
}

/**
 * Render PayPal's own checkout button (PayPal account only — PayPal's
 * "Debit or Credit Card" button is not shown) into `selector`.
 */
export async function renderPaypalButton(paypal: any, selector: string, handlers: {
  orderId: string
  onApprove: (data: any) => Promise<void> | void
  onCancel?: () => void
  onError?: (err: any) => void
}): Promise<any> {
  if (!paypal?.Buttons) throw new Error('PayPal checkout is not available.')
  const el = document.querySelector(selector)
  if (el) el.innerHTML = ''
  const buttons = paypal.Buttons({
    fundingSource: paypal.FUNDING.PAYPAL,
    style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal', height: 48 },
    createOrder: () => handlers.orderId,
    onApprove: (data: any) => handlers.onApprove(data),
    onCancel: () => handlers.onCancel?.(),
    onError: (err: any) => handlers.onError?.(err),
  })
  if (!buttons.isEligible()) throw new Error('PayPal checkout is not available for this payment.')
  await buttons.render(selector)
  return buttons
}
