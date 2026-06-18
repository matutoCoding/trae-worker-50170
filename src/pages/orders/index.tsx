import React, { useState, useMemo } from 'react'
import { View, Text, Button } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import BookingCard from '@/components/BookingCard'
import type { Booking } from '@/types'
import styles from './index.module.scss'

type TabType = 'all' | 'active' | 'completed' | 'cancelled'

const OrdersPage: React.FC = () => {
  const { bookings, currentMember, cancelBooking } = useBookingStore()
  const [activeTab, setActiveTab] = useState<TabType>('all')

  const myBookings = useMemo(() => {
    return bookings.filter((b) => b.memberId === currentMember.id)
  }, [bookings, currentMember.id])

  const filteredBookings = useMemo(() => {
    if (activeTab === 'all') return myBookings
    return myBookings.filter((b) => b.status === activeTab)
  }, [myBookings, activeTab])

  const stats = useMemo(() => ({
    total: myBookings.length,
    active: myBookings.filter((b) => b.status === 'active').length,
    completed: myBookings.filter((b) => b.status === 'completed').length
  }), [myBookings])

  const tabs: { key: TabType; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'active', label: '进行中' },
    { key: 'completed', label: '已完成' },
    { key: 'cancelled', label: '已取消' }
  ]

  const handleCancel = (booking: Booking) => {
    const success = cancelBooking(booking.id)
    if (success) {
      Taro.showToast({ title: '已取消预约', icon: 'success' })
      console.log('[OrdersPage] Cancelled booking:', booking.id)
    } else {
      Taro.showToast({ title: '取消失败', icon: 'error' })
      console.error('[OrdersPage] Failed to cancel booking:', booking.id)
    }
  }

  const handleViewBill = (booking: Booking) => {
    Taro.showToast({ title: '账单详情开发中', icon: 'none' })
    console.log('[OrdersPage] View bill:', booking.id)
  }

  return (
    <View className={styles.container}>
      <View className={styles.header}>
        <Text className={styles.title}>我的预约</Text>
        <Text className={styles.subtitle}>共 {stats.total} 条预约记录</Text>
      </View>

      <View className={styles.tabs}>
        {tabs.map((tab) => (
          <Button
            key={tab.key}
            className={classnames(styles.tab, activeTab === tab.key && styles.active)}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </View>

      <View className={styles.statsRow}>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>{stats.active}</Text>
          <Text className={styles.statLabel}>进行中</Text>
        </View>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>{stats.completed}</Text>
          <Text className={styles.statLabel}>已完成</Text>
        </View>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>
            {myBookings.reduce((sum, b) => sum + (b.status === 'completed' ? b.duration : 0), 0)}
          </Text>
          <Text className={styles.statLabel}>累计小时</Text>
        </View>
      </View>

      {filteredBookings.length === 0 ? (
        <View className={styles.emptyState}>
          <Text className={styles.emptyIcon}>📭</Text>
          <Text className={styles.emptyText}>暂无预约记录</Text>
        </View>
      ) : (
        filteredBookings.map((booking) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            onViewBill={handleViewBill}
            onCancel={handleCancel}
          />
        ))
      )}
    </View>
  )
}

export default OrdersPage
