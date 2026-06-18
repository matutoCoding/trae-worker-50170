import React from 'react'
import { View, Text, Image, Button } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import type { Coach } from '@/types'
import styles from './index.module.scss'

interface CoachCardProps {
  coach: Coach
  onBook?: (coach: Coach) => void
}

const statusTextMap: Record<Coach['status'], string> = {
  available: '可预约',
  busy: '训练中',
  off: '休息中'
}

const CoachCard: React.FC<CoachCardProps> = ({ coach, onBook }) => {
  const handleBook = () => {
    if (coach.status !== 'available') {
      Taro.showToast({ title: `${statusTextMap[coach.status]}`, icon: 'none' })
      return
    }
    onBook?.(coach)
  }

  return (
    <View className={styles.card}>
      <View className={styles.avatarWrap}>
        <Image className={styles.avatar} src={coach.avatar} mode="aspectFill" />
        <View className={classnames(styles.statusDot, styles[coach.status])}></View>
      </View>

      <View className={styles.info}>
        <View className={styles.nameRow}>
          <Text className={styles.name}>{coach.name}</Text>
          <Text className={styles.rating}>★ {coach.rating}</Text>
        </View>

        <View className={styles.nameRow}>
          <View className={styles.level}>{coach.level}</View>
        </View>

        <Text className={styles.specialty}>专长：{coach.specialty}</Text>

        <View className={styles.priceRow}>
          <View className={styles.price}>
            ¥{coach.pricePerHour}
            <Text className={styles.unit}>/小时</Text>
          </View>
          <Button
            className={classnames(styles.bookBtn, coach.status !== 'available' && styles.disabled)}
            onClick={handleBook}
          >
            {statusTextMap[coach.status]}
          </Button>
        </View>
      </View>
    </View>
  )
}

export default CoachCard
