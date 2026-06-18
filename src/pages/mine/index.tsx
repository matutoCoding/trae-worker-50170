import React, { useMemo } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import { mockCoaches } from '@/data/courts'
import CoachCard from '@/components/CoachCard'
import type { Coach } from '@/types'
import styles from './index.module.scss'

const MinePage: React.FC = () => {
  const { currentMember, bookings } = useBookingStore()

  const availableCoaches = useMemo(() => mockCoaches.slice(0, 3), [])

  const stats = useMemo(() => {
    const myBookings = bookings.filter((b) => b.memberId === currentMember.id)
    return {
      totalBookings: myBookings.length,
      totalHours: currentMember.totalHours,
      activeBookings: myBookings.filter((b) => b.status === 'active').length
    }
  }, [bookings, currentMember])

  const handleCoachBook = (coach: Coach) => {
    Taro.showToast({ title: `预约${coach.name}`, icon: 'none' })
    console.log('[MinePage] Book coach:', coach.id)
  }

  const handleMenuClick = (text: string) => {
    Taro.showToast({ title: `${text}开发中`, icon: 'none' })
  }

  const menuItems = [
    { icon: '💰', text: '我的钱包' },
    { icon: '🎫', text: '优惠券' },
    { icon: '📋', text: '教练预约记录' },
    { icon: '⚙️', text: '设置' }
  ]

  return (
    <ScrollView className={styles.container} scrollY enhanced showScrollbar={false}>
      <View className={styles.profileCard}>
        <View className={styles.avatar}>🎾</View>
        <View className={styles.profileInfo}>
          <Text className={styles.name}>{currentMember.name}</Text>
          <View className={styles.levelBadge}>{currentMember.levelName}</View>
          <Text className={styles.phone}>{currentMember.phone}</Text>
        </View>
      </View>

      <View className={styles.statsRow}>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>{stats.activeBookings}</Text>
          <Text className={styles.statLabel}>待使用</Text>
        </View>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>{stats.totalBookings}</Text>
          <Text className={styles.statLabel}>总预约</Text>
        </View>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>{stats.totalHours}h</Text>
          <Text className={styles.statLabel}>累计时长</Text>
        </View>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>¥{currentMember.balance}</Text>
          <Text className={styles.statLabel}>账户余额</Text>
        </View>
      </View>

      <View className={styles.coachHeader}>
        <Text className={styles.sectionTitle} style={{ margin: 0 }}>
          推荐陪练教练
        </Text>
        <Text className={styles.moreLink} onClick={() => handleMenuClick('全部教练')}>
          查看全部 →
        </Text>
      </View>

      {availableCoaches.map((coach) => (
        <CoachCard key={coach.id} coach={coach} onBook={handleCoachBook} />
      ))}

      <Text className={styles.sectionTitle}>常用功能</Text>
      <View className={styles.menuCard}>
        {menuItems.map((item) => (
          <View
            key={item.text}
            className={styles.menuItem}
            onClick={() => handleMenuClick(item.text)}
          >
            <View className={styles.menuLeft}>
              <View className={styles.menuIcon}>{item.icon}</View>
              <Text className={styles.menuText}>{item.text}</Text>
            </View>
            <Text className={styles.menuArrow}>›</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

export default MinePage
