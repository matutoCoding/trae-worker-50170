import React from 'react'
import { View, Text } from '@tarojs/components'
import { mockPriceTiers } from '@/data/courts'
import { calculatePriceByHours } from '@/utils/pricing'
import PricingTierCard from '@/components/PricingTierCard'
import styles from './index.module.scss'

const PricingPage: React.FC = () => {
  const example4Hours = calculatePriceByHours(4)
  const example2Hours = calculatePriceByHours(2)

  return (
    <View className={styles.container}>
      <View className={styles.header}>
        <Text className={styles.title}>价格说明</Text>
        <Text className={styles.subtitle}>打得越久，单价越低</Text>
      </View>

      <View className={styles.bannerCard}>
        <Text className={styles.bannerTitle}>🎯 阶梯计价优惠</Text>
        <Text className={styles.bannerDesc}>
          连续预订时段越多，单价越低！最高可享
          <Text className={styles.bannerHighlight}>5折</Text>
          优惠。相邻时段自动合并计费，系统自动按档位逐档累加计算。
        </Text>
      </View>

      <Text className={styles.sectionTitle}>阶梯档位明细</Text>
      <View className={styles.tierList}>
        {mockPriceTiers.map((tier, index) => (
          <PricingTierCard key={tier.id} tier={tier} index={index} />
        ))}
      </View>

      <Text className={styles.sectionTitle}>计费示例</Text>

      <View className={styles.exampleCard}>
        <Text className={styles.exampleTitle}>示例1：连续预订2小时（14:00-16:00）</Text>
        {example2Hours.detail.map((item) => (
          <View key={item.tierId} className={styles.exampleRow}>
            <Text className={styles.exampleLabel}>
              {item.tierName} × {item.hours}小时
            </Text>
            <Text className={styles.exampleValue}>¥{item.unitPrice} × {item.hours} = ¥{item.subtotal.toFixed(2)}</Text>
          </View>
        ))}
        <View className={styles.exampleTotal}>
          <Text className={styles.exampleTotalLabel}>合计</Text>
          <Text className={styles.exampleTotalValue}>¥{example2Hours.total.toFixed(2)}</Text>
        </View>
      </View>

      <View className={styles.exampleCard}>
        <Text className={styles.exampleTitle}>示例2：连续预订4小时（14:00-18:00）</Text>
        {example4Hours.detail.map((item) => (
          <View key={item.tierId} className={styles.exampleRow}>
            <Text className={styles.exampleLabel}>
              {item.tierName} × {item.hours}小时
            </Text>
            <Text className={styles.exampleValue}>¥{item.unitPrice} × {item.hours} = ¥{item.subtotal.toFixed(2)}</Text>
          </View>
        ))}
        <View className={styles.exampleTotal}>
          <Text className={styles.exampleTotalLabel}>合计（省¥100）</Text>
          <Text className={styles.exampleTotalValue}>¥{example4Hours.total.toFixed(2)}</Text>
        </View>
      </View>

      <View className={styles.noticeCard}>
        <Text className={styles.noticeTitle}>💡 温馨提示</Text>
        <Text className={styles.noticeText}>
          1. 时段自动合并：同一会员预订的相邻时段会自动合并为一段占用，按总时长计算阶梯价格{'\n'}
          2. 中途退订拆分：如需取消部分时段，剩余时段将重新按新的总时长阶梯计费{'\n'}
          3. 临界提示：选时段时会提示距离下一档优惠还差多久，助您享受最大优惠{'\n'}
          4. 陪练加钟：教练陪练费用独立计算，不参与场地阶梯计价
        </Text>
      </View>
    </View>
  )
}

export default PricingPage
