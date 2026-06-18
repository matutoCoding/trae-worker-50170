import React from 'react'
import { View, Text, Button } from '@tarojs/components'
import classnames from 'classnames'
import type { TimeSlot, PriceTier } from '@/types'
import styles from './index.module.scss'

interface TimeSlotGridProps {
  slots: TimeSlot[]
  selectedSlotIds: string[]
  onToggle: (slot: TimeSlot) => void
  tierHint?: { nextTier: PriceTier | null; hoursToNext: number } | null
}

const TimeSlotGrid: React.FC<TimeSlotGridProps> = ({ slots, selectedSlotIds, onToggle, tierHint }) => {
  const getSlotStatus = (slot: TimeSlot): 'available' | 'selected' | 'booked' => {
    if (slot.status === 'booked') return 'booked'
    if (selectedSlotIds.includes(slot.id)) return 'selected'
    return 'available'
  }

  return (
    <View className={styles.container}>
      <Text className={styles.title}>选择时段（6:00 - 22:00）</Text>

      <View className={styles.legend}>
        <View className={styles.legendItem}>
          <View className={classnames(styles.legendDot, styles.available)}></View>
          <Text>可预约</Text>
        </View>
        <View className={styles.legendItem}>
          <View className={classnames(styles.legendDot, styles.selected)}></View>
          <Text>已选</Text>
        </View>
        <View className={styles.legendItem}>
          <View className={classnames(styles.legendDot, styles.booked)}></View>
          <Text>已订</Text>
        </View>
      </View>

      <View className={styles.grid}>
        {slots.map((slot) => {
          const status = getSlotStatus(slot)
          return (
            <Button
              key={slot.id}
              className={classnames(styles.slot, styles[status])}
              onClick={() => status !== 'booked' && onToggle(slot)}
              disabled={status === 'booked'}
            >
              {slot.startTime}
            </Button>
          )
        })}
      </View>

      {tierHint && tierHint.nextTier && (
        <View className={styles.tipBar}>
          <Text className={styles.tipText}>
            再加 <Text className={styles.tipHighlight}>{tierHint.hoursToNext}小时</Text> 即可享受
            <Text className={styles.tipHighlight}> 低至¥{tierHint.nextTier.unitPrice}/小时 </Text>
            优惠（{tierHint.nextTier.description}）
          </Text>
        </View>
      )}
    </View>
  )
}

export default TimeSlotGrid
