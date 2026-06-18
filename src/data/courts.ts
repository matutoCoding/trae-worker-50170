import type { Court, Booking, Member, Coach, PriceTier } from '@/types'

export const mockMember: Member = {
  id: 'M001',
  name: '张网球',
  phone: '138****8888',
  level: 'gold',
  levelName: '黄金会员',
  balance: 2580.0,
  totalHours: 128
}

export const mockCourts: Court[] = [
  {
    id: 'C001',
    name: '1号场地',
    type: 'hard',
    typeName: '硬地场',
    priceBase: 120,
    capacity: 4,
    description: '标准硬地网球场，专业照明，夜间可用',
    status: 'available',
    image: 'https://picsum.photos/id/1080/750/500'
  },
  {
    id: 'C002',
    name: '2号场地',
    type: 'hard',
    typeName: '硬地场',
    priceBase: 120,
    capacity: 4,
    description: '标准硬地网球场，专业照明，夜间可用',
    status: 'available',
    image: 'https://picsum.photos/id/1039/750/500'
  },
  {
    id: 'C003',
    name: '3号场地',
    type: 'clay',
    typeName: '红土场',
    priceBase: 180,
    capacity: 4,
    description: '进口红土，脚感舒适，适合专业训练',
    status: 'available',
    image: 'https://picsum.photos/id/1036/750/500'
  },
  {
    id: 'C004',
    name: '4号场地',
    type: 'indoor',
    typeName: '室内场',
    priceBase: 200,
    capacity: 4,
    description: '恒温室内场地，风雨无阻，全年可用',
    status: 'available',
    image: 'https://picsum.photos/id/1018/750/500'
  },
  {
    id: 'C005',
    name: '5号场地',
    type: 'grass',
    typeName: '草地场',
    priceBase: 220,
    capacity: 4,
    description: '天然草皮，温网级别，高端体验',
    status: 'maintenance',
    image: 'https://picsum.photos/id/1015/750/500'
  },
  {
    id: 'C006',
    name: '6号场地',
    type: 'indoor',
    typeName: '室内场',
    priceBase: 200,
    capacity: 2,
    description: '小型室内训练场，适合1v1私教课',
    status: 'available',
    image: 'https://picsum.photos/id/1044/750/500'
  }
]

const today = new Date().toISOString().split('T')[0]

export const mockBookings: Booking[] = [
  {
    id: 'B1001',
    memberId: 'M001',
    memberName: '张网球',
    courtId: 'C001',
    courtName: '1号场地',
    date: today,
    startTime: '08:00',
    endTime: '10:00',
    duration: 2,
    slots: [`C001-${today}-8`, `C001-${today}-9`],
    isMerged: true,
    status: 'active',
    totalPrice: 220,
    priceDetail: [
      { tierId: 'tier1', tierName: '第1小时', hours: 1, unitPrice: 120, subtotal: 120 },
      { tierId: 'tier2', tierName: '第2小时', hours: 1, unitPrice: 100, subtotal: 100 }
    ],
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'B1002',
    memberId: 'M002',
    memberName: '李发球',
    courtId: 'C001',
    courtName: '1号场地',
    date: today,
    startTime: '14:00',
    endTime: '18:00',
    duration: 4,
    slots: [`C001-${today}-14`, `C001-${today}-15`, `C001-${today}-16`, `C001-${today}-17`],
    isMerged: true,
    status: 'active',
    totalPrice: 380,
    priceDetail: [
      { tierId: 'tier1', tierName: '第1小时', hours: 1, unitPrice: 120, subtotal: 120 },
      { tierId: 'tier2', tierName: '第2小时', hours: 1, unitPrice: 100, subtotal: 100 },
      { tierId: 'tier3', tierName: '第3-4小时', hours: 2, unitPrice: 80, subtotal: 160 }
    ],
    coachId: 'CO001',
    coachName: '王教练',
    coachHours: 4,
    createdAt: new Date(Date.now() - 172800000).toISOString()
  },
  {
    id: 'B1003',
    memberId: 'M001',
    memberName: '张网球',
    courtId: 'C003',
    courtName: '3号场地',
    date: today,
    startTime: '16:00',
    endTime: '17:00',
    duration: 1,
    slots: [`C003-${today}-16`],
    isMerged: false,
    status: 'completed',
    totalPrice: 120,
    priceDetail: [
      { tierId: 'tier1', tierName: '第1小时', hours: 1, unitPrice: 120, subtotal: 120 }
    ],
    createdAt: new Date(Date.now() - 259200000).toISOString()
  },
  {
    id: 'B1004',
    memberId: 'M001',
    memberName: '张网球',
    courtId: 'C004',
    courtName: '4号场地',
    date: today,
    startTime: '19:00',
    endTime: '21:00',
    duration: 2,
    slots: [`C004-${today}-19`, `C004-${today}-20`],
    isMerged: true,
    status: 'cancelled',
    totalPrice: 220,
    priceDetail: [
      { tierId: 'tier1', tierName: '第1小时', hours: 1, unitPrice: 120, subtotal: 120 },
      { tierId: 'tier2', tierName: '第2小时', hours: 1, unitPrice: 100, subtotal: 100 }
    ],
    createdAt: new Date(Date.now() - 345600000).toISOString()
  }
]

export const mockCoaches: Coach[] = [
  {
    id: 'CO001',
    name: '王教练',
    avatar: 'https://picsum.photos/id/1005/200/200',
    level: '国家级教练',
    specialty: '正手技术、发球训练',
    rating: 4.9,
    pricePerHour: 300,
    status: 'available'
  },
  {
    id: 'CO002',
    name: '陈教练',
    avatar: 'https://picsum.photos/id/1012/200/200',
    level: 'ITF认证教练',
    specialty: '反手技术、战术策略',
    rating: 4.8,
    pricePerHour: 280,
    status: 'available'
  },
  {
    id: 'CO003',
    name: '赵教练',
    avatar: 'https://picsum.photos/id/1025/200/200',
    level: '职业教练',
    specialty: '青少年训练、体能',
    rating: 4.7,
    pricePerHour: 250,
    status: 'busy'
  },
  {
    id: 'CO004',
    name: '刘教练',
    avatar: 'https://picsum.photos/id/1027/200/200',
    level: '高级教练',
    specialty: '双打配合、网前技术',
    rating: 4.6,
    pricePerHour: 220,
    status: 'available'
  },
  {
    id: 'CO005',
    name: '孙教练',
    avatar: 'https://picsum.photos/id/1074/200/200',
    level: '初级教练',
    specialty: '入门教学、基本功',
    rating: 4.5,
    pricePerHour: 180,
    status: 'off'
  }
]

export const mockPriceTiers: PriceTier[] = [
  {
    id: 'tier1',
    name: '第1小时',
    minHours: 0,
    maxHours: 1,
    unitPrice: 120,
    description: '起步价'
  },
  {
    id: 'tier2',
    name: '第2小时',
    minHours: 1,
    maxHours: 2,
    unitPrice: 100,
    description: '立省¥20'
  },
  {
    id: 'tier3',
    name: '第3-4小时',
    minHours: 2,
    maxHours: 4,
    unitPrice: 80,
    description: '立省¥40/小时'
  },
  {
    id: 'tier4',
    name: '第5小时起',
    minHours: 4,
    maxHours: null,
    unitPrice: 60,
    description: '畅享价·立省¥60/小时'
  }
]
