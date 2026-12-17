import { MEDUSA_PUBLISHABLE_KEY } from '~/variables'

/**
 * HitPay checkout (PH / PHP carts) — redirect + webhook flow. Replaces the
 * Xendit e-wallet flow.
 *
 * Medusa's HitPay provider creates a HitPay payment request and returns its
 * hosted checkout URL on session.data.checkout_url. HitPay sends the customer
 * back to /checkout/hitpay/return (it appends ?reference=<request id>&status=),
 * which reads the localStorage marker below to resume and complete the cart.
 * The Medusa /hooks/hitpay webhook also completes the cart, so an order is
 * placed even when the customer never comes back (common with QR / e-wallets).
 */
export const HITPAY_RETURN_KEY = 'navitag_hitpay_return'

// GCash / Maya customers pay by scanning the QR Ph code in their wallet app
// (no wallet-specific buttons; decision 2026-12-16).
export type HitpayProviderId = 'pp_hitpay_card' | 'pp_hitpay_qrph'
export type HitpayFlow = 'topup' | 'shop'

export interface HitpayMethod {
  id: HitpayProviderId
  label: string
  /** Logo under /public/payments, if one exists. */
  img?: string
  imgClass?: string
  /** Font Awesome icon used when there is no logo. */
  icon?: string
  /** Small line under the label. */
  hint?: string
}

/** Display order of the PH payment buttons. */
export const HITPAY_METHODS: HitpayMethod[] = [
  { id: 'pp_hitpay_qrph', label: 'QR Ph', icon: 'fa-qrcode', hint: 'GCash · Maya · banks' },
  { id: 'pp_hitpay_card', label: 'Card', icon: 'fa-credit-card', hint: 'Visa · Mastercard' },
]

export interface HitpayReturnState {
  cartId: string
  flow: HitpayFlow
  provider: HitpayProviderId
  /** Publishable key the cart is accessible under (digital vs products channel). */
  pubKey: string
  ts: number
}

export function useHitpayCheckout(opts: { publishableKey?: string } = {}) {
  const publishableKey = opts.publishableKey ?? MEDUSA_PUBLISHABLE_KEY
  const { medusaFetch } = useMedusa({ publishableKey })

  /**
   * The HitPay buttons enabled on a region, in display order. The region's
   * payment providers (Medusa admin) decide what PH customers see, so a
   * method is switched on or off without a storefront deploy.
   */
  async function availableMethods(regionId: string | undefined | null): Promise<HitpayMethod[]> {
    if (!regionId) return []
    const res = await medusaFetch<{ payment_providers: { id: string }[] }>(
      `/store/payment-providers?region_id=${encodeURIComponent(regionId)}`,
    )
    const enabled = new Set((res.payment_providers || []).map(p => p.id))
    return HITPAY_METHODS.filter(m => enabled.has(m.id))
  }

  /**
   * Create a HitPay payment session for `cartId` and send the browser to the
   * HitPay checkout page. Throws if no checkout URL comes back. On success
   * the function does not return — the page unloads.
   */
  async function startPayment(params: {
    cartId: string
    provider: HitpayProviderId
    flow: HitpayFlow
  }): Promise<void> {
    const { cartId, provider, flow } = params

    // Upsert the payment collection for this cart (idempotent).
    const pcRes = await medusaFetch<{ payment_collection: any }>('/store/payment-collections', {
      method: 'POST',
      body: { cart_id: cartId },
    })
    const pcId = pcRes.payment_collection.id

    // The backend only honours return_url if it matches its allow-list; it
    // lets preview deployments come back to their own host.
    const returnUrl = import.meta.client ? `${window.location.origin}/checkout/hitpay/return` : undefined
    const sessRes = await medusaFetch<{ payment_collection: any }>(
      `/store/payment-collections/${pcId}/payment-sessions`,
      { method: 'POST', body: { provider_id: provider, data: returnUrl ? { return_url: returnUrl } : {} } },
    )
    const session = (sessRes.payment_collection.payment_sessions || []).find(
      (s: any) => s.provider_id === provider,
    )
    const checkoutUrl: string | undefined = session?.data?.checkout_url
    if (!checkoutUrl) {
      throw new Error('Payment could not be started — no checkout page was returned.')
    }

    const state: HitpayReturnState = { cartId, flow, provider, pubKey: publishableKey, ts: Date.now() }
    if (import.meta.client) {
      localStorage.setItem(HITPAY_RETURN_KEY, JSON.stringify(state))
      window.location.href = checkoutUrl
    }
  }

  return { availableMethods, startPayment }
}
