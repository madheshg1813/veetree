"use client"

import { useEffect, useState } from "react"
import { cartKey } from "./coupon"
import type { CartLine } from "./useCart"
import type { Offers } from "./useOffers"

export interface PricedCoupon {
  code: string
  title: string
  description: string
  freeShipping: boolean
  /** Rupees off this cart, or null when the code does not apply to it yet. */
  discount: number | null
}

/**
 * Advertised coupons priced against this cart by Medusa, refreshed when the
 * cart changes. Empty until the dashboard lists some. Shared by the cart
 * drawer and the checkout summary.
 */
export function usePricedCoupons(lines: readonly CartLine[], offers: Offers) {
  const [priced, setPriced] = useState<PricedCoupon[]>([])
  const key = cartKey(lines)
  const hasCoupons = offers.coupons.length > 0
  useEffect(() => {
    if (!hasCoupons || lines.length === 0) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      fetch("/api/cart/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({ slug: l.product.slug, size: l.variant.size, qty: l.qty })),
        }),
      })
        .then((r) => (r.ok ? r.json() : { coupons: [] }))
        .then((d: { coupons?: PricedCoupon[] }) => {
          if (!cancelled) setPriced((d.coupons ?? []).map((c) => ({ ...c, freeShipping: c.freeShipping === true })))
        })
        .catch(() => {})
    }, 400)
    return () => { cancelled = true; window.clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on cart contents
  }, [key, hasCoupons])
  return hasCoupons && lines.length > 0 ? priced : []
}
