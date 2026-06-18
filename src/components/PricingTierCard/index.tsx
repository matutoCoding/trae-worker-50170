import React from 'react'
import { View, Text } from '@tarojs/components'
import type { PriceTier } from '@/types'
import styles from './index.module.scss'

interface PricingTierCardProps {
  tier: PriceTier
  index: number
}

const PricingTierCard: React.FC<PricingTierCardProps> = ({ tier, index }) => {
  const formatRange = () => {
    if (tier.maxHours === null) {
      return `≥${tier.minHours + 1}小时`
    }
    if (tier.maxHours - tier.minHours === 1) {
      return `第${tier.maxHours}小时`
    }
    return `第${tier.minHours + 1}-${tier.maxHours}小时`
  }

  const badgeList = ['起步价', '优惠中', '超值价', '畅享价']

  return (
    <View className={styles.card}>
      <View className={styles.cardHeader}>
        <Text className={styles.tierName}>
          {index + 1}. {tier.name}
        </Text>
        {badgeList[index] && <View className={styles.badge}>{badgeList[index]}</View>}
      </View>

      <Text className={styles.tierRange}>{formatRange()}</Text>

      <View className={styles.priceBlock}>
        <Text className={styles.priceValue}>¥{tier.unitPrice}</Text>
        <Text className={styles.priceUnit}>/ 小时</Text>
      </View>

      <View className={styles.descText}>
        <Text className={styles.highlight}>{tier.description}</Text>
        {' · 适用时长范围内的时段按此单价计算，逐档累加'}
      </View>
    </View>
  )
}

export default PricingTierCard
