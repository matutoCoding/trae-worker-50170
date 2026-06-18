import { create } from 'zustand'
import type { TimeSlot, Booking, Court, Member, Coach, PriceTier } from '@/types'
import { calculatePriceByHours, getNextTierHint } from '@/utils/pricing'
import { mergeAdjacentSlots, getGroupTimeRange, generateTimeSlots } from '@/utils/time'
import { mockCourts, mockBookings, mockMember, mockCoaches, mockPriceTiers } from '@/data/courts'

interface BookingState {
  currentMember: Member
  courts: Court[]
  coaches: Coach[]
  bookings: Booking[]
  priceTiers: PriceTier[]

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
  cancelBooking: (bookingId: string, slotIds?: string[]) => boolean

  getSelectedTotalHours: () => number
  getSelectedPriceInfo: () => { total: number; detail: any[]; hint: any }
  getCoachPrice: () => number
  getTotalPrice: () => number

  loadCourtSlots: (courtId: string, date: string) => void
  getBookingById: (id: string) => Booking | undefined

  addPriceTier: (tier: Omit<PriceTier, 'id'>) => void
  updatePriceTier: (id: string, updates: Partial<PriceTier>) => void
  removePriceTier: (id: string) => void
  resetPriceTiers: () => void

  isSelectedSlotsContinuous: () => boolean
}

export const useBookingStore = create<BookingState>((set, get) => ({
  currentMember: mockMember,
  courts: mockCourts,
  coaches: mockCoaches,
  bookings: mockBookings,
  priceTiers: [...mockPriceTiers],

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
    const coachFeePerBooking = coach ? coach.pricePerHour * coachHours : 0

    const createdBookings: Booking[] = []

    groups.forEach((group, groupIdx) => {
      const timeRange = getGroupTimeRange(group)
      const { total: courtTotal, detail } = calculatePriceByHours(timeRange.duration, priceTiers)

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
        totalPrice: courtTotal,
        priceDetail: detail,
        coachId: coach?.id,
        coachName: coach?.name,
        coachHours: coach ? coachHours : undefined,
        createdAt: new Date().toISOString()
      }

      if (coach && coachHours > 0) {
        booking.totalPrice = Math.round((courtTotal + coachFeePerBooking) * 100) / 100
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

  cancelBooking: (bookingId, slotIds) => {
    const { bookings, priceTiers } = get()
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
    const groups = mergeAdjacentSlots(keepSlots)

    const updatedBookings = bookings.filter((b) => b.id !== bookingId)

    const cancelledBooking: Booking = {
      ...booking,
      id: `${bookingId}-CAN`,
      status: 'cancelled',
      slots: slotIds,
      duration: slotIds.length
    }
    updatedBookings.push(cancelledBooking)

    groups.forEach((group, idx) => {
      const timeRange = getGroupTimeRange(group)
      const { total: courtTotal, detail } = calculatePriceByHours(timeRange.duration, priceTiers)

      let totalPrice = courtTotal
      if (booking.coachId && booking.coachHours) {
        const coach = get().coaches.find((c) => c.id === booking.coachId)
        if (coach) {
          totalPrice = courtTotal + coach.pricePerHour * (booking.coachHours || 0)
        }
      }

      const newBooking: Booking = {
        ...booking,
        id: `${bookingId}-S${idx}`,
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
        duration: timeRange.duration,
        slots: group.map((s) => s.id),
        isMerged: group.length > 1,
        totalPrice: Math.round(totalPrice * 100) / 100,
        priceDetail: detail,
        status: 'active'
      }
      updatedBookings.push(newBooking)
    })

    set({ bookings: updatedBookings })
    console.log('[Booking] Split booking:', bookingId, 'into', groups.length, 'active segments + 1 cancelled')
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
