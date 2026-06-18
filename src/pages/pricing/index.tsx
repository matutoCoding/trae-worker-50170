import React, { useState, useMemo } from 'react'
import { View, Text, Button, ScrollView, Input } from '@tarojs/components'
import classnames from 'classnames'
import Taro from '@tarojs/taro'
import { useBookingStore } from '@/store/booking'
import { calculatePriceByHours } from '@/utils/pricing'
import PricingTierCard from '@/components/PricingTierCard'
import type { PriceTier } from '@/types'
import styles from './index.module.scss'

type EditMode = 'add' | 'edit'

const PricingPage: React.FC = () => {
  const { priceTiers, addPriceTier, updatePriceTier, removePriceTier, resetPriceTiers } = useBookingStore()

  const [editModalVisible, setEditModalVisible] = useState(false)
  const [editMode, setEditMode] = useState<EditMode>('add')
  const [editingTier, setEditingTier] = useState<PriceTier | null>(null)

  const [formName, setFormName] = useState('')
  const [formMinHours, setFormMinHours] = useState('0')
  const [formMaxHours, setFormMaxHours] = useState('')
  const [formUnitPrice, setFormUnitPrice] = useState('100')
  const [formDescription, setFormDescription] = useState('')

  const example4Hours = useMemo(() => calculatePriceByHours(4, priceTiers), [priceTiers])
  const example2Hours = useMemo(() => calculatePriceByHours(2, priceTiers), [priceTiers])

  const openAddModal = () => {
    setEditMode('add')
    setEditingTier(null)
    setFormName(`第${priceTiers.length + 1}档`)
    setFormMinHours(priceTiers.length > 0 ? String(priceTiers[priceTiers.length - 1].maxHours || priceTiers.length) : '0')
    setFormMaxHours('')
    setFormUnitPrice(priceTiers.length > 0 ? String(Math.max(20, (priceTiers[priceTiers.length - 1].unitPrice || 100) - 20)) : '100')
    setFormDescription('')
    setEditModalVisible(true)
  }

  const openEditModal = (tier: PriceTier) => {
    setEditMode('edit')
    setEditingTier(tier)
    setFormName(tier.name)
    setFormMinHours(String(tier.minHours))
    setFormMaxHours(tier.maxHours ? String(tier.maxHours) : '')
    setFormUnitPrice(String(tier.unitPrice))
    setFormDescription(tier.description)
    setEditModalVisible(true)
  }

  const handleSave = () => {
    if (!formName.trim()) {
      Taro.showToast({ title: '请输入档位名称', icon: 'none' })
      return
    }
    const minHours = parseFloat(formMinHours)
    if (isNaN(minHours) || minHours < 0) {
      Taro.showToast({ title: '起始小时数无效', icon: 'none' })
      return
    }
    const unitPrice = parseFloat(formUnitPrice)
    if (isNaN(unitPrice) || unitPrice <= 0) {
      Taro.showToast({ title: '单价无效', icon: 'none' })
      return
    }

    const maxHours = formMaxHours.trim() === '' ? null : parseFloat(formMaxHours)

    if (editMode === 'add') {
      addPriceTier({
        name: formName,
        minHours,
        maxHours,
        unitPrice,
        description: formDescription
      })
      Taro.showToast({ title: '添加成功', icon: 'success' })
    } else if (editingTier) {
      updatePriceTier(editingTier.id, {
        name: formName,
        minHours,
        maxHours,
        unitPrice,
        description: formDescription
      })
      Taro.showToast({ title: '修改成功', icon: 'success' })
    }

    setEditModalVisible(false)
    console.log('[Pricing] Tier saved:', editMode, formName)
  }

  const handleRemove = (tier: PriceTier) => {
    Taro.showModal({
      title: '删除档位',
      content: `确定删除"${tier.name}"档位吗？删除后价格计算将按剩余档位重新计算。`,
      success: (res) => {
        if (res.confirm) {
          removePriceTier(tier.id)
          Taro.showToast({ title: '已删除', icon: 'success' })
          console.log('[Pricing] Tier removed:', tier.id)
        }
      }
    })
  }

  const handleReset = () => {
    Taro.showModal({
      title: '重置档位',
      content: '确定要重置为默认的阶梯档位吗？所有自定义修改将丢失。',
      success: (res) => {
        if (res.confirm) {
          resetPriceTiers()
          Taro.showToast({ title: '已重置', icon: 'success' })
        }
      }
    })
  }

  return (
    <ScrollView className={styles.container} scrollY enhanced showScrollbar={false}>
      <View className={styles.header}>
        <Text className={styles.title}>价格说明</Text>
        <Text className={styles.subtitle}>打得越久，单价越低</Text>
      </View>

      <View className={styles.bannerCard}>
        <Text className={styles.bannerTitle}>🎯 阶梯计价优惠</Text>
        <Text className={styles.bannerDesc}>
          连续预订时段越多，单价越低！相邻时段自动合并计费，系统自动按档位逐档累加计算。
        </Text>
      </View>

      <View className={styles.sectionHeader}>
        <Text className={styles.sectionTitle}>阶梯档位明细</Text>
        <View className={styles.headerActions}>
          <Text className={styles.actionLink} onClick={openAddModal}>
            + 新增
          </Text>
          <Text className={styles.actionLink} onClick={handleReset}>
            重置
          </Text>
        </View>
      </View>

      <View className={styles.tierList}>
        {priceTiers.map((tier, index) => (
          <View key={tier.id} className={styles.tierItem}>
            <PricingTierCard tier={tier} index={index} />
            <View className={styles.tierActions}>
              <Button
                className={classnames(styles.tierActionBtn, styles.tierActionEdit)}
                onClick={() => openEditModal(tier)}
              >
                编辑
              </Button>
              {priceTiers.length > 1 && (
                <Button
                  className={classnames(styles.tierActionBtn, styles.tierActionDelete)}
                  onClick={() => handleRemove(tier)}
                >
                  删除
                </Button>
              )}
            </View>
          </View>
        ))}
      </View>

      <Text className={styles.sectionTitle}>计费示例</Text>

      <View className={styles.exampleCard}>
        <Text className={styles.exampleTitle}>示例1：连续预订2小时</Text>
        {example2Hours.detail.map((item) => (
          <View key={item.tierId} className={styles.exampleRow}>
            <Text className={styles.exampleLabel}>
              {item.tierName} × {item.hours}小时
            </Text>
            <Text className={styles.exampleValue}>
              ¥{item.unitPrice} × {item.hours} = ¥{item.subtotal.toFixed(2)}
            </Text>
          </View>
        ))}
        <View className={styles.exampleTotal}>
          <Text className={styles.exampleTotalLabel}>合计</Text>
          <Text className={styles.exampleTotalValue}>¥{example2Hours.total.toFixed(2)}</Text>
        </View>
      </View>

      <View className={styles.exampleCard}>
        <Text className={styles.exampleTitle}>示例2：连续预订4小时</Text>
        {example4Hours.detail.map((item) => (
          <View key={item.tierId} className={styles.exampleRow}>
            <Text className={styles.exampleLabel}>
              {item.tierName} × {item.hours}小时
            </Text>
            <Text className={styles.exampleValue}>
              ¥{item.unitPrice} × {item.hours} = ¥{item.subtotal.toFixed(2)}
            </Text>
          </View>
        ))}
        <View className={styles.exampleTotal}>
          <Text className={styles.exampleTotalLabel}>合计</Text>
          <Text className={styles.exampleTotalValue}>¥{example4Hours.total.toFixed(2)}</Text>
        </View>
      </View>

      <View className={styles.noticeCard}>
        <Text className={styles.noticeTitle}>💡 温馨提示</Text>
        <Text className={styles.noticeText}>
          1. 时段自动合并：同一会员预订的相邻时段会自动合并为一段占用，按总时长计算阶梯价格{'\n'}
          2. 中途退订拆分：如需取消部分时段，剩余时段将重新按新的总时长阶梯计费{'\n'}
          3. 临界提示：选时段时会提示距离下一档优惠还差多久，助您享受最大优惠{'\n'}
          4. 档位修改：修改档位后，新的预约将按新档位计算，历史订单不受影响{'\n'}
          5. 陪练加钟：教练陪练费用独立计算，不参与场地阶梯计价
        </Text>
      </View>

      {editModalVisible && (
        <View className={styles.modalOverlay} onClick={() => setEditModalVisible(false)}>
          <View className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <View className={styles.modalHeader}>
              <Text className={styles.modalTitle}>
                {editMode === 'add' ? '新增档位' : '编辑档位'}
              </Text>
              <Text className={styles.modalClose} onClick={() => setEditModalVisible(false)}>
                ✕
              </Text>
            </View>

            <ScrollView className={styles.modalBody} scrollY enhanced>
              <View className={styles.formItem}>
                <Text className={styles.formLabel}>档位名称</Text>
                <Input
                  className={styles.formInput}
                  value={formName}
                  placeholder="如：第3小时"
                  onInput={(e) => setFormName(e.detail.value)}
                />
              </View>

              <View className={styles.formRow}>
                <View className={styles.formItem}>
                  <Text className={styles.formLabel}>起始小时数</Text>
                  <Input
                    className={styles.formInput}
                    type="digit"
                    value={formMinHours}
                    placeholder="0"
                    onInput={(e) => setFormMinHours(e.detail.value)}
                  />
                </View>
                <View className={styles.formItem}>
                  <Text className={styles.formLabel}>结束小时数</Text>
                  <Input
                    className={styles.formInput}
                    type="digit"
                    value={formMaxHours}
                    placeholder="不限"
                    onInput={(e) => setFormMaxHours(e.detail.value)}
                  />
                </View>
              </View>

              <View className={styles.formItem}>
                <Text className={styles.formLabel}>单价（元/小时）</Text>
                <Input
                  className={styles.formInput}
                  type="digit"
                  value={formUnitPrice}
                  placeholder="100"
                  onInput={(e) => setFormUnitPrice(e.detail.value)}
                />
              </View>

              <View className={styles.formItem}>
                <Text className={styles.formLabel}>说明</Text>
                <Input
                  className={styles.formInput}
                  value={formDescription}
                  placeholder="如：立省¥20"
                  onInput={(e) => setFormDescription(e.detail.value)}
                />
              </View>

              <View className={styles.formTip}>
                <Text className={styles.formTipText}>
                  💡 结束小时数留空表示此档位以上均按此单价计算（最后一档）
                </Text>
              </View>
            </ScrollView>

            <View className={styles.modalActions}>
              <Button
                className={classnames(styles.modalBtn, styles.modalBtnGhost)}
                onClick={() => setEditModalVisible(false)}
              >
                取消
              </Button>
              <Button
                className={classnames(styles.modalBtn, styles.modalBtnPrimary)}
                onClick={handleSave}
              >
                保存
              </Button>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  )
}

export default PricingPage
