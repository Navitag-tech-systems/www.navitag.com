import { MEDUSA_PUBLISHABLE_KEY } from '~/variables'

/**
 * Checkout payment-method buttons (2026-12-17).
 *
 *   PH (PHP carts):        QR Ph (HitPay) · Card (HitPay) · PayPal (account checkout)
 *   Other countries (USD): Card (PayPal card fields) · PayPal (account checkout)
 *
 * PH buttons follow the region's payment providers in Medusa, so a method is
 * switched on or off without a storefront deploy. Other-country buttons are
 * fixed: card payment there must never disappear because of a lookup failure.
 */
export type PayMethodId = 'pp_hitpay_qrph' | 'pp_hitpay_card' | 'card' | 'paypal'

export interface PayMethodLogo {
  src: string
  alt: string
  /** Tailwind height class for this logo inside the button. */
  class: string
}

export interface PayMethod {
  id: PayMethodId
  /** Accessible name of the button ("Pay with …"). */
  label: string
  logos: PayMethodLogo[]
  /** Small line under the logos. */
  hint?: string
}

// HitPay confirms Visa and Mastercard for the Philippines; PayPal card fields
// show the same two brands (Amex / JCB logos removed 2026-12-17).
const CARD_LOGOS: PayMethodLogo[] = [
  { src: '/payments/visa.svg', alt: 'Visa', class: 'h-3.5' },
  { src: '/payments/mastercard.svg', alt: 'Mastercard', class: 'h-[22px]' },
]

export const PAY_METHODS: Record<PayMethodId, PayMethod> = {
  pp_hitpay_qrph: {
    id: 'pp_hitpay_qrph',
    label: 'QR Ph',
    logos: [{ src: '/payments/qrph.svg', alt: 'QR Ph', class: 'h-5' }],
    hint: 'GCash · Maya · banks',
  },
  pp_hitpay_card: { id: 'pp_hitpay_card', label: 'card', logos: CARD_LOGOS, hint: 'Credit or debit card' },
  card: { id: 'card', label: 'card', logos: CARD_LOGOS, hint: 'Credit or debit card' },
  paypal: {
    id: 'paypal',
    label: 'PayPal',
    logos: [{ src: '/payments/paypal.svg', alt: 'PayPal', class: 'h-[22px]' }],
    hint: 'PayPal account',
  },
}

export const PH_METHOD_ORDER: PayMethodId[] = ['pp_hitpay_qrph', 'pp_hitpay_card', 'paypal']
export const OTHER_METHOD_ORDER: PayMethodId[] = ['card', 'paypal']

/** Medusa provider behind each button. */
export function providerFor(id: PayMethodId): string {
  return id === 'card' || id === 'paypal' ? 'pp_paypal_paypal' : id
}

export function isHitpayMethod(id: string): id is 'pp_hitpay_qrph' | 'pp_hitpay_card' {
  return id === 'pp_hitpay_qrph' || id === 'pp_hitpay_card'
}

export function usePayMethods(opts: { publishableKey?: string } = {}) {
  const { medusaFetch } = useMedusa({ publishableKey: opts.publishableKey ?? MEDUSA_PUBLISHABLE_KEY })

  /** Buttons for a cart, in display order. PH: [] when the lookup fails. */
  async function methodsFor(regionId: string | null | undefined, isPhp: boolean): Promise<PayMethod[]> {
    if (!isPhp) return OTHER_METHOD_ORDER.map(id => PAY_METHODS[id])
    if (!regionId) return []
    try {
      const res = await medusaFetch<{ payment_providers: { id: string }[] }>(
        `/store/payment-providers?region_id=${encodeURIComponent(regionId)}`,
      )
      const enabled = new Set((res.payment_providers || []).map(p => p.id))
      return PH_METHOD_ORDER.filter(id => enabled.has(providerFor(id))).map(id => PAY_METHODS[id])
    }
    catch {
      return []
    }
  }

  return { methodsFor }
}
