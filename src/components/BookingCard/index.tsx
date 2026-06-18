import React, { useMemo } from 'react'
import { View, Text, Button } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import type { Booking } from '@/types'
import { formatDuration } from '@/utils/time'
import styles from './index.module.scss'

interface BookingCardProps {
  booking: Booking
  onViewBill?: (booking: Booking) => void
  onCancel?: (booking: Booking) => void
  onPartialCancel?: (booking: Booking) => void
}

const statusMap: Record<Booking['status'], { text: string; className: string }> = {
  active: { text: '进行中', className: 'active' },
  completed: { text: '已完成', className: 'completed' },
  cancelled: { text: '已取消', className: 'cancelled' }
}

const BookingCard: React.FC<BookingCardProps> = ({ booking, onViewBill, onCancel, onPartialCancel }) => {
  const { paymentRecords, getRefundsByBookingId } = useBookingStore()
  const status = statusMap[booking.status]

  const refundInfo = useMemo(() => {
    const baseId = booking.id.replace(/-CAN\d*$|-S\d*$/, '')
    const relatedPayment = paymentRecords.find((p) =>
      p.bookingIds.some((id) => id === booking.id || id.startsWith(baseId))
    )
    const refunds = getRefundsByBookingId(booking.id)
    let totalRefunded = 0
    refunds.forEach((r) => {
      totalRefunded += r.refundAmount
    })
    const originalPay = relatedPayment
      ? relatedPayment.originalAmount
      : booking.totalPrice
    return {
      hasPayment: !!relatedPayment,
      originalPay,
      totalRefunded: Math.round(totalRefunded * 100) / 100,
      refundCount: refunds.length,
      lastRefundMethod: refunds[refunds.length - 1]?.refundMethod
    }
  }, [booking.id, paymentRecords, getRefundsByBookingId])

  const handleCancel = () => {
    Taro.showModal({
      title: '确认取消',
      content: `确定要取消 ${booking.courtName} ${booking.startTime}-${booking.endTime} 的全部预约吗？`,
      confirmText: '全部取消',
      cancelText: '我再想想',
      success: (res) => {
        if (res.confirm) {
          onCancel?.(booking)
        }
      }
    })
  }

  const handlePartialCancel = () => {
    onPartialCancel?.(booking)
  }

  const handleViewBill = () => {
    onViewBill?.(booking)
  }

  const coachFee = booking.coachId && booking.coachHours
    ? `（含教练 ${booking.coachHours}h）`
    : ''

  return (
    <View className={styles.card}>
      <View className={styles.header}>
        <Text className={styles.courtName}>{booking.courtName}</Text>
        <View className={classnames(styles.statusTag, styles[status.className])}>
          {status.text}
        </View>
      </View>

      <View className={styles.timeBlock}>
        <Text className={styles.timeText}>
          {booking.startTime} - {booking.endTime}
        </Text>
        {booking.isMerged && (
          <View className={styles.mergedBadge}>已连订{booking.slots.length}小时</View>
        )}
        {booking.coachName && (
          <View className={styles.coachBadge}>{booking.coachName}陪练</View>
        )}
      </View>

      <View className={styles.infoRow}>
        <Text className={styles.infoLabel}>日期</Text>
        <Text className={styles.infoValue}>{booking.date}</Text>
      </View>

      {booking.priceDetail && booking.priceDetail.length > 0 && (
        <View className={styles.infoRow}>
          <Text className={styles.infoLabel}>计费方式</Text>
          <Text className={styles.infoValue}>
            阶梯计价 · 共{booking.priceDetail.length}档
          </Text>
        </View>
      )}

      <View className={styles.footer}>
        <Text className={styles.durationText}>
          {formatDuration(booking.duration)}
          {booking.coachHours ? ` + 教练${booking.coachHours}h` : ''}
        </Text>
        <Text className={styles.priceText}>¥{booking.totalPrice.toFixed(2)}</Text>
      </View>

      {refundInfo.hasPayment && (
        <View className={styles.paymentInfo}>
          <View className={styles.paymentRow}>
            <Text className={styles.paymentLabel}>原支付金额</Text>
            <Text className={styles.paymentValue}>¥{refundInfo.originalPay.toFixed(2)}</Text>
          </View>
          {refundInfo.totalRefunded > 0 && (
            <>
              <View className={styles.paymentRow}>
                <Text className={styles.refundLabel}>
                  已退款{refundInfo.refundCount > 1 ? `（共${refundInfo.refundCount}笔）` : ''}
                </Text>
                <Text className={styles.refundValue}>-¥{refundInfo.totalRefunded.toFixed(2)}</Text>
              </View>
              <View className={styles.paymentRow}>
                <Text className={styles.paymentLabel}>退款去向</Text>
                <Text className={styles.paymentValue}>
                  {refundInfo.lastRefundMethod === 'balance' ? '退回会员余额' : refundInfo.lastRefundMethod}
                </Text>
              </View>
              <View className={styles.paymentRow}>
                <Text className={styles.netLabel}>实付净额</Text>
                <Text className={styles.netValue}>
                  ¥{Math.max(0, Math.round((refundInfo.originalPay - refundInfo.totalRefunded) * 100) / 100).toFixed(2)}
                </Text>
              </View>
            </>
          )}
        </View>
      )}

      {booking.status === 'active' && (
        <View className={styles.actions}>
          <Button className={classnames(styles.actionBtn, styles.ghost)} onClick={handleViewBill}>
            账单详情
          </Button>
          {booking.slots.length > 1 && (
            <Button
              className={classnames(styles.actionBtn, styles.warning)}
              onClick={handlePartialCancel}
            >
              部分退订
            </Button>
          )}
          <Button className={classnames(styles.actionBtn, styles.danger)} onClick={handleCancel}>
            全部取消
          </Button>
        </View>
      )}

      {booking.status !== 'active' && (
        <View className={styles.actions}>
          <Button className={classnames(styles.actionBtn, styles.ghost)} onClick={handleViewBill}>
            查看账单
          </Button>
        </View>
      )}
    </View>
  )
}

export default BookingCard
