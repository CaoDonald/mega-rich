<template>
  <div class="card-list-view">
    <!-- 桌面端：使用 NDataTable -->
    <div v-if="!isMobile" class="desktop-table">
      <n-data-table
        :columns="columns"
        :data="pagedData"
        :loading="loading"
        :row-key="rowKey"
        :pagination="false"
        v-bind="$attrs"
      />
      <div v-if="totalPages > 1" class="table-pagination">
        <span class="page-info">共 {{ data.length }} 条</span>
        <div class="page-buttons">
          <button type="button" class="page-btn" aria-label="上一页" :disabled="currentPage === 1" @click="currentPage--">‹</button>
          <template v-for="page in visiblePages" :key="page.label">
            <button
                v-if="page.num"
                type="button"
                :class="['page-btn', { active: page.num === currentPage }]"
                @click="currentPage = page.num"
            >{{ page.label }}</button>
            <span v-else class="page-ellipsis">…</span>
          </template>
          <button type="button" class="page-btn" aria-label="下一页" :disabled="currentPage === totalPages" @click="currentPage++">›</button>
        </div>
      </div>
    </div>

    <!-- 手机端：卡片布局 -->
    <div v-else class="mobile-cards">
      <n-spin :show="loading">
        <div
          v-for="(row, index) in displayData"
          :key="getRowKey(row, index)"
          class="data-card"
          role="button"
          tabindex="0"
          @click="$emit('cardClick', row)"
          @keydown.enter="$emit('cardClick', row)"
          @keydown.space.prevent="$emit('cardClick', row)"
        >
          <div class="card-body">
            <div
              v-for="col in mobileColumns"
              :key="col.key"
              class="card-field"
            >
              <span class="card-field-label">{{ col.title }}</span>
              <span class="card-field-value">
                <slot
                  :name="`cell-${col.key}`"
                  :row="row"
                  :column="col"
                >
                  {{ getCellText(row, col) }}
                </slot>
              </span>
            </div>
          </div>

          <!-- 操作按钮区域 -->
          <div v-if="hasActions" class="card-actions">
            <slot name="actions" :row="row" />
          </div>
        </div>

        <!-- 空状态 -->
        <n-empty
          v-if="!loading && (!data || data.length === 0)"
          description="暂无数据"
          class="empty-state"
        />
      </n-spin>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { NDataTable, NSpin, NEmpty } from 'naive-ui'
import { isMobile } from '../utils/device.js'

const props = defineProps({
  columns: {
    type: Array,
    required: true
  },
  data: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  rowKey: {
    type: [String, Function],
    default: (row) => row.id
  },
  pagination: {
    type: [Object, Boolean],
    default: false
  },
  // 移动端卡片中显示哪些列（排除 actions 列）
  visibleColumns: {
    type: Array,
    default: null
  },
  // 自定义单元格文本提取函数 (row, column) => string
  getCellText: {
    type: Function,
    default: (row, col) => {
      const val = row[col.key]
      if (val === undefined || val === null) return ''
      return String(val)
    }
  }
})

defineEmits(['cardClick'])

// 自定义简洁分页（替换 Naive UI 默认圆形按钮）
const currentPage = ref(1)
const pageSize = computed(() => (typeof props.pagination === 'object' && props.pagination.pageSize) || 10)
const totalPages = computed(() => Math.max(1, Math.ceil((props.data?.length || 0) / pageSize.value)))
const pagedData = computed(() => {
  const rows = props.data || []
  const start = (currentPage.value - 1) * pageSize.value
  return rows.slice(start, start + pageSize.value)
})
const visiblePages = computed(() => {
  const total = totalPages.value
  if (total <= 10) {
    return Array.from({ length: total }, (_, i) => ({ num: i + 1, label: String(i + 1) }))
  }
  const pages = []
  for (let i = 1; i <= 8; i++) pages.push({ num: i, label: String(i) })
  pages.push({ num: null, label: 'ellipsis' })
  pages.push({ num: total, label: String(total) })
  return pages
})
watch(() => props.data, () => { currentPage.value = 1 })

// 手机端排除 actions 列
const mobileColumns = computed(() => {
  if (props.visibleColumns) return props.visibleColumns
  return props.columns.filter(col => col.key !== 'actions')
})

// 是否有 actions 列
const hasActions = computed(() => {
  return props.columns.some(col => col.key === 'actions')
})

// 手机端显示的数据（取前 50 条避免性能问题，配合分页使用）
const displayData = computed(() => {
  if (!props.data) return []
  return props.data.slice(0, 50)
})

// 获取 row key
const getRowKey = (row, index) => {
  if (typeof props.rowKey === 'function') {
    return props.rowKey(row)
  }
  return row[props.rowKey] || index
}
</script>

<style scoped>
.card-list-view {
  width: 100%;
}

.desktop-table {
  width: 100%;
}

.table-pagination { display: flex; align-items: center; justify-content: flex-end; gap: 14px; padding: 12px 22px; border-top: 1px solid var(--color-border); }
.page-info { font-size: 12px; color: var(--color-text-muted); font-variant-numeric: tabular-nums; }
.page-buttons { display: flex; align-items: center; gap: 3px; }
.page-btn { min-width: 27px; height: 27px; padding: 0 6px; border: 1px solid transparent; background: none; border-radius: 6px; font-size: 12px; color: var(--color-text-secondary); cursor: pointer; font-variant-numeric: tabular-nums; transition: background 0.12s ease, color 0.12s ease; }
.page-btn:hover:not(:disabled) { background: var(--color-bg-soft); color: var(--color-text); }
.page-btn.active { background: var(--color-brand-soft); color: var(--color-brand); font-weight: 600; }
.page-btn:disabled { color: var(--color-text-muted); opacity: 0.4; cursor: default; }
.page-ellipsis { padding: 0 2px; color: var(--color-text-muted); font-size: 12px; }

.mobile-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0;
}

.data-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  overflow: hidden;
  transition: transform 0.15s ease;
}

.data-card:active {
  transform: scale(0.985);
}

.card-body {
  padding: 12px 16px;
}

.card-field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  border-bottom: 1px solid var(--color-border);
}

.card-field:last-child {
  border-bottom: none;
}

.card-field-label {
  font-size: 12px;
  color: var(--color-text-muted);
  flex-shrink: 0;
  margin-right: 12px;
  min-width: 64px;
}

.card-field-value {
  font-size: 13px;
  color: var(--color-text);
  text-align: right;
  word-break: break-all;
  font-variant-numeric: tabular-nums;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  padding: 8px 12px;
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg-soft);
}

/* 卡片中的图标按钮：圆角方形，与桌面端一致 */
.card-actions :deep(.icon-btn) {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-small);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  -webkit-tap-highlight-color: transparent;
}

.card-actions :deep(.icon-btn:focus-visible) {
  outline: 2px solid var(--color-brand);
  outline-offset: 1px;
}

.card-actions :deep(.icon-btn-primary) {
  color: var(--color-down);
}

.card-actions :deep(.icon-btn-info) {
  color: #5C87C7;
}

.card-actions :deep(.icon-btn-error) {
  color: var(--color-error);
}

.card-actions :deep(.icon-btn-info:active) {
  background-color: rgba(92, 135, 199, 0.12);
}

.card-actions :deep(.icon-btn-error:active) {
  color: var(--color-error);
  background-color: color-mix(in srgb, var(--color-error) 10%, transparent);
}

.empty-state {
  padding: 40px 0;
}
</style>