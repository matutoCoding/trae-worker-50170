import type { PriceTier, PriceTierItem } from '@/types'

export const DEFAULT_PRICE_TIERS: PriceTier[] = [
  {
    id: 'tier1',
    name: '第1小时',
    minHours: 0,
    maxHours: 1,
    unitPrice: 120,
    description: '起步价'
  },
  {
    id: 'tier2',
    name: '第2小时',
    minHours: 1,
    maxHours: 2,
    unitPrice: 100,
    description: '优惠17%'
  },
  {
    id: 'tier3',
    name: '第3-4小时',
    minHours: 2,
    maxHours: 4,
    unitPrice: 80,
    description: '优惠33%'
  },
  {
    id: 'tier4',
    name: '第5小时及以上',
    minHours: 4,
    maxHours: null,
    unitPrice: 60,
    description: '优惠50%'
  }
]

export function calculatePriceByHours(
  hours: number,
  tiers: PriceTier[] = DEFAULT_PRICE_TIERS
): { total: number; detail: PriceTierItem[] } {
  const detail: PriceTierItem[] = []
  let remainingHours = hours
  let total = 0

  const sortedTiers = [...tiers].sort((a, b) => a.minHours - b.minHours)

  for (const tier of sortedTiers) {
    if (remainingHours <= 0) break

    const tierMin = tier.minHours
    const tierMax = tier.maxHours ?? Infinity
    const tierRange = tierMax - tierMin
    const hoursInTier = Math.min(remainingHours, tierRange)

    if (hoursInTier > 0) {
      const subtotal = Math.round(hoursInTier * tier.unitPrice * 100) / 100
      detail.push({
        tierId: tier.id,
        tierName: tier.name,
        hours: hoursInTier,
        unitPrice: tier.unitPrice,
        subtotal
      })
      total += subtotal
      remainingHours -= hoursInTier
    }
  }

  return { total: Math.round(total * 100) / 100, detail }
}

export function getNextTierHint(
  currentHours: number,
  tiers: PriceTier[] = DEFAULT_PRICE_TIERS
): { nextTier: PriceTier | null; hoursToNext: number } | null {
  const sortedTiers = [...tiers].sort((a, b) => a.minHours - b.minHours)

  for (let i = 0; i < sortedTiers.length; i++) {
    const tier = sortedTiers[i]
    if (currentHours >= tier.minHours && (tier.maxHours === null || currentHours < tier.maxHours)) {
      if (tier.maxHours !== null) {
        const nextTier = sortedTiers[i + 1]
        if (nextTier) {
          return {
            nextTier,
            hoursToNext: Math.round((tier.maxHours - currentHours) * 100) / 100
          }
        }
      }
      return { nextTier: null, hoursToNext: 0 }
    }
  }

  return null
}

export function formatPrice(price: number): string {
  return `¥${price.toFixed(2)}`
}
