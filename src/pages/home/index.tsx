import React, { useState, useEffect, useMemo } from 'react'
import { View, Text, ScrollView, Button } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import { getDateList } from '@/utils/time'
import CourtCard from '@/components/CourtCard'
import TimeSlotGrid from '@/components/TimeSlotGrid'
import type { Court, TimeSlot } from '@/types'
import styles from './index.module.scss'

const HomePage: React.FC = () => {
  const {
    courts,
    selectedDate,
    selectedCourtId,
    selectedSlots,
    courtSlots,
    setSelectedDate,
    setSelectedCourt,
    toggleSlot,
    createBooking,
    getSelectedTotalHours,
    getSelectedPriceInfo,
    loadCourtSlots
  } = useBookingStore()

  const dateList = useMemo(() => getDateList(7), [])
  const totalHours = getSelectedTotalHours()
  const priceInfo = getSelectedPriceInfo()

  const selectedCourt = courts.find((c) => c.id === selectedCourtId)
  const currentSlots = courtSlots[`${selectedCourtId}-${selectedDate}`] || []

  useEffect(() => {
    if (courts.length > 0 && !selectedCourtId) {
      const firstAvailable = courts.find((c) => c.status === 'available')
      if (firstAvailable) {
        setSelectedCourt(firstAvailable.id)
      }
    }
  }, [courts, selectedCourtId, setSelectedCourt])

  useEffect(() => {
    console.log('[HomePage] Selected:', { date: selectedDate, court: selectedCourtId, slots: selectedSlots.length })
  }, [selectedDate, selectedCourtId, selectedSlots])

  const handleCourtSelect = (court: Court) => {
    if (court.status === 'maintenance') {
      Taro.showToast({ title: '场地维护中', icon: 'none' })
      return
    }
    setSelectedCourt(court.id)
  }

  const handleSlotToggle = (slot: TimeSlot) => {
    toggleSlot(slot)
  }

  const handleBook = () => {
    if (selectedSlots.length === 0) {
      Taro.showToast({ title: '请先选择时段', icon: 'none' })
      return
    }
    const booking = createBooking()
    if (booking) {
      Taro.showToast({ title: '预约成功', icon: 'success' })
      if (selectedCourtId) {
        loadCourtSlots(selectedCourtId, selectedDate)
      }
      console.log('[HomePage] Booking created:', booking.id)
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
        </>
      )}

      <View className={styles.summaryBar}>
        {totalHours > 0 && (
          <View className={styles.summaryRow}>
            <View className={styles.summaryInfo}>
              {priceInfo.hint && priceInfo.hint.nextTier && (
                <Text className={styles.tipText}>
                  再加 {priceInfo.hint.hoursToNext}小时享 ¥{priceInfo.hint.nextTier.unitPrice}/小时
                </Text>
              )}
              <Text className={styles.summaryText}>
                已选 <Text className={styles.summaryHighlight}>{totalHours}</Text> 小时
                {selectedSlots.length > 1 && <Text className={styles.summaryHighlight}>（已连订合并）</Text>}
              </Text>
            </View>
            <Text className={styles.summaryPrice}>¥{priceInfo.total.toFixed(2)}</Text>
          </View>
        )}
        <Button
          className={classnames(styles.summaryBtn, totalHours === 0 && styles.disabled)}
          onClick={handleBook}
          disabled={totalHours === 0}
        >
          {totalHours === 0 ? '请选择时段' : `确认预约 · ¥${priceInfo.total.toFixed(2)}`}
        </Button>
      </View>
    </View>
  )
}

export default HomePage
