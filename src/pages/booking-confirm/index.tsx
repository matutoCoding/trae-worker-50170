import React, { useMemo, useState, useEffect } from 'react'
import { View, Text, ScrollView, Button, Image } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import { formatDuration } from '@/utils/time'
import styles from './index.module.scss'

const BookingConfirmPage: React.FC = () => {
  const {
    currentMember,
    selectedDate,
    selectedCourtId,
    courts,
    selectedCoachId,
    coaches,
    coachHours,
    getSplitBookingPreview,
    getPaymentSummary,
    processPaymentAndCreateBooking,
    loadCourtSlots,
    clearSelectedSlots,
    setSelectedCoach,
    setCoachHours,
    isCoachSlotAvailable
  } = useBookingStore()

  const [loading, setLoading] = useState(false)

  const splitPreview = useMemo(() => getSplitBookingPreview(), [getSplitBookingPreview])
  const payment = useMemo(() => getPaymentSummary(), [getPaymentSummary])

  const selectedCourt = courts.find((c) => c.id === selectedCourtId)
  const selectedCoach = coaches.find((c) => c.id === selectedCoachId)

  const coachConflictInfo = useMemo(() => {
    if (!selectedCoachId || splitPreview.length === 0) return { conflict: false, message: '' }
    const coach = coaches.find((c) => c.id === selectedCoachId)
    for (const p of splitPreview) {
      if (p.coachHours > 0 && !isCoachSlotAvailable(selectedCoachId, selectedDate, p.startTime, p.endTime)) {
        return {
          conflict: true,
          message: `${coach?.name || '教练'} 在 ${p.startTime}-${p.endTime} 时段已被占用`
        }
      }
    }
    return { conflict: false, message: '' }
  }, [selectedCoachId, splitPreview, selectedDate, coaches, isCoachSlotAvailable])

  useEffect(() => {
    if (splitPreview.length === 0) {
      Taro.showToast({ title: '请先选择时段', icon: 'none' })
      setTimeout(() => Taro.navigateBack(), 800)
    }
  }, [splitPreview.length])

  const handleConfirmPay = async () => {
    if (coachConflictInfo.conflict) {
      Taro.showModal({
        title: '教练时段冲突',
        content: coachConflictInfo.message + '\n请返回更换教练或时段',
        showCancel: false,
        confirmText: '知道了'
      })
      return
    }
    if (!payment.isBalanceSufficient) {
      Taro.showModal({
        title: '余额不足',
        content: `当前余额 ¥${currentMember.balance.toFixed(2)}，还差 ¥${payment.payAmount.toFixed(2)}，请先充值或选择其他支付方式`,
        showCancel: false,
        confirmText: '知道了'
      })
      return
    }

    setLoading(true)
    Taro.showLoading({ title: '支付中...', mask: true })

    try {
      await new Promise((r) => setTimeout(r, 600))
      const result = processPaymentAndCreateBooking()

      Taro.hideLoading()
      setLoading(false)

      if (result.success) {
        if (selectedCourtId) {
          loadCourtSlots(selectedCourtId, selectedDate)
        }
        Taro.showModal({
          title: '支付成功 🎉',
          content: result.message + `\n\n已从余额扣除 ¥${payment.balanceUsed.toFixed(2)}\n剩余余额 ¥${(currentMember.balance - payment.balanceUsed).toFixed(2)}`,
          showCancel: false,
          confirmText: '好的',
          success: (res) => {
            if (res.confirm) {
              clearSelectedSlots()
              setSelectedCoach(null)
              setCoachHours(0)
              Taro.switchTab({ url: '/pages/orders/index' })
            }
          }
        })
      } else {
        Taro.showToast({ title: result.message, icon: 'none', duration: 2500 })
      }
    } catch (e) {
      Taro.hideLoading()
      setLoading(false)
      Taro.showToast({ title: '支付异常，请重试', icon: 'none' })
    }
  }

  if (splitPreview.length === 0) return null

  return (
    <View className={styles.container}>
      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.header}>
          <Text className={styles.title}>确认支付</Text>
          <Text className={styles.subtitle}>请核对订单信息后确认支付</Text>
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>📍 订单信息</Text>
          <View className={styles.card}>
            <View className={styles.row}>
              <Text className={styles.label}>场地</Text>
              <Text className={styles.value}>{selectedCourt?.name || '-'}</Text>
            </View>
            <View className={styles.row}>
              <Text className={styles.label}>日期</Text>
              <Text className={styles.value}>{selectedDate}</Text>
            </View>
          </View>
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>
            📋 时段明细（{splitPreview.length} 个订单）
          </Text>
          {splitPreview.map((item, idx) => (
            <View key={idx} className={styles.card}>
              <View className={styles.orderHeader}>
                <Text className={styles.orderNum}>订单 {idx + 1}</Text>
                <Text className={styles.orderTotal}>¥{item.totalPrice.toFixed(2)}</Text>
              </View>
              <View className={styles.row}>
                <Text className={styles.label}>时间</Text>
                <Text className={styles.value}>
                  {item.startTime} - {item.endTime}（{formatDuration(item.duration)}）
                </Text>
              </View>
              <View className={styles.row}>
                <Text className={styles.label}>场地费</Text>
                <Text className={styles.value}>¥{item.courtPrice.toFixed(2)}</Text>
              </View>
              {item.coachHours > 0 && (
                <View className={styles.row}>
                  <Text className={styles.label}>教练费</Text>
                  <Text className={styles.value}>
                    {selectedCoach?.name} × {item.coachHours}h = ¥{item.coachPrice.toFixed(2)}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>💰 费用合计</Text>
          <View className={styles.card}>
            <View className={styles.row}>
              <Text className={styles.label}>原价（第一档计价）</Text>
              <Text className={styles.value}>¥{payment.originalAmount.toFixed(2)}</Text>
            </View>
            <View className={styles.row}>
              <Text className={styles.label}>场地费小计</Text>
              <Text className={styles.value}>¥{payment.courtFeeTotal.toFixed(2)}</Text>
            </View>
            {payment.coachFeeTotal > 0 && (
              <View className={styles.row}>
                <Text className={styles.label}>教练费小计</Text>
                <Text className={styles.value}>¥{payment.coachFeeTotal.toFixed(2)}</Text>
              </View>
            )}
            {payment.discountAmount > 0 && (
              <View className={styles.row}>
                <Text className={styles.labelDiscount}>🎉 阶梯优惠</Text>
                <Text className={styles.valueDiscount}>-¥{payment.discountAmount.toFixed(2)}</Text>
              </View>
            )}
            <View className={styles.divider} />
            <View className={styles.rowBold}>
              <Text className={styles.labelBold}>应付金额</Text>
              <Text className={styles.valueBold}>¥{(payment.courtFeeTotal + payment.coachFeeTotal).toFixed(2)}</Text>
            </View>
          </View>
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>💳 支付方式</Text>
          <View className={styles.card}>
            <View className={styles.payMethod}>
              <View className={styles.payLeft}>
                <View className={styles.payIcon}>
                  <Text>💵</Text>
                </View>
                <View className={styles.payText}>
                  <Text className={styles.payTitle}>会员余额抵扣</Text>
                  <Text className={styles.payDesc}>
                    当前余额 ¥{currentMember.balance.toFixed(2)}
                    {!payment.isBalanceSufficient && (
                      <Text className={styles.insufficient}> （不足）</Text>
                    )}
                  </Text>
                </View>
              </View>
              <View className={styles.payRight}>
                <Text className={styles.payAmount}>-¥{payment.balanceUsed.toFixed(2)}</Text>
              </View>
            </View>
            {payment.payAmount > 0 && (
              <View className={styles.payMethod}>
                <View className={styles.payLeft}>
                  <View className={styles.payIcon}>
                    <Text>💳</Text>
                  </View>
                  <View className={styles.payText}>
                    <Text className={styles.payTitle}>其他支付方式</Text>
                    <Text className={styles.payDesc}>微信 / 支付宝</Text>
                  </View>
                </View>
                <View className={styles.payRight}>
                  <Text className={styles.payAmount}>¥{payment.payAmount.toFixed(2)}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        <View className={styles.section}>
          {coachConflictInfo.conflict && (
            <View className={styles.conflictCard}>
              <Text className={styles.conflictIcon}>⚠️</Text>
              <View className={styles.conflictText}>
                <Text className={styles.conflictTitle}>教练时段冲突</Text>
                <Text className={styles.conflictDesc}>{coachConflictInfo.message}</Text>
                <Text className={styles.conflictHint}>请返回更换教练或时段</Text>
              </View>
            </View>
          )}
          <View className={styles.balanceCard}>
            <View className={styles.balanceLeft}>
              <Text className={styles.balanceLabel}>支付后余额</Text>
              <Text className={styles.balanceValue}>¥{payment.balanceAfter.toFixed(2)}</Text>
            </View>
            <View className={classnames(styles.balanceTag, payment.isBalanceSufficient && styles.sufficient)}>
              {payment.isBalanceSufficient ? '余额充足 ✓' : '余额不足 ✗'}
            </View>
          </View>
        </View>
      </ScrollView>

      <View className={styles.bottomBar}>
        <View className={styles.bottomInfo}>
          <Text className={styles.bottomLabel}>实付</Text>
          <Text className={styles.bottomPrice}>
            ¥{(payment.courtFeeTotal + payment.coachFeeTotal).toFixed(2)}
          </Text>
        </View>
        <Button
          className={classnames(
            styles.confirmBtn,
            (!payment.isBalanceSufficient || coachConflictInfo.conflict) && styles.btnDisabled
          )}
          onClick={handleConfirmPay}
          disabled={loading || !payment.isBalanceSufficient || coachConflictInfo.conflict}
          loading={loading}
        >
          {loading
            ? '支付中...'
            : coachConflictInfo.conflict
              ? '教练时段冲突'
              : payment.isBalanceSufficient
                ? `确认支付 ¥${(payment.courtFeeTotal + payment.coachFeeTotal).toFixed(2)}`
                : '余额不足'}
        </Button>
      </View>
    </View>
  )
}

export default BookingConfirmPage
