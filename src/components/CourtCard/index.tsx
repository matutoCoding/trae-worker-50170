import React from 'react'
import { View, Text, Image, Button } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import type { Court } from '@/types'
import styles from './index.module.scss'

interface CourtCardProps {
  court: Court
  onBook?: (court: Court) => void
}

const CourtCard: React.FC<CourtCardProps> = ({ court, onBook }) => {
  const handleBook = () => {
    if (court.status === 'maintenance') {
      Taro.showToast({ title: '场地维护中', icon: 'none' })
      return
    }
    onBook?.(court)
  }

  return (
    <View className={styles.card}>
      <View className={styles.imageWrap}>
        <Image className={styles.courtImage} src={court.image} mode="aspectFill" />
        <View className={styles.typeBadge}>{court.typeName}</View>
        <View className={classnames(styles.statusBadge, styles[court.status])}>
          {court.status === 'available' ? '可预约' : '维护中'}
        </View>
      </View>
      <View className={styles.content}>
        <View className={styles.header}>
          <Text className={styles.name}>{court.name}</Text>
          <View className={styles.price}>
            ¥{court.priceBase}
            <Text className={styles.unit}>/小时起</Text>
          </View>
        </View>
        <Text className={styles.desc}>{court.description}</Text>
        <View className={styles.footer}>
          <View className={styles.meta}>
            <View className={styles.metaItem}>容纳{court.capacity}人</View>
          </View>
          <Button
            className={classnames(styles.bookBtn, court.status === 'maintenance' && styles.disabled)}
            onClick={handleBook}
          >
            {court.status === 'available' ? '立即预约' : '维护中'}
          </Button>
        </View>
      </View>
    </View>
  )
}

export default CourtCard
