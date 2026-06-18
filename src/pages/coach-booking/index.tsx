import React, { useState, useMemo } from 'react'
import { View, Text, ScrollView, Image, Button } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import CoachCard from '@/components/CoachCard'
import type { Coach } from '@/types'
import styles from './index.module.scss'

const CoachBookingPage: React.FC = () => {
  const { coaches, selectedCoachId, coachHours, setSelectedCoach, setCoachHours, getCoachPrice } =
    useBookingStore()

  const [hours, setHours] = useState(coachHours || 2)

  const selectedCoach = coaches.find((c) => c.id === selectedCoachId)
  const coachPrice = useMemo(() => {
    if (!selectedCoach) return 0
    return selectedCoach.pricePerHour * hours
  }, [selectedCoach, hours])

  const handleCoachSelect = (coach: Coach) => {
    if (coach.status !== 'available') {
      Taro.showToast({ title: '教练暂不可约', icon: 'none' })
      return
    }
    setSelectedCoach(coach.id)
  }

  const handleHoursChange = (delta: number) => {
    const newHours = Math.max(1, Math.min(8, hours + delta))
    setHours(newHours)
  }

  const handleConfirm = () => {
    if (!selectedCoach) {
      Taro.showToast({ title: '请先选择教练', icon: 'none' })
      return
    }
    setCoachHours(hours)
    Taro.showToast({
      title: `已选择${selectedCoach.name}·${hours}小时`,
      icon: 'success'
    })
    console.log('[CoachBooking] Selected:', selectedCoach.name, hours, 'h')
    setTimeout(() => {
      Taro.switchTab({ url: '/pages/home/index' })
    }, 1000)
  }

  const availableCoaches = coaches.filter((c) => c.status === 'available')
  const otherCoaches = coaches.filter((c) => c.status !== 'available')

  return (
    <ScrollView className={styles.container} scrollY enhanced showScrollbar={false}>
      <View className={styles.header}>
        <Text className={styles.title}>教练预约</Text>
        <Text className={styles.subtitle}>专业教练陪练，提升球技更快</Text>
      </View>

      <View className={styles.hoursCard}>
        <Text className={styles.hoursLabel}>选择陪练时长</Text>
        <View className={styles.hoursControl}>
          <Button
            className={classnames(styles.hoursBtn, hours <= 1 && styles.hoursBtnDisabled)}
            onClick={() => handleHoursChange(-1)}
            disabled={hours <= 1}
          >
            -
          </Button>
          <View className={styles.hoursValue}>
            <Text className={styles.hoursNumber}>{hours}</Text>
            <Text className={styles.hoursUnit}>小时</Text>
          </View>
          <Button
            className={classnames(styles.hoursBtn, hours >= 8 && styles.hoursBtnDisabled)}
            onClick={() => handleHoursChange(1)}
            disabled={hours >= 8}
          >
            +
          </Button>
        </View>
        <View className={styles.hoursQuick}>
          {[1, 2, 3, 4].map((h) => (
            <View
              key={h}
              className={classnames(styles.hoursQuickItem, hours === h && styles.hoursQuickActive)}
              onClick={() => setHours(h)}
            >
              {h}h
            </View>
          ))}
        </View>
      </View>

      <Text className={styles.sectionTitle}>可预约教练</Text>

      {availableCoaches.map((coach) => (
        <CoachCard key={coach.id} coach={coach} onBook={handleCoachSelect} />
      ))}

      {otherCoaches.length > 0 && (
        <>
          <Text className={styles.sectionTitle}>其他教练</Text>
          {otherCoaches.map((coach) => (
            <CoachCard key={coach.id} coach={coach} onBook={handleCoachSelect} />
          ))}
        </>
      )}

      {selectedCoach && (
        <View className={styles.bottomBar}>
          <View className={styles.bottomInfo}>
            <Image className={styles.bottomAvatar} src={selectedCoach.avatar} mode="aspectFill" />
            <View className={styles.bottomText}>
              <Text className={styles.bottomName}>{selectedCoach.name}</Text>
              <Text className={styles.bottomLevel}>{selectedCoach.level}</Text>
            </View>
          </View>
          <View className={styles.bottomRight}>
            <Text className={styles.bottomPrice}>¥{coachPrice.toFixed(2)}</Text>
            <Button className={styles.bottomBtn} onClick={handleConfirm}>
              确认选择
            </Button>
          </View>
        </View>
      )}
    </ScrollView>
  )
}

export default CoachBookingPage
