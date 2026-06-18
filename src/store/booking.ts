import { create } from 'zustand'
import type { TimeSlot, Booking, Court, Member } from '@/types'
import { calculatePriceByHours, getNextTierHint } from '@/utils/pricing'
import { mergeAdjacentSlots, getGroupTimeRange, generateTimeSlots } from '@/utils/time'
import { mockCourts, mockBookings } from '@/data/courts'
import { mockMember } from '@/data/courts'

interface BookingState {
  currentMember: Member
  courts: Court[]
  bookings: Booking[]
  selectedDate: string
  selectedCourtId: string | null
  selectedSlots: TimeSlot[]
  courtSlots: Record<string, TimeSlot[]>

  setSelectedDate: (date: string) => void
  setSelectedCourt: (courtId: string) => void
  toggleSlot: (slot: TimeSlot) => void
  clearSelectedSlots: () => void
  createBooking: () => Booking | null
  cancelBooking: (bookingId: string, slotIds?: string[]) => boolean
  getSelectedTotalHours: () => number
  getSelectedPriceInfo: () => { total: number; detail: any[]; hint: any }
  loadCourtSlots: (courtId: string, date: string) => void
}

export const useBookingStore = create<BookingState>((set, get) => ({
  currentMember: mockMember,
  courts: mockCourts,
  bookings: mockBookings,
  selectedDate: new Date().toISOString().split('T')[0],
  selectedCourtId: null,
  selectedSlots: [],
  courtSlots: {},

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

  getSelectedTotalHours: () => {
    const { selectedSlots } = get()
    return selectedSlots.reduce((sum, s) => sum + s.duration, 0)
  },

  getSelectedPriceInfo: () => {
    const hours = get().getSelectedTotalHours()
    const { total, detail } = calculatePriceByHours(hours)
    const hint = getNextTierHint(hours)
    return { total, detail, hint }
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

  createBooking: () => {
    const { selectedSlots, selectedCourtId, selectedDate, courts, currentMember, getSelectedPriceInfo } = get()
    if (selectedSlots.length === 0 || !selectedCourtId) return null

    const court = courts.find((c) => c.id === selectedCourtId)
    if (!court) return null

    const groups = mergeAdjacentSlots(selectedSlots)
    const { total, detail } = getSelectedPriceInfo()

    const mainGroup = groups[0]
    const timeRange = getGroupTimeRange(mainGroup)

    const booking: Booking = {
      id: `B${Date.now()}`,
      memberId: currentMember.id,
      memberName: currentMember.name,
      courtId: selectedCourtId,
      courtName: court.name,
      date: selectedDate,
      startTime: timeRange.startTime,
      endTime: timeRange.endTime,
      duration: timeRange.duration,
      slots: selectedSlots.map((s) => s.id),
      isMerged: groups.length === 1 && selectedSlots.length > 1,
      status: 'active',
      totalPrice: total,
      priceDetail: detail,
      createdAt: new Date().toISOString()
    }

    set((state) => ({
      bookings: [...state.bookings, booking],
      selectedSlots: []
    }))

    console.log('[Booking] Created booking:', booking.id, 'slots:', selectedSlots.length)
    return booking
  },

  cancelBooking: (bookingId, slotIds) => {
    const { bookings } = get()
    const booking = bookings.find((b) => b.id === bookingId)
    if (!booking) return false

    if (!slotIds || slotIds.length === 0 || slotIds.length === booking.slots.length) {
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

    groups.forEach((group, idx) => {
      const timeRange = getGroupTimeRange(group)
      const { total, detail } = calculatePriceByHours(timeRange.duration)
      const newBooking: Booking = {
        ...booking,
        id: `${bookingId}-S${idx}`,
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
        duration: timeRange.duration,
        slots: group.map((s) => s.id),
        isMerged: group.length > 1,
        totalPrice: total,
        priceDetail: detail
      }
      updatedBookings.push(newBooking)
    })

    set({ bookings: updatedBookings })
    console.log('[Booking] Split booking:', bookingId, 'into', groups.length, 'segments')
    return true
  }
}))
