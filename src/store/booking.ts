import { create } from 'zustand'
import type {
  TimeSlot,
  Booking,
  Court,
  Member,
  Coach,
  PriceTier,
  PaymentRecord,
  RefundRecord,
  CoachBooking
} from '@/types'
import { calculatePriceByHours, getNextTierHint } from '@/utils/pricing'
import { mergeAdjacentSlots, getGroupTimeRange, generateTimeSlots } from '@/utils/time'
import { mockCourts, mockBookings, mockMember, mockCoaches, mockPriceTiers } from '@/data/courts'

interface BookingState {
  currentMember: Member
  courts: Court[]
  coaches: Coach[]
  bookings: Booking[]
  priceTiers: PriceTier[]
  paymentRecords: PaymentRecord[]
  refundRecords: RefundRecord[]
  coachBookings: CoachBooking[]

  selectedDate: string
  selectedCourtId: string | null
  selectedSlots: TimeSlot[]
  courtSlots: Record<string, TimeSlot[]>

  selectedCoachId: string | null
  coachHours: number

  setSelectedDate: (date: string) => void
  setSelectedCourt: (courtId: string) => void
  toggleSlot: (slot: TimeSlot) => void
  clearSelectedSlots: () => void
  setSelectedCoach: (coachId: string | null) => void
  setCoachHours: (hours: number) => void

  createBooking: () => Booking[] | null
  processPaymentAndCreateBooking: () => {
    success: boolean
    message: string
    bookings?: Booking[]
    payment?: PaymentRecord
  }
  cancelBooking: (bookingId: string, slotIds?: string[]) => boolean
  cancelBookingWithRefund: (
    bookingId: string,
    slotIds?: string[],
    reason?: string
  ) => {
    success: boolean
    message: string
    refund?: RefundRecord
  }
  previewPartialCancel: (
    bookingId: string,
    slotIds: string[]
  ) => {
    cancelledCourtFee: number
    cancelledCoachFee: number
    refundAmount: number
    cancelledCoachHours: number
    keptCoachHours: number
  } | null

  getSelectedTotalHours: () => number
  getSelectedPriceInfo: () => { total: number; detail: any[]; hint: any }
  getCoachPrice: () => number
  getTotalPrice: () => number
  getPaymentSummary: () => {
    originalAmount: number
    courtFeeTotal: number
    coachFeeTotal: number
    discountAmount: number
    balanceUsed: number
    payAmount: number
    isBalanceSufficient: boolean
    balanceAfter: number
  }

  loadCourtSlots: (courtId: string, date: string) => void
  getBookingById: (id: string) => Booking | undefined
  getPaymentById: (id: string) => PaymentRecord | undefined
  getRefundsByBookingId: (bookingId: string) => RefundRecord[]
  getCoachOccupancy: (coachId: string, date: string) => CoachBooking[]
  isCoachSlotAvailable: (coachId: string, date: string, startTime: string, endTime: string) => boolean

  addPriceTier: (tier: Omit<PriceTier, 'id'>) => void
  updatePriceTier: (id: string, updates: Partial<PriceTier>) => void
  removePriceTier: (id: string) => void
  resetPriceTiers: () => void

  isSelectedSlotsContinuous: () => boolean
  getSlotGroupPriceInfo: (slots: TimeSlot[]) => { total: number; detail: any[]; duration: number }
  getSplitBookingPreview: () => Array<{
    startTime: string
    endTime: string
    duration: number
    courtPrice: number
    coachPrice: number
    totalPrice: number
    priceDetail: any[]
    coachHours: number
  }>
}

const initialCoachBookings: CoachBooking[] = [
  {
    id: 'CB001',
    coachId: 'CO001',
    coachName: '王教练',
    date: new Date().toISOString().split('T')[0],
    startTime: '14:00',
    endTime: '18:00',
    hours: 4,
    bookingId: 'B1002',
    memberId: 'M002',
    memberName: '李发球',
    createdAt: new Date(Date.now() - 172800000).toISOString()
  }
]

