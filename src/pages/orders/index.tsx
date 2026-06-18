import React, { useState, useMemo } from 'react'
import { View, Text, Button, ScrollView } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import BookingCard from '@/components/BookingCard'
import type { Booking } from '@/types'
import { generateTimeSlots } from '@/utils/time'
import styles from './index.module.scss'

type TabType = 'all' | 'active' | 'completed' | 'cancelled'

const OrdersPage: React.FC = () => {
  const { bookings, currentMember, cancelBooking, priceTiers } = useBookingStore()
  const [activeTab, setActiveTab] = useState<TabType>('all')
  const [partialCancelVisible, setPartialCancelVisible] = useState(false)
  const [currentBooking, setCurrentBooking] = useState<Booking | null>(null)
  const [cancelSlotIds, setCancelSlotIds] = useState<string[]>([])

  const myBookings = useMemo(() => {
    return bookings.filter((b) => b.memberId === currentMember.id)
  }, [bookings, currentMember.id])

  const filteredBookings = useMemo(() => {
    if (activeTab === 'all') return myBookings
    return myBookings.filter((b) => b.status === activeTab)
  }, [myBookings, activeTab])

  const stats = useMemo(
    () => ({
      total: myBookings.length,
      active: myBookings.filter((b) => b.status === 'active').length,
      completed: myBookings.filter((b) => b.status === 'completed').length
    }),
    [myBookings]
  )

  const slotList = useMemo(() => {
    if (!currentBooking) return []
    const allSlots = generateTimeSlots(currentBooking.courtId, currentBooking.date)
    return allSlots.filter((s) => currentBooking.slots.includes(s.id))
  }, [currentBooking])

  const refundAmount = useMemo(() => {
    if (!currentBooking || cancelSlotIds.length === 0) return 0
    const cancelHours = cancelSlotIds.length
    const keepHours = currentBooking.slots.length - cancelSlotIds.length

    const keepTier = priceTiers.find((t) => {
      if (t.maxHours === null) return keepHours >= t.minHours
      return keepHours >= t.minHours && keepHours < t.maxHours
    })

    const unitPrice = keepTier?.unitPrice || priceTiers[0]?.unitPrice || 100
    return Math.round(cancelHours * unitPrice * 0.8 * 100) / 100
  }, [currentBooking, cancelSlotIds, priceTiers])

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

  const handlePartialCancel = (booking: Booking) => {
    setCurrentBooking(booking)
    setCancelSlotIds([])
    setPartialCancelVisible(true)
  }

  const handleToggleSlot = (slotId: string) => {
    setCancelSlotIds((prev) =>
      prev.includes(slotId) ? prev.filter((id) => id !== slotId) : [...prev, slotId]
    )
  }

  const handleConfirmPartialCancel = () => {
    if (!currentBooking || cancelSlotIds.length === 0) {
      Taro.showToast({ title: '请选择要退订的时段', icon: 'none' })
      return
    }

    Taro.showModal({
      title: '确认退订',
      content: `确定退订 ${cancelSlotIds.length} 个时段吗？剩余时段将拆分为新订单重新计价。`,
      confirmText: '确认退订',
      success: (res) => {
        if (res.confirm) {
          const success = cancelBooking(currentBooking.id, cancelSlotIds)
          if (success) {
            Taro.showToast({ title: '退订成功', icon: 'success' })
            setPartialCancelVisible(false)
            setCurrentBooking(null)
            setCancelSlotIds([])
            console.log('[OrdersPage] Partial cancel:', currentBooking.id, cancelSlotIds.length, 'slots')
          } else {
            Taro.showToast({ title: '退订失败', icon: 'error' })
          }
        }
      }
    })
  }

  const handleViewBill = (booking: Booking) => {
    Taro.navigateTo({
      url: `/pages/bill-detail/index?id=${booking.id}`
    })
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
            onPartialCancel={handlePartialCancel}
          />
        ))
      )}

      {partialCancelVisible && currentBooking && (
        <View className={styles.modalOverlay} onClick={() => setPartialCancelVisible(false)}>
          <View className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <View className={styles.modalHeader}>
              <Text className={styles.modalTitle}>选择退订时段</Text>
              <Text className={styles.modalClose} onClick={() => setPartialCancelVisible(false)}>
                ✕
              </Text>
            </View>

            <View className={styles.modalSubtitle}>
              <Text>
                {currentBooking.courtName} · {currentBooking.date}
              </Text>
            </View>

            <ScrollView className={styles.slotScroll} scrollY enhanced>
              <View className={styles.slotGrid}>
                {slotList.map((slot) => {
                  const isSelected = cancelSlotIds.includes(slot.id)
                  return (
                    <View
                      key={slot.id}
                      className={classnames(styles.slotItem, isSelected && styles.slotSelected)}
                      onClick={() => handleToggleSlot(slot.id)}
                    >
                      <Text className={styles.slotTime}>{slot.startTime}</Text>
                      {isSelected && <Text className={styles.slotCheck}>✓</Text>}
                    </View>
                  )
                })}
              </View>
            </ScrollView>

            <View className={styles.modalInfo}>
              <Text className={styles.modalInfoText}>
                已选 <Text className={styles.modalHighlight}>{cancelSlotIds.length}</Text> 个时段
              </Text>
              <Text className={styles.modalInfoText}>
                预计退还 <Text className={styles.modalHighlight}>¥{refundAmount.toFixed(2)}</Text>
              </Text>
            </View>

            <View className={styles.modalTip}>
              <Text className={styles.modalTipText}>
                💡 退订后剩余时段将重新按阶梯计价，可能影响原优惠档位
              </Text>
            </View>

            <View className={styles.modalActions}>
              <Button
                className={classnames(styles.modalBtn, styles.modalBtnGhost)}
                onClick={() => setPartialCancelVisible(false)}
              >
                取消
              </Button>
              <Button
                className={classnames(styles.modalBtn, styles.modalBtnPrimary, cancelSlotIds.length === 0 && styles.modalBtnDisabled)}
                onClick={handleConfirmPartialCancel}
                disabled={cancelSlotIds.length === 0}
              >
                确认退订
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}

export default OrdersPage
