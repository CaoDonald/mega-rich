<template>
  <div class="record-detail">
    <div class="detail-amount">
      <span class="detail-amount-label">金额</span>
      <strong class="detail-amount-value">{{ formatAmount(item.amount) }}<small>元</small></strong>
      <span class="detail-amount-type">{{ formatType(item.type) }}</span>
    </div>

    <div class="detail-group">
      <div class="detail-row">
        <span class="detail-label">日期</span>
        <span class="detail-value">{{ formatDate(item.record_date) }}</span>
      </div>
      <div v-if="item.description" class="detail-row">
        <span class="detail-label">描述</span>
        <span class="detail-value">{{ item.description }}</span>
      </div>
    </div>

    <div v-if="hasGrowth" class="detail-group">
      <div v-if="item.growth !== undefined" class="detail-row">
        <span class="detail-label">增长</span>
        <span class="detail-value">{{ signed(item.growth) }} 元</span>
      </div>
      <div v-if="item.mom !== undefined" class="detail-row">
        <span class="detail-label">环比</span>
        <span class="detail-value">{{ signed(item.mom) }}%</span>
      </div>
      <div v-if="item.yoy !== undefined" class="detail-row">
        <span class="detail-label">同比</span>
        <span class="detail-value">{{ signed(item.yoy) }}%</span>
      </div>
    </div>

    <div class="form-actions">
      <n-button type="primary" @click="$emit('close')">关闭</n-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps(['item'])
defineEmits(['close'])

const hasGrowth = computed(() =>
  props.item.growth !== undefined || props.item.mom !== undefined || props.item.yoy !== undefined
)

const formatAmount = (value) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(Number(value) || 0)
const formatType = (value) => (value === 'salary' ? '月薪' : '年终奖')
const formatDate = (value) => new Date(value).toLocaleDateString()
const signed = (value) => {
  const n = Number(value) || 0
  return `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}`
}
</script>

<style scoped>
.record-detail {
  max-width: 420px;
  padding-top: 4px;
}

.detail-amount {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: 16px;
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

.detail-amount-value small {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-muted);
  margin-left: 3px;
}

.detail-amount-type {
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
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
}
</style>
