import type { TimeSlot } from '@/types'
import dayjs from 'dayjs'

export const SLOT_DURATION = 1
export const BUSINESS_START = 6
export const BUSINESS_END = 22

export function generateTimeSlots(courtId: string, date: string): TimeSlot[] {
  const slots: TimeSlot[] = []
  for (let hour = BUSINESS_START; hour < BUSINESS_END; hour += SLOT_DURATION) {
    const startTime = `${hour.toString().padStart(2, '0')}:00`
    const endTime = `${(hour + SLOT_DURATION).toString().padStart(2, '0')}:00`
    slots.push({
      id: `${courtId}-${date}-${hour}`,
      startTime,
      endTime,
      duration: SLOT_DURATION,
      courtId,
      status: 'available'
    })
  }
  return slots
}

export function formatDate(date: Date): string {
  return dayjs(date).format('YYYY-MM-DD')
}

export function getDateList(days: number = 7): { date: string; label: string; weekday: string }[] {
  const list = []
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  for (let i = 0; i < days; i++) {
    const d = dayjs().add(i, 'day')
    list.push({
      date: d.format('YYYY-MM-DD'),
      label: i === 0 ? '今天' : i === 1 ? '明天' : d.format('MM/DD'),
      weekday: weekdays[d.day()]
    })
  }
  return list
}

export function isSlotsAdjacent(slot1: TimeSlot, slot2: TimeSlot): boolean {
  const start1 = parseInt(slot1.startTime.split(':')[0])
  const end1 = parseInt(slot1.endTime.split(':')[0])
  const start2 = parseInt(slot2.startTime.split(':')[0])
  const end2 = parseInt(slot2.endTime.split(':')[0])
  return end1 === start2 || end2 === start1
}

export function sortSlotsByTime(slots: TimeSlot[]): TimeSlot[] {
  return [...slots].sort((a, b) => {
    const startA = parseInt(a.startTime.split(':')[0])
    const startB = parseInt(b.startTime.split(':')[0])
    return startA - startB
  })
}

export function mergeAdjacentSlots(slots: TimeSlot[]): TimeSlot[][] {
  if (slots.length === 0) return []

  const sorted = sortSlotsByTime(slots)
  const groups: TimeSlot[][] = []
  let currentGroup: TimeSlot[] = [sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    const lastSlot = currentGroup[currentGroup.length - 1]
    if (isSlotsAdjacent(lastSlot, sorted[i])) {
      currentGroup.push(sorted[i])
    } else {
      groups.push(currentGroup)
      currentGroup = [sorted[i]]
    }
  }
  groups.push(currentGroup)

  return groups
}

export function getGroupTimeRange(group: TimeSlot[]): { startTime: string; endTime: string; duration: number } {
  if (group.length === 0) {
    return { startTime: '', endTime: '', duration: 0 }
  }
  const sorted = sortSlotsByTime(group)
  const startTime = sorted[0].startTime
  const endTime = sorted[sorted.length - 1].endTime
  const duration = group.reduce((sum, s) => sum + s.duration, 0)
  return { startTime, endTime, duration }
}

export function splitBookingBySlot(
  originalSlots: TimeSlot[],
  cancelSlotIds: string[]
): { keepSlots: TimeSlot[]; cancelledSlots: TimeSlot[] } {
  const keepSlots: TimeSlot[] = []
  const cancelledSlots: TimeSlot[] = []

  for (const slot of originalSlots) {
    if (cancelSlotIds.includes(slot.id)) {
      cancelledSlots.push(slot)
    } else {
      keepSlots.push(slot)
    }
  }

  return { keepSlots, cancelledSlots }
}

export function formatDuration(hours: number): string {
  if (hours < 1) {
    return `${hours * 60}分钟`
  }
  if (Number.isInteger(hours)) {
    return `${hours}小时`
  }
  const wholeHours = Math.floor(hours)
  const minutes = Math.round((hours - wholeHours) * 60)
  return minutes > 0 ? `${wholeHours}小时${minutes}分钟` : `${wholeHours}小时`
}
