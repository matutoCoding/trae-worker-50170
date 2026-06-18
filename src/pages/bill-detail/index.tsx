import React, { useMemo } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import { getCurrentInstance } from '@tarojs/taro'
import { formatDuration } from '@/utils/time'
import styles from './index.module.scss'

const statusMap: Record<string, { text: string; className: string }> = {
  active: { text: '进行中', className: 'active' },
  completed: { text: '已完成', className: 'completed' },
  cancelled: { text: '已取消', className: 'cancelled' }
}

const BillDetailPage: React.FC = () => {
  const instance = getCurrentInstance()
  const bookingId = instance.router?.params?.id as string
  const { getBookingById, priceTiers, coaches, paymentRecords, getRefundsByBookingId } = useBookingStore()

  const booking = useMemo(() => {
    if (!bookingId) return undefined
    return getBookingById(bookingId)
  }, [bookingId, getBookingById])

  const status = booking ? statusMap[booking.status] || statusMap.active : null

  const billPaymentInfo = useMemo(() => {
    if (!booking) return null
    const baseId = booking.id.replace(/-CAN\d*$|-S\d*$/, '')
    const relatedPayment = paymentRecords.find((p) =>
      p.bookingIds.some((id) => id === booking.id || id.startsWith(baseId))
    )
    const refunds = getRefundsByBookingId(booking.id)
    const totalRefunded = Math.round(refunds.reduce((s, r) => s + r.refundAmount, 0) * 100) / 100
    return {
      payment: relatedPayment,
      refunds,
      totalRefunded,
      netPaid: relatedPayment
        ? Math.max(0, Math.round((relatedPayment.originalAmount - totalRefunded) * 100) / 100)
        : booking.totalPrice
    }
  }, [booking, paymentRecords, getRefundsByBookingId])

  const courtFeeTotal = useMemo(() => {
    if (!booking?.priceDetail) return 0
    return booking.priceDetail.reduce((sum, item) => sum + item.subtotal, 0)
  }, [booking])

  const coachFee = useMemo(() => {
    if (!booking?.coachId || !booking?.coachHours) return 0
    const coach = coaches.find((c) => c.id === booking.coachId)
    if (!coach) return 0
    return coach.pricePerHour * booking.coachHours
  }, [booking, coaches])

  const originalCourtPrice = useMemo(() => {
    if (!booking) return 0
    return booking.duration * (priceTiers[0]?.unitPrice || 120)
  }, [booking, priceTiers])

  const originalTotal = useMemo(() => {
    return originalCourtPrice + coachFee
  }, [originalCourtPrice, coachFee])

  const savedAmount = useMemo(() => {
    return Math.max(0, Math.round((originalCourtPrice - courtFeeTotal) * 100) / 100)
  }, [originalCourtPrice, courtFeeTotal])

  const finalTotal = useMemo(() => {
    return Math.round((courtFeeTotal + coachFee) * 100) / 100
  }, [courtFeeTotal, coachFee])

  if (!booking) {
    return (
      <View className={styles.container}>
        <View className={styles.emptyState}>
          <Text className={styles.emptyIcon}>🧾</Text>
          <Text className={styles.emptyText}>订单不存在</Text>
        </View>
      </View>
    )
  }

  return (
    <ScrollView className={styles.container} scrollY enhanced showScrollbar={false}>
      <View className={styles.header}>
        <Text className={styles.orderTitle}>账单详情</Text>
        <Text className={styles.orderNo}>订单号：{booking.id}</Text>
      </View>

      <View className={styles.statusCard}>
        <View className={styles.statusLeft}>
          <Text className={styles.statusText}>{status?.text}</Text>
          <Text className={styles.statusSubtitle}>{booking.courtName}</Text>
        </View>
        <View className={classnames(styles.statusBadge, styles[status?.className || ''])}>
          {status?.text}
        </View>
      </View>

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>📍 预约信息</Text>
        <View className={styles.infoCard}>
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>场地</Text>
            <Text className={styles.infoValue}>{booking.courtName}</Text>
          </View>
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>日期</Text>
            <Text className={styles.infoValue}>{booking.date}</Text>
          </View>
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>时间</Text>
            <Text className={styles.infoValue}>
              {booking.startTime} - {booking.endTime}
            </Text>
          </View>
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>时长</Text>
            <Text className={styles.infoValue}>{formatDuration(booking.duration)}</Text>
          </View>
          {booking.isMerged && (
            <View className={styles.infoRow}>
              <Text className={styles.infoLabel}>时段</Text>
              <View className={styles.mergedTag}>
                <Text>已连订 {booking.slots.length} 小时 · 合并计费</Text>
              </View>
            </View>
          )}
          {booking.coachName && (
            <View className={styles.infoRow}>
              <Text className={styles.infoLabel}>陪练教练</Text>
              <Text className={styles.infoValue}>
                {booking.coachName} · {booking.coachHours}小时
              </Text>
            </View>
          )}
        </View>
      </View>

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>💰 场地费明细</Text>
        <View className={styles.priceCard}>
          {booking.priceDetail && booking.priceDetail.length > 0 ? (
            booking.priceDetail.map((item, index) => (
              <View key={item.tierId} className={styles.priceRow}>
                <View className={styles.priceLeft}>
                  <Text className={styles.tierName}>{item.tierName}</Text>
                  <Text className={styles.tierDesc}>
                    ¥{item.unitPrice}/小时 × {item.hours}小时
                  </Text>
                </View>
                <Text className={styles.priceAmount}>¥{item.subtotal.toFixed(2)}</Text>
              </View>
            ))
          ) : (
            <View className={styles.priceRow}>
              <Text className={styles.tierName}>场地费</Text>
              <Text className={styles.priceAmount}>¥{courtFeeTotal.toFixed(2)}</Text>
            </View>
          )}
          <View className={styles.priceRow}>
            <Text className={styles.tierName}>场地费小计</Text>
            <Text className={styles.priceAmount}>¥{courtFeeTotal.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {booking.coachName && booking.coachHours && (
        <View className={styles.section}>
          <Text className={styles.sectionTitle}>👨‍🏫 教练费明细</Text>
          <View className={styles.priceCard}>
            <View className={styles.priceRow}>
              <View className={styles.priceLeft}>
                <Text className={styles.tierName}>{booking.coachName} 陪练</Text>
                <Text className={styles.tierDesc}>¥{Math.round(coachFee / booking.coachHours)}/小时 × {booking.coachHours}小时</Text>
              </View>
              <Text className={styles.priceAmount}>¥{coachFee.toFixed(2)}</Text>
            </View>
          </View>
        </View>
      )}

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>📊 费用合计</Text>
        <View className={styles.totalCard}>
          <View className={styles.totalRow}>
            <Text className={styles.totalLabel}>原价（{booking.duration}h）</Text>
            <Text className={styles.totalValue}>¥{originalTotal.toFixed(2)}</Text>
          </View>
          {savedAmount > 0 && (
            <View className={styles.totalRow}>
              <Text className={styles.totalLabel}>阶梯优惠</Text>
              <Text className={styles.totalValueSaved}>-¥{savedAmount.toFixed(2)}</Text>
            </View>
          )}
          <View className={styles.totalDivider}></View>
          <View className={styles.totalRow}>
            <Text className={styles.totalFinalLabel}>应付金额</Text>
            <Text className={styles.totalFinalValue}>¥{finalTotal.toFixed(2)}</Text>
          </View>
          {savedAmount > 0 && (
            <View className={styles.savedBanner}>
              <Text className={styles.savedBannerText}>
                🎉 本单已优惠 <Text className={styles.savedBannerAmount}>¥{savedAmount.toFixed(2)}</Text>
              </Text>
            </View>
          )}
        </View>
      </View>

      {billPaymentInfo?.payment && (
        <View className={styles.section}>
          <Text className={styles.sectionTitle}>💳 支付与退款</Text>
          <View className={styles.infoCard}>
            <View className={styles.infoRow}>
              <Text className={styles.infoLabel}>原支付金额</Text>
              <Text className={styles.infoValue}>¥{billPaymentInfo.payment.originalAmount.toFixed(2)}</Text>
            </View>
            <View className={styles.infoRow}>
              <Text className={styles.infoLabel}>支付方式</Text>
              <Text className={styles.infoValue}>
                {billPaymentInfo.payment.payMethod === 'balance' ? '会员余额' : billPaymentInfo.payment.payMethod === 'mixed' ? '余额+其他' : billPaymentInfo.payment.payMethod}
              </Text>
            </View>
            <View className={styles.infoRow}>
              <Text className={styles.infoLabel}>余额抵扣</Text>
              <Text className={styles.infoValue}>-¥{billPaymentInfo.payment.balanceUsed.toFixed(2)}</Text>
            </View>
            {billPaymentInfo.totalRefunded > 0 && (
              <>
                <View className={styles.divider} />
                <View className={styles.infoRow}>
                  <Text className={styles.refundLabel}>已退款（{billPaymentInfo.refunds.length}笔）</Text>
                  <Text className={styles.refundValue}>-¥{billPaymentInfo.totalRefunded.toFixed(2)}</Text>
                </View>
                {billPaymentInfo.refunds.map((r, i) => (
                  <View key={r.id} className={styles.refundItem}>
                    <Text className={styles.refundItemText}>
                      · {new Date(r.createdAt).toLocaleString('zh-CN')} 退回
                      {r.refundMethod === 'balance' ? '会员余额' : r.refundMethod}
                      {r.reason ? `（${r.reason}）` : ''}
                    </Text>
                    <Text className={styles.refundItemAmount}>-¥{r.refundAmount.toFixed(2)}</Text>
                  </View>
                ))}
                <View className={styles.divider} />
                <View className={styles.infoRow}>
                  <Text className={styles.netLabel}>实付净额</Text>
                  <Text className={styles.netValue}>¥{billPaymentInfo.netPaid.toFixed(2)}</Text>
                </View>
              </>
            )}
          </View>
        </View>
      )}

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>📋 订单信息</Text>
        <View className={styles.infoCard}>
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>下单时间</Text>
            <Text className={styles.infoValue}>
              {new Date(booking.createdAt).toLocaleString('zh-CN')}
            </Text>
          </View>
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>订单状态</Text>
            <Text className={classnames(styles.statusValue, styles[status?.className || ''])}>
              {status?.text}
            </Text>
          </View>
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>会员</Text>
            <Text className={styles.infoValue}>{booking.memberName}</Text>
          </View>
        </View>
      </View>

      {booking.status === 'cancelled' && (
        <View className={styles.cancelNote}>
          <Text className={styles.cancelNoteText}>
            🔔 此订单已取消。如为部分退订产生的拆分订单，可在"我的预约"中查看其他活跃时段。
          </Text>
        </View>
      )}
    </ScrollView>
  )
}

export default BillDetailPage
