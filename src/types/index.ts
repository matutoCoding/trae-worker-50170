export interface Court {
  id: string
  name: string
  type: 'hard' | 'clay' | 'grass' | 'indoor'
  typeName: string
  priceBase: number
  capacity: number
  description: string
  status: 'available' | 'maintenance'
  image: string
}

export interface TimeSlot {
  id: string
  startTime: string
  endTime: string
  duration: number
  courtId: string
  status: 'available' | 'booked' | 'selected' | 'merged'
  bookingId?: string
  memberId?: string
}

export interface Booking {
  id: string
  memberId: string
  memberName: string
  courtId: string
  courtName: string
  date: string
  startTime: string
  endTime: string
  duration: number
  slots: string[]
  isMerged: boolean
  status: 'active' | 'completed' | 'cancelled'
  totalPrice: number
  priceDetail: PriceTierItem[]
  coachId?: string
  coachName?: string
  coachHours?: number
  createdAt: string
}

export interface PriceTier {
  id: string
  name: string
  minHours: number
  maxHours: number | null
  unitPrice: number
  description: string
}

export interface PriceTierItem {
  tierId: string
  tierName: string
  hours: number
  unitPrice: number
  subtotal: number
}

export interface Coach {
  id: string
  name: string
  avatar: string
  level: string
  specialty: string
  rating: number
  pricePerHour: number
  status: 'available' | 'busy' | 'off'
}

export interface Member {
  id: string
  name: string
  phone: string
  level: 'normal' | 'silver' | 'gold' | 'platinum'
  levelName: string
  balance: number
  totalHours: number
}

export interface PaymentRecord {
  id: string
  bookingIds: string[]
  memberId: string
  memberName: string
  originalAmount: number
  courtFeeTotal: number
  coachFeeTotal: number
  discountAmount: number
  balanceUsed: number
  payAmount: number
  payMethod: 'balance' | 'wechat' | 'alipay' | 'mixed'
  status: 'success' | 'failed' | 'pending' | 'refunded'
  createdAt: string
}

export interface RefundRecord {
  id: string
  relatedPaymentId: string
  originalBookingId: string
  refundedBookingIds: string[]
  memberId: string
  memberName: string
  originalPayAmount: number
  refundAmount: number
  refundMethod: 'balance'
  status: 'pending' | 'completed'
  reason: string
  createdAt: string
}

export interface CoachBooking {
  id: string
  coachId: string
  coachName: string
  date: string
  startTime: string
  endTime: string
  hours: number
  bookingId: string
  memberId: string
  memberName: string
  createdAt: string
}
