<template>
  <div class="item-detail">
    <div class="detail-amount">
      <span class="detail-amount-label">金额</span>
      <strong class="detail-amount-value" :class="Number(item.amount) >= 0 ? 'is-up' : 'is-down'">
        {{ item.amount }}<small>元</small>
      </strong>
      <span class="detail-amount-date">{{ formattedRecordDate }}</span>
    </div>

    <div class="detail-group">
      <div class="detail-row">
        <span class="detail-label">一级分类</span>
        <span class="detail-value">{{ categoryName }}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">二级分类</span>
        <span class="detail-value">{{ subcategoryName }}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">描述</span>
        <span class="detail-value">{{ item.description || '无' }}</span>
      </div>
    </div>

    <div class="detail-group">
      <div class="detail-row">
        <span class="detail-label">同比增长率</span>
        <span class="detail-value">{{ item.yoy_growth_rate || 0 }}%</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">环比增长率</span>
        <span class="detail-value">{{ item.mom_growth_rate || 0 }}%</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">金额变化</span>
        <span class="detail-value">{{ item.amount_change || 0 }} 元</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">百分比变化</span>
        <span class="detail-value">{{ item.percent_change || 0 }}%</span>
      </div>
    </div>

    <div class="detail-group">
      <div class="detail-row">
        <span class="detail-label">创建时间</span>
        <span class="detail-value">{{ formattedCreatedAt }}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">更新时间</span>
        <span class="detail-value">{{ formattedUpdatedAt }}</span>
      </div>
    </div>

    <div class="form-actions">
      <n-button type="primary" @click="handleClose">关闭</n-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  categories: {
    type: Array,
    required: true
  },
  subcategories: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['close'])

const subcategory = computed(() => {
  return props.subcategories.find(s => s.id === props.item.subcategory_id)
})

const category = computed(() => {
  if (!subcategory.value) return null
  return props.categories.find(c => c.id === subcategory.value.category_id)
})

const categoryName = computed(() => {
  return category.value?.name || ''
})

const subcategoryName = computed(() => {
  return subcategory.value?.name || ''
})

const formattedRecordDate = computed(() => {
  return new Date(props.item.record_date).toLocaleDateString()
})

const formattedCreatedAt = computed(() => {
  return new Date(props.item.created_at).toLocaleString()
})

const formattedUpdatedAt = computed(() => {
  return new Date(props.item.updated_at).toLocaleString()
})

const handleClose = () => {
  emit('close')
}
</script>

<style scoped>
.item-detail {
  max-width: 460px;
  padding-top: 4px;
}

.detail-amount {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 0 16px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--color-border);
}

.detail-amount-label {
  font-size: 12px;
  color: var(--color-text-muted);
}

.detail-amount-value {
  font-size: 28px;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.detail-amount-value.is-up {
  color: var(--color-up);
}

.detail-amount-value.is-down {
  color: var(--color-down);
}

.detail-amount-value small {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-muted);
  margin-left: 3px;
}

.detail-amount-date {
  font-size: 12px;
  color: var(--color-text-muted);
}

.detail-group {
  padding: 4px 0;
}

.detail-group + .detail-group {
  border-top: 1px solid var(--color-border);
  margin-top: 4px;
  padding-top: 8px;
}

.detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 7px 0;
  font-size: 13px;
}

.detail-label {
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.detail-value {
  color: var(--color-text);
  text-align: right;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
}
</style>