export const useBookingStore = create<BookingState>((set, get) => ({
  currentMember: mockMember,
  courts: mockCourts,
  coaches: mockCoaches,
  bookings: mockBookings,
  priceTiers: [...mockPriceTiers],
  paymentRecords: [],
  refundRecords: [],
  coachBookings: initialCoachBookings,

  selectedDate: new Date().toISOString().split('T')[0],
  selectedCourtId: null,
  selectedSlots: [],
  courtSlots: {},

  selectedCoachId: null,
  coachHours: 0,

  setSelectedDate: (date) => {
    set({ selectedDate: date, selectedSlots: [] })
    const { selectedCourtId, loadCourtSlots } = get()
    if (selectedCourtId) {
      loadCourtSlots(selectedCourtId, date)
    }
  },

  setSelectedCourt: (courtId) => {
    set({ selectedCourtId: courtId, selectedSlots: [] })
    const { selectedDate, loadCourtSlots } = get()
    loadCourtSlots(courtId, selectedDate)
  },

  toggleSlot: (slot) => {
    const { selectedSlots } = get()
    const exists = selectedSlots.find((s) => s.id === slot.id)

    if (exists) {
      set({ selectedSlots: selectedSlots.filter((s) => s.id !== slot.id) })
    } else {
      if (slot.status === 'available') {
        set({ selectedSlots: [...selectedSlots, slot] })
      }
    }
  },

  clearSelectedSlots: () => set({ selectedSlots: [] }),

  setSelectedCoach: (coachId) => {
    set({ selectedCoachId: coachId })
    if (coachId && get().coachHours === 0) {
      set({ coachHours: 1 })
    }
    if (!coachId) {
      set({ coachHours: 0 })
    }
  },

  setCoachHours: (hours) => {
    set({ coachHours: Math.max(0, Math.min(8, hours)) })
  },

  getSelectedTotalHours: () => {
    const { selectedSlots } = get()
    return selectedSlots.reduce((sum, s) => sum + s.duration, 0)
  },

  getSelectedPriceInfo: () => {
    const hours = get().getSelectedTotalHours()
    const tiers = get().priceTiers
    const { total, detail } = calculatePriceByHours(hours, tiers)
    const hint = getNextTierHint(hours, tiers)
    return { total, detail, hint }
  },

  getCoachPrice: () => {
    const { selectedCoachId, coachHours, coaches } = get()
    if (!selectedCoachId || coachHours <= 0) return 0
    const coach = coaches.find((c) => c.id === selectedCoachId)
    if (!coach) return 0
    return coach.pricePerHour * coachHours
  },

  getTotalPrice: () => {
    const courtPrice = get().getSelectedPriceInfo().total
    const coachPrice = get().getCoachPrice()
    return Math.round((courtPrice + coachPrice) * 100) / 100
  },

  loadCourtSlots: (courtId, date) => {
    const { bookings } = get()
    const slots = generateTimeSlots(courtId, date)

    const dateBookings = bookings.filter(
      (b) => b.courtId === courtId && b.date === date && b.status === 'active'
    )

    const bookedSlotIds = new Set<string>()
    dateBookings.forEach((b) => b.slots.forEach((sid) => bookedSlotIds.add(sid)))

    slots.forEach((slot) => {
      if (bookedSlotIds.has(slot.id)) {
        slot.status = 'booked'
        const booking = dateBookings.find((b) => b.slots.includes(slot.id))
        if (booking) {
          slot.bookingId = booking.id
          slot.memberId = booking.memberId
        }
      }
    })

    set((state) => ({
      courtSlots: { ...state.courtSlots, [`${courtId}-${date}`]: slots }
    }))
  },

  getBookingById: (id) => {
    return get().bookings.find((b) => b.id === id)
  },

  isSelectedSlotsContinuous: () => {
    const { selectedSlots } = get()
    if (selectedSlots.length <= 1) return true
    const groups = mergeAdjacentSlots(selectedSlots)
    return groups.length === 1
  },

  getSlotGroupPriceInfo: (slots) => {
    const duration = slots.reduce((sum, s) => sum + s.duration, 0)
    const tiers = get().priceTiers
    const { total, detail } = calculatePriceByHours(duration, tiers)
    return { total, detail, duration }
  },

  getSplitBookingPreview: () => {
    const { selectedSlots, selectedCoachId, coaches, coachHours } = get()
    if (selectedSlots.length === 0) return []

    const groups = mergeAdjacentSlots(selectedSlots)
    const coach = coaches.find((c) => c.id === selectedCoachId)
    const totalDuration = get().getSelectedTotalHours()

    let groupCoachHoursList: number[] = []
    if (coach && coachHours > 0 && groups.length > 0) {
      const floorList = groups.map((g) => {
        const dur = g.reduce((sum, s) => sum + s.duration, 0)
        return Math.floor((dur / totalDuration) * coachHours)
      })
      const assigned = floorList.reduce((a, b) => a + b, 0)
      let remaining = coachHours - assigned
      const indices = groups
        .map((_, i) => i)
        .sort((a, b) => {
          const durA = groups[a].reduce((sum, s) => sum + s.duration, 0)
          const durB = groups[b].reduce((sum, s) => sum + s.duration, 0)
          return durB - durA
        })
      groupCoachHoursList = [...floorList]
      let idx = 0
      while (remaining > 0 && idx < indices.length) {
        groupCoachHoursList[indices[idx]] += 1
        remaining -= 1
        idx += 1
      }
      groupCoachHoursList = groupCoachHoursList.map((h) => Math.max(0, h))
    }

    return groups.map((group, groupIdx) => {
      const timeRange = getGroupTimeRange(group)
      const { total: courtPrice, detail } = get().getSlotGroupPriceInfo(group)

      const groupCoachHours = groupCoachHoursList[groupIdx] || 0
      const groupCoachPrice = coach && groupCoachHours > 0 ? coach.pricePerHour * groupCoachHours : 0

      return {
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
        duration: timeRange.duration,
        courtPrice,
        coachPrice: groupCoachPrice,
        totalPrice: Math.round((courtPrice + groupCoachPrice) * 100) / 100,
        priceDetail: detail,
        coachHours: groupCoachHours
      }
    })
  },

  createBooking: () => {
    const {
      selectedSlots,
      selectedCourtId,
      selectedDate,
      courts,
      currentMember,
      selectedCoachId,
      coaches,
      coachHours,
      priceTiers
    } = get()

    if (selectedSlots.length === 0 || !selectedCourtId) return null

    const court = courts.find((c) => c.id === selectedCourtId)
    if (!court) return null

    const groups = mergeAdjacentSlots(selectedSlots)
    const coach = coaches.find((c) => c.id === selectedCoachId)
    const totalDuration = selectedSlots.reduce((sum, s) => sum + s.duration, 0)

    let groupCoachHoursList: number[] = []
    if (coach && coachHours > 0 && groups.length > 0) {
      const floorList = groups.map((g) => {
        const dur = g.reduce((sum, s) => sum + s.duration, 0)
        return Math.floor((dur / totalDuration) * coachHours)
      })
      const assigned = floorList.reduce((a, b) => a + b, 0)
      let remaining = coachHours - assigned
      const indices = groups
        .map((_, i) => i)
        .sort((a, b) => {
          const durA = groups[a].reduce((sum, s) => sum + s.duration, 0)
          const durB = groups[b].reduce((sum, s) => sum + s.duration, 0)
          return durB - durA
        })
      groupCoachHoursList = [...floorList]
      let idx = 0
      while (remaining > 0 && idx < indices.length) {
        groupCoachHoursList[indices[idx]] += 1
        remaining -= 1
        idx += 1
      }
      groupCoachHoursList = groupCoachHoursList.map((h) => Math.max(0, h))
    }

    const createdBookings: Booking[] = []

    groups.forEach((group, groupIdx) => {
      const timeRange = getGroupTimeRange(group)
      const { total: courtTotal, detail } = calculatePriceByHours(timeRange.duration, priceTiers)

      const groupCoachHours = groupCoachHoursList[groupIdx] || 0
      const groupCoachFee = coach && groupCoachHours > 0 ? coach.pricePerHour * groupCoachHours : 0

      const booking: Booking = {
        id: `B${Date.now()}-${groupIdx}`,
        memberId: currentMember.id,
        memberName: currentMember.name,
        courtId: selectedCourtId,
        courtName: court.name,
        date: selectedDate,
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
        duration: timeRange.duration,
        slots: group.map((s) => s.id),
        isMerged: group.length > 1,
        status: 'active',
        totalPrice: Math.round((courtTotal + groupCoachFee) * 100) / 100,
        priceDetail: detail,
        coachId: coach?.id,
        coachName: coach?.name,
        coachHours: coach && coachHours > 0 ? groupCoachHours : undefined,
        createdAt: new Date().toISOString()
      }

      createdBookings.push(booking)
    })

    set((state) => ({
      bookings: [...state.bookings, ...createdBookings],
      selectedSlots: [],
      selectedCoachId: null,
      coachHours: 0
    }))

    console.log('[Booking] Created', createdBookings.length, 'booking(s):', createdBookings.map((b) => b.id))
    return createdBookings
  },

  previewPartialCancel: (bookingId, slotIds) => {
    const { bookings, priceTiers, coaches } = get()
    const booking = bookings.find((b) => b.id === bookingId)
    if (!booking) return null
    if (!slotIds || slotIds.length === 0) {
      return {
        cancelledCourtFee: 0,
        cancelledCoachFee: 0,
        refundAmount: 0,
        cancelledCoachHours: 0,
        keptCoachHours: booking.coachHours || 0
      }
    }

    const keepSlotIds = booking.slots.filter((sid) => !slotIds.includes(sid))
    if (keepSlotIds.length === 0) {
      const cancelledCourtFee = booking.totalPrice - ((booking.coachHours || 0) > 0 && booking.coachId
        ? (coaches.find((c) => c.id === booking.coachId)?.pricePerHour || 0) * (booking.coachHours || 0)
        : 0)
      const coach = booking.coachId ? coaches.find((c) => c.id === booking.coachId) : null
      const cancelledCoachFee = coach && booking.coachHours ? coach.pricePerHour * booking.coachHours : 0
      return {
        cancelledCourtFee: Math.round(cancelledCourtFee * 100) / 100,
        cancelledCoachFee: Math.round(cancelledCoachFee * 100) / 100,
        refundAmount: booking.totalPrice,
        cancelledCoachHours: booking.coachHours || 0,
        keptCoachHours: 0
      }
    }

    const allSlots = generateTimeSlots(booking.courtId, booking.date)
    const keepSlots = allSlots.filter((s) => keepSlotIds.includes(s.id))
    const cancelledSlots = allSlots.filter((s) => slotIds.includes(s.id))
    const keepGroups = mergeAdjacentSlots(keepSlots)
    const cancelledGroups = mergeAdjacentSlots(cancelledSlots)

    const coach = booking.coachId ? coaches.find((c) => c.id === booking.coachId) : null
    const originalCoachHours = booking.coachHours || 0

    const allGroups = [...cancelledGroups, ...keepGroups]
    const cancelledGroupCount = cancelledGroups.length
    let allGroupCoachHours: number[] = []
    if (coach && originalCoachHours > 0 && allGroups.length > 0) {
      const floorList = allGroups.map((g) => {
        const dur = g.reduce((sum, s) => sum + s.duration, 0)
        return Math.floor((dur / booking.duration) * originalCoachHours)
      })
      const assigned = floorList.reduce((a, b) => a + b, 0)
      let remaining = originalCoachHours - assigned
      const indices = allGroups
        .map((_, i) => i)
        .sort((a, b) => {
          const durA = allGroups[a].reduce((sum, s) => sum + s.duration, 0)
          const durB = allGroups[b].reduce((sum, s) => sum + s.duration, 0)
          return durB - durA
        })
      allGroupCoachHours = [...floorList]
      let idx = 0
      while (remaining > 0 && idx < indices.length) {
        allGroupCoachHours[indices[idx]] += 1
        remaining -= 1
        idx += 1
      }
      allGroupCoachHours = allGroupCoachHours.map((h) => Math.max(0, h))
    }

    let cancelledCourtFee = 0
    let cancelledCoachHours = 0
    cancelledGroups.forEach((group, idx) => {
      const timeRange = getGroupTimeRange(group)
      const { total: courtTotal } = calculatePriceByHours(timeRange.duration, priceTiers)
      cancelledCourtFee += courtTotal
      const groupCoachHours = allGroupCoachHours[idx] || 0
      cancelledCoachHours += groupCoachHours
    })
    cancelledCourtFee = Math.round(cancelledCourtFee * 100) / 100

    let keptCoachHours = 0
    keepGroups.forEach((_, idx) => {
      const globalIdx = cancelledGroupCount + idx
      keptCoachHours += allGroupCoachHours[globalIdx] || 0
    })

    const cancelledCoachFee = coach && cancelledCoachHours > 0
      ? Math.round(coach.pricePerHour * cancelledCoachHours * 100) / 100
      : 0

    return {
      cancelledCourtFee,
      cancelledCoachFee,
      refundAmount: Math.round((cancelledCourtFee + cancelledCoachFee) * 100) / 100,
      cancelledCoachHours,
      keptCoachHours
    }
  },

  cancelBooking: (bookingId, slotIds) => {
    const { bookings, priceTiers, coaches } = get()
    const booking = bookings.find((b) => b.id === bookingId)
    if (!booking) return false

    if (!slotIds || slotIds.length === 0 || slotIds.length >= booking.slots.length) {
      set((state) => ({
        bookings: state.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'cancelled' as const } : b
        )
      }))
      console.log('[Booking] Cancelled full booking:', bookingId)
      return true
    }

    const keepSlotIds = booking.slots.filter((sid) => !slotIds.includes(sid))
    const allSlots = generateTimeSlots(booking.courtId, booking.date)
    const keepSlots = allSlots.filter((s) => keepSlotIds.includes(s.id))
    const cancelledSlots = allSlots.filter((s) => slotIds.includes(s.id))
    const keepGroups = mergeAdjacentSlots(keepSlots)
    const cancelledGroups = mergeAdjacentSlots(cancelledSlots)

    const updatedBookings = bookings.filter((b) => b.id !== bookingId)

    const coach = booking.coachId ? coaches.find((c) => c.id === booking.coachId) : null
    const originalCoachHours = booking.coachHours || 0

    const allGroups = [...cancelledGroups, ...keepGroups]
    const cancelledGroupCount = cancelledGroups.length
    let allGroupCoachHours: number[] = []
    if (coach && originalCoachHours > 0 && allGroups.length > 0) {
      const floorList = allGroups.map((g) => {
        const dur = g.reduce((sum, s) => sum + s.duration, 0)
        return Math.floor((dur / booking.duration) * originalCoachHours)
      })
      const assigned = floorList.reduce((a, b) => a + b, 0)
      let remaining = originalCoachHours - assigned
      const indices = allGroups
        .map((_, i) => i)
        .sort((a, b) => {
          const durA = allGroups[a].reduce((sum, s) => sum + s.duration, 0)
          const durB = allGroups[b].reduce((sum, s) => sum + s.duration, 0)
          return durB - durA
        })
      allGroupCoachHours = [...floorList]
      let idx = 0
      while (remaining > 0 && idx < indices.length) {
        allGroupCoachHours[indices[idx]] += 1
        remaining -= 1
        idx += 1
      }
      allGroupCoachHours = allGroupCoachHours.map((h) => Math.max(0, h))
    }

    cancelledGroups.forEach((group, idx) => {
      const timeRange = getGroupTimeRange(group)
      const { total: courtTotal, detail } = calculatePriceByHours(timeRange.duration, priceTiers)

      const groupCoachHours = allGroupCoachHours[idx] || 0
      const groupCoachFee = coach && groupCoachHours > 0 ? coach.pricePerHour * groupCoachHours : 0

      const cancelledBooking: Booking = {
        ...booking,
        id: `${bookingId}-CAN${idx}`,
        status: 'cancelled',
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
        duration: timeRange.duration,
        slots: group.map((s) => s.id),
        isMerged: group.length > 1,
        totalPrice: Math.round((courtTotal + groupCoachFee) * 100) / 100,
        priceDetail: detail,
        coachHours: coach && booking.coachHours ? groupCoachHours : undefined
      }
      updatedBookings.push(cancelledBooking)
    })

    keepGroups.forEach((group, idx) => {
      const timeRange = getGroupTimeRange(group)
      const { total: courtTotal, detail } = calculatePriceByHours(timeRange.duration, priceTiers)

      const globalIdx = cancelledGroupCount + idx
      const groupCoachHours = allGroupCoachHours[globalIdx] || 0
      const groupCoachFee = coach && groupCoachHours > 0 ? coach.pricePerHour * groupCoachHours : 0

      const newBooking: Booking = {
        ...booking,
        id: `${bookingId}-S${idx}`,
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
        duration: timeRange.duration,
        slots: group.map((s) => s.id),
        isMerged: group.length > 1,
        totalPrice: Math.round((courtTotal + groupCoachFee) * 100) / 100,
        priceDetail: detail,
        coachHours: coach && booking.coachHours ? groupCoachHours : undefined,
        status: 'active'
      }
      updatedBookings.push(newBooking)
    })

    set({ bookings: updatedBookings })
    console.log('[Booking] Split booking:', bookingId, 'into', keepGroups.length, 'active +', cancelledGroups.length, 'cancelled')
    return true
  },

  getPaymentSummary: () => {
    const { currentMember, getSplitBookingPreview, getSelectedTotalHours, priceTiers, selectedCoachId, coaches, coachHours } = get()
    const preview = getSplitBookingPreview()

    if (preview.length === 0) {
      return {
        originalAmount: 0,
        courtFeeTotal: 0,
        coachFeeTotal: 0,
        discountAmount: 0,
        balanceUsed: 0,
        payAmount: 0,
        isBalanceSufficient: true,
        balanceAfter: currentMember.balance
      }
    }

    const courtFeeTotal = Math.round(preview.reduce((sum, p) => sum + p.courtPrice, 0) * 100) / 100
    const coachFeeTotal = Math.round(preview.reduce((sum, p) => sum + p.coachPrice, 0) * 100) / 100
    const totalHours = getSelectedTotalHours()
    const originalCourtPrice = totalHours * (priceTiers[0]?.unitPrice || 120)
    let originalCoachPrice = 0
    if (selectedCoachId && coachHours > 0) {
      const coach = coaches.find((c) => c.id === selectedCoachId)
      if (coach) originalCoachPrice = coach.pricePerHour * coachHours
    }
    const originalAmount = Math.round((originalCourtPrice + originalCoachPrice) * 100) / 100
    const discount = Math.max(0, Math.round((originalCourtPrice - courtFeeTotal) * 100) / 100)
    const totalPayable = Math.round((courtFeeTotal + coachFeeTotal) * 100) / 100

    const balanceUsed = Math.min(currentMember.balance, totalPayable)
    const payAmount = Math.max(0, Math.round((totalPayable - balanceUsed) * 100) / 100)
    const isBalanceSufficient = currentMember.balance >= totalPayable
    const balanceAfter = Math.round((currentMember.balance - balanceUsed) * 100) / 100

    return {
      originalAmount,
      courtFeeTotal,
      coachFeeTotal,
      discountAmount: discount,
      balanceUsed,
      payAmount,
      isBalanceSufficient,
      balanceAfter
    }
  },

  processPaymentAndCreateBooking: () => {
    const { createBooking, getPaymentSummary, currentMember, getSplitBookingPreview, selectedDate, selectedCoachId, coaches, isCoachSlotAvailable } = get()
    const preview = getSplitBookingPreview()
    if (preview.length === 0) {
      return { success: false, message: '请先选择时段' }
    }

    const summary = getPaymentSummary()
    if (!summary.isBalanceSufficient) {
      return {
        success: false,
        message: `余额不足！还差 ¥${(summary.payAmount).toFixed(2)}，请先充值`
      }
    }

    const coach = selectedCoachId ? coaches.find((c) => c.id === selectedCoachId) : null
    if (coach) {
      for (let i = 0; i < preview.length; i++) {
        const p = preview[i]
        if (p.coachHours > 0) {
          if (!isCoachSlotAvailable(selectedCoachId!, selectedDate, p.startTime, p.endTime)) {
            return {
              success: false,
              message: `${coach.name} 在 ${p.startTime}-${p.endTime} 时段已被占用，请更换教练或时段`
            }
          }
        }
      }
    }

    const bookings = createBooking()
    if (!bookings || bookings.length === 0) {
      return { success: false, message: '创建订单失败' }
    }

    const payment: PaymentRecord = {
      id: `PAY${Date.now()}`,
      bookingIds: bookings.map((b) => b.id),
      memberId: currentMember.id,
      memberName: currentMember.name,
      originalAmount: summary.originalAmount,
      courtFeeTotal: summary.courtFeeTotal,
      coachFeeTotal: summary.coachFeeTotal,
      discountAmount: summary.discountAmount,
      balanceUsed: summary.balanceUsed,
      payAmount: summary.payAmount,
      payMethod: summary.payAmount === 0 ? 'balance' : 'mixed',
      status: 'success',
      createdAt: new Date().toISOString()
    }

    const newCoachBookings: CoachBooking[] = []
    bookings.forEach((b, idx) => {
      if (b.coachId && b.coachHours) {
        newCoachBookings.push({
          id: `CB${Date.now()}-${idx}`,
          coachId: b.coachId,
          coachName: b.coachName!,
          date: b.date,
          startTime: b.startTime,
          endTime: b.endTime,
          hours: b.coachHours,
          bookingId: b.id,
          memberId: currentMember.id,
          memberName: currentMember.name,
          createdAt: new Date().toISOString()
        })
      }
    })

    set((state) => ({
      currentMember: {
        ...state.currentMember,
        balance: summary.balanceAfter
      },
      paymentRecords: [...state.paymentRecords, payment],
      coachBookings: [...state.coachBookings, ...newCoachBookings]
    }))

    console.log('[Payment] Created payment', payment.id, 'for', bookings.length, 'bookings')
    return {
      success: true,
      message: `支付成功！已生成 ${bookings.length} 个订单`,
      bookings,
      payment
    }
  },

  cancelBookingWithRefund: (bookingId, slotIds, reason = '用户主动取消') => {
    const { bookings, currentMember, coachBookings, paymentRecords } = get()
    const booking = bookings.find((b) => b.id === bookingId)
    if (!booking) return { success: false, message: '订单不存在' }

    const isFullCancel = !slotIds || slotIds.length === 0 || slotIds.length >= booking.slots.length

    const result = get().cancelBooking(bookingId, slotIds)
    if (!result) return { success: false, message: '取消订单失败' }

    const state = get()
    const updatedBookings = state.bookings

    const cancelledBookings = updatedBookings.filter(
      (b) => b.id.startsWith(`${bookingId}-CAN`) || (isFullCancel && b.id === bookingId && b.status === 'cancelled')
    )

    const refundAmount = Math.round(cancelledBookings.reduce((sum, b) => sum + b.totalPrice, 0) * 100) / 100

    let relatedPaymentId = ''
    let originalPayAmount = refundAmount
    const baseId = bookingId.replace(/-CAN\d*$|-S\d*$/, '')
    const foundPayment = state.paymentRecords.find((p) =>
      p.bookingIds.some((id) => id === bookingId || id.startsWith(baseId))
    )
    if (foundPayment) {
      relatedPaymentId = foundPayment.id
      originalPayAmount = Math.min(foundPayment.balanceUsed, refundAmount)
    }

    const refund: RefundRecord = {
      id: `REF${Date.now()}`,
      relatedPaymentId,
      originalBookingId: bookingId,
      refundedBookingIds: cancelledBookings.map((b) => b.id),
      memberId: currentMember.id,
      memberName: currentMember.name,
      originalPayAmount,
      refundAmount,
      refundMethod: 'balance',
      status: 'completed',
      reason,
      createdAt: new Date().toISOString()
    }

    const removedCoachBookingIds = new Set<string>()
    coachBookings.forEach((cb) => {
      if (cb.bookingId === bookingId || cancelledBookings.some((b) => b.id === cb.bookingId)) {
        removedCoachBookingIds.add(cb.id)
      }
    })
    const keptCoachBookings = coachBookings.filter((cb) => !removedCoachBookingIds.has(cb.id))

    const newCoachBookingsFromSplit: CoachBooking[] = []
    updatedBookings.forEach((b) => {
      if (b.id.startsWith(`${bookingId}-S`) && b.coachId && b.coachHours && b.status === 'active') {
        const alreadyExists = keptCoachBookings.some((cb) => cb.bookingId === b.id)
        if (!alreadyExists) {
          newCoachBookingsFromSplit.push({
            id: `CB${Date.now()}-${b.id}`,
            coachId: b.coachId,
            coachName: b.coachName!,
            date: b.date,
            startTime: b.startTime,
            endTime: b.endTime,
            hours: b.coachHours,
            bookingId: b.id,
            memberId: currentMember.id,
            memberName: currentMember.name,
            createdAt: new Date().toISOString()
          })
        }
      }
    })

    set((s) => ({
      currentMember: {
        ...s.currentMember,
        balance: Math.round((s.currentMember.balance + refundAmount) * 100) / 100
      },
      refundRecords: [...s.refundRecords, refund],
      coachBookings: [...keptCoachBookings, ...newCoachBookingsFromSplit]
    }))

    console.log('[Refund] Created refund', refund.id, 'amount:', refundAmount)
    return {
      success: true,
      message: `已退还 ¥${refundAmount.toFixed(2)} 到余额`,
      refund
    }
  },

  getPaymentById: (id) => {
    return get().paymentRecords.find((p) => p.id === id)
  },

  getRefundsByBookingId: (bookingId) => {
    return get().refundRecords.filter(
      (r) => r.originalBookingId === bookingId || r.refundedBookingIds.includes(bookingId)
    )
  },

  getCoachOccupancy: (coachId, date) => {
    return get().coachBookings.filter(
      (cb) => cb.coachId === coachId && cb.date === date
    )
  },

  isCoachSlotAvailable: (coachId, date, startTime, endTime) => {
    const occupancy = get().getCoachOccupancy(coachId, date)
    const toMinutes = (t: string) => {
      const [h, m] = t.split(':').map(Number)
      return h * 60 + m
    }
    const start = toMinutes(startTime)
    const end = toMinutes(endTime)

    for (const cb of occupancy) {
      const cbStart = toMinutes(cb.startTime)
      const cbEnd = toMinutes(cb.endTime)
      if (start < cbEnd && end > cbStart) {
        return false
      }
    }
    return true
  },

  addPriceTier: (tier) => {
    const newTier: PriceTier = {
      ...tier,
      id: `tier-${Date.now()}`
    }
    set((state) => ({
      priceTiers: [...state.priceTiers, newTier].sort((a, b) => a.minHours - b.minHours)
    }))
    console.log('[Pricing] Added tier:', newTier.name)
  },

  updatePriceTier: (id, updates) => {
    set((state) => ({
      priceTiers: state.priceTiers
        .map((t) => (t.id === id ? { ...t, ...updates } : t))
        .sort((a, b) => a.minHours - b.minHours)
    }))
    console.log('[Pricing] Updated tier:', id)
  },

  removePriceTier: (id) => {
    set((state) => ({
      priceTiers: state.priceTiers.filter((t) => t.id !== id)
    }))
    console.log('[Pricing] Removed tier:', id)
  },

  resetPriceTiers: () => {
    set({ priceTiers: [...mockPriceTiers] })
    console.log('[Pricing] Reset tiers to default')
  }
}))
