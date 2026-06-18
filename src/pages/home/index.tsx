import React, { useState, useEffect, useMemo } from 'react'
import { View, Text, ScrollView, Button, Image } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import { getDateList, mergeAdjacentSlots } from '@/utils/time'
import CourtCard from '@/components/CourtCard'
import TimeSlotGrid from '@/components/TimeSlotGrid'
import type { Court, TimeSlot, Coach } from '@/types'
import styles from './index.module.scss'

const HomePage: React.FC = () => {
  const {
    courts,
    coaches,
    selectedDate,
    selectedCourtId,
    selectedSlots,
    courtSlots,
    selectedCoachId,
    coachHours,
    setSelectedDate,
    setSelectedCourt,
    toggleSlot,
    setSelectedCoach,
    setCoachHours,
    createBooking,
    getSelectedTotalHours,
    getSelectedPriceInfo,
    getCoachPrice,
    isCoachSlotAvailable,
    getCoachOccupancy,
    getTotalPrice,
    loadCourtSlots,
    isSelectedSlotsContinuous,
    getSplitBookingPreview
  } = useBookingStore()

  const dateList = useMemo(() => getDateList(7), [])
  const totalHours = getSelectedTotalHours()
  const priceInfo = getSelectedPriceInfo()
  const coachPrice = getCoachPrice()
  const totalPrice = getTotalPrice()
  const isContinuous = isSelectedSlotsContinuous()

  const selectedCourt = courts.find((c) => c.id === selectedCourtId)
  const currentSlots = courtSlots[`${selectedCourtId}-${selectedDate}`] || []
  const selectedCoach = coaches.find((c) => c.id === selectedCoachId)

  const splitPreview = useMemo(() => {
    return getSplitBookingPreview()
  }, [selectedSlots, selectedCoachId, coachHours, getSplitBookingPreview])

  const displayTotalPrice = useMemo(() => {
    if (splitPreview.length === 0) return 0
    return splitPreview.reduce((sum, p) => sum + p.totalPrice, 0)
  }, [splitPreview])

  const coachAvailability = useMemo(() => {
    const map: Record<string, { available: boolean; conflict: string }> = {}
    if (splitPreview.length === 0) {
      coaches.forEach((c) => {
        map[c.id] = { available: c.status === 'available', conflict: '' }
      })
      return map
    }
    coaches.forEach((coach) => {
      if (coach.status !== 'available') {
        map[coach.id] = { available: false, conflict: coach.status === 'busy' ? '教练正在带课' : '教练休息中' }
        return
      }
      let conflict = ''
      for (const item of splitPreview) {
        if (!isCoachSlotAvailable(coach.id, selectedDate, item.startTime, item.endTime)) {
          const occupancy = getCoachOccupancy(coach.id, selectedDate)
          const cb = occupancy.find(
            (o) => {
              const toMin = (t: string) => {
                const [h, m] = t.split(':').map(Number)
                return h * 60 + m
              }
              return toMin(item.startTime) < toMin(o.endTime) && toMin(item.endTime) > toMin(o.startTime)
            }
          )
          conflict = `${item.startTime}-${item.endTime} 已被${cb?.memberName || '他人'}占用`
          break
        }
      }
      map[coach.id] = { available: conflict === '', conflict }
    })
    return map
  }, [coaches, selectedDate, splitPreview, isCoachSlotAvailable, getCoachOccupancy])

  const availableCoaches = useMemo(
    () => coaches.filter((c) => c.status === 'available'),
    [coaches]
  )

  useEffect(() => {
    if (courts.length > 0 && !selectedCourtId) {
      const firstAvailable = courts.find((c) => c.status === 'available')
      if (firstAvailable) {
        setSelectedCourt(firstAvailable.id)
      }
    }
  }, [courts, selectedCourtId, setSelectedCourt])

  useEffect(() => {
    console.log('[HomePage] Selected:', {
      date: selectedDate,
      court: selectedCourtId,
      slots: selectedSlots.length,
      groups: splitPreview.length,
      coach: selectedCoachId
    })
  }, [selectedDate, selectedCourtId, selectedSlots, splitPreview.length, selectedCoachId])

  const handleCourtSelect = (court: Court) => {
    if (court.status === 'maintenance') {
      Taro.showToast({ title: '场地维护中', icon: 'none' })
      return
    }
    setSelectedCourt(court.id)
  }

  const handleSlotToggle = (slot: TimeSlot) => {
    if (selectedCoachId && slot.status === 'available') {
      const toMin = (t: string) => {
        const [h, m] = t.split(':').map(Number)
        return h * 60 + m
      }
      const newStart = toMin(slot.startTime)
      const newEnd = newStart + slot.duration * 60
      const occupancy = getCoachOccupancy(selectedCoachId, selectedDate)
      for (const cb of occupancy) {
        const cbStart = toMin(cb.startTime)
        const cbEnd = toMin(cb.endTime)
        if (newStart < cbEnd && newEnd > cbStart) {
          Taro.showToast({
            title: `该时段与${cb.coachName}冲突`,
            icon: 'none'
          })
          return
        }
      }
    }
    toggleSlot(slot)
  }

  const handleCoachSelect = (coach: Coach) => {
    const avail = coachAvailability[coach.id]
    if (!avail?.available) {
      Taro.showToast({
        title: avail?.conflict || '教练不可预约',
        icon: 'none'
      })
      return
    }
    if (selectedCoachId === coach.id) {
      setSelectedCoach(null)
    } else {
      setSelectedCoach(coach.id)
    }
  }

  const handleBook = () => {
    if (selectedSlots.length === 0) {
      Taro.showToast({ title: '请先选择时段', icon: 'none' })
      return
    }

    if (!isContinuous) {
      const breakdown = splitPreview.map((p, i) =>
        `${i + 1}. ${p.startTime}-${p.endTime} · ¥${p.totalPrice.toFixed(2)}`
      ).join('\n')
      Taro.showModal({
        title: `将拆分为 ${splitPreview.length} 个订单`,
        content: `合计 ¥${displayTotalPrice.toFixed(2)}\n\n${breakdown}`,
        confirmText: '去支付',
        cancelText: '我再想想',
        success: (res) => {
          if (res.confirm) {
            Taro.navigateTo({ url: '/pages/booking-confirm/index' })
          }
        }
      })
    } else {
      Taro.navigateTo({ url: '/pages/booking-confirm/index' })
    }
  }

  return (
    <View className={styles.container}>
      <View className={styles.heroSection}>
        <Text className={styles.heroTitle}>🎾 网球中心</Text>
        <Text className={styles.heroSubtitle}>选择日期和场地，享受运动时光</Text>
      </View>

      <ScrollView className={styles.dateScroll} scrollX enhanced showScrollbar={false}>
        <View className={styles.dateList}>
          {dateList.map((d) => (
            <View
              key={d.date}
              className={classnames(styles.dateItem, d.date === selectedDate && styles.active)}
              onClick={() => setSelectedDate(d.date)}
            >
              <Text className={styles.dateLabel}>{d.label}</Text>
              <Text className={styles.dateWeekday}>{d.weekday}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <Text className={styles.sectionTitle}>选择场地</Text>

      {courts.map((court) => (
        <CourtCard key={court.id} court={court} onBook={handleCourtSelect} />
      ))}

      {selectedCourt && currentSlots.length > 0 && (
        <>
          <Text className={styles.sectionTitle}>{selectedCourt.name} · 时段选择</Text>
          <TimeSlotGrid
            slots={currentSlots}
            selectedSlotIds={selectedSlots.map((s) => s.id)}
            onToggle={handleSlotToggle}
            tierHint={priceInfo.hint}
          />

          {totalHours > 0 && !isContinuous && (
            <View className={styles.warningBar}>
              <Text className={styles.warningText}>
                ⚠️ 时段不连续，将拆分为 <Text className={styles.warningHighlight}>{splitPreview.length} 个订单</Text>
                ，每单独立按阶梯计费
              </Text>
            </View>
          )}

          {totalHours > 0 && splitPreview.length > 0 && (
            <View className={styles.breakdownCard}>
              <Text className={styles.breakdownTitle}>📋 订单明细</Text>
              {splitPreview.map((item, idx) => (
                <View key={idx} className={styles.breakdownItem}>
                  <View className={styles.breakdownInfo}>
                    <Text className={styles.breakdownTime}>
                      第{idx + 1}单 · {item.startTime}-{item.endTime}
                    </Text>
                    {item.coachHours > 0 && (
                      <Text className={styles.breakdownCoach}>
                        + {item.coachHours}h教练
                      </Text>
                    )}
                  </View>
                  <Text className={styles.breakdownPrice}>¥{item.totalPrice.toFixed(2)}</Text>
                </View>
              ))}
              {splitPreview.length > 1 && (
                <View className={styles.breakdownTotal}>
                  <Text className={styles.breakdownTotalLabel}>合计</Text>
                  <Text className={styles.breakdownTotalPrice}>¥{displayTotalPrice.toFixed(2)}</Text>
                </View>
              )}
            </View>
          )}
        </>
      )}

      {selectedCourt && totalHours > 0 && (
        <>
          <View className={styles.sectionHeader}>
            <Text className={styles.sectionTitle}>🎯 陪练教练（可选）</Text>
            {selectedCoach && (
              <Text className={styles.clearCoach} onClick={() => setSelectedCoach(null)}>
                不选教练
              </Text>
            )}
          </View>

          <ScrollView className={styles.coachScroll} scrollX enhanced showScrollbar={false}>
            <View className={styles.coachList}>
              {coaches.map((coach) => {
                const avail = coachAvailability[coach.id]
                const disabled = !avail?.available
                const isSelected = selectedCoachId === coach.id && !disabled
                return (
                  <View
                    key={coach.id}
                    className={classnames(
                      styles.coachItem,
                      isSelected && styles.coachSelected,
                      disabled && styles.coachDisabled
                    )}
                    onClick={() => handleCoachSelect(coach)}
                  >
                    <Image className={styles.coachAvatar} src={coach.avatar} mode="aspectFill" />
                    {disabled && avail?.conflict && (
                      <View className={styles.coachConflictTag}>
                        <Text>{avail.conflict}</Text>
                      </View>
                    )}
                    <Text className={styles.coachName}>{coach.name}</Text>
                    <Text className={styles.coachLevel}>{coach.level}</Text>
                    <Text className={styles.coachPrice}>¥{coach.pricePerHour}/h</Text>
                  </View>
                )
              })}
            </View>
          </ScrollView>

          {selectedCoach && (
            <View className={styles.coachHourCard}>
              <Text className={styles.coachHourLabel}>加钟时长</Text>
              <View className={styles.coachHourControl}>
                <Button
                  className={classnames(styles.hourBtn, coachHours <= 1 && styles.hourBtnDisabled)}
                  onClick={() => setCoachHours(coachHours - 1)}
                  disabled={coachHours <= 1}
                >
                  -
                </Button>
                <Text className={styles.hourValue}>{coachHours} 小时</Text>
                <Button
                  className={classnames(styles.hourBtn, coachHours >= 8 && styles.hourBtnDisabled)}
                  onClick={() => setCoachHours(coachHours + 1)}
                  disabled={coachHours >= 8}
                >
                  +
                </Button>
              </View>
              <Text className={styles.coachHourPrice}>
                教练费：¥{coachPrice.toFixed(2)} ({selectedCoach.name} × {coachHours}h)
              </Text>
            </View>
          )}
        </>
      )}

      <View className={styles.summaryBar}>
        {totalHours > 0 && (
          <View className={styles.summaryRow}>
            <View className={styles.summaryInfo}>
              {priceInfo.hint && priceInfo.hint.nextTier && isContinuous && (
                <Text className={styles.tipText}>
                  再加 {priceInfo.hint.hoursToNext}小时享 ¥{priceInfo.hint.nextTier.unitPrice}/小时
                </Text>
              )}
              <Text className={styles.summaryText}>
                场地 <Text className={styles.summaryHighlight}>{totalHours}h</Text>
                {selectedCoach && (
                  <Text>
                    {' + '}
                    教练 <Text className={styles.summaryHighlight}>{coachHours}h</Text>
                  </Text>
                )}
              </Text>
            </View>
            <Text className={styles.summaryPrice}>¥{displayTotalPrice.toFixed(2)}</Text>
          </View>
        )}
        <Button
          className={classnames(styles.summaryBtn, totalHours === 0 && styles.disabled)}
          onClick={handleBook}
          disabled={totalHours === 0}
        >
          {totalHours === 0
            ? '请选择时段'
            : isContinuous
              ? `去支付 · ¥${displayTotalPrice.toFixed(2)}`
              : `生成${splitPreview.length}单 · 去支付 ¥${displayTotalPrice.toFixed(2)}`}
        </Button>
      </View>
    </View>
  )
}

export default HomePage
