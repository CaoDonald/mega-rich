<template>
  <div class="balance-container page-shell">
    <header class="page-header">
      <div class="page-heading">
        <h1>结余管理</h1>
        <p>收支明细、趋势与资产结构</p>
      </div>
      <div class="action-buttons">
        <n-button type="primary" size="small" @click="showAddItemModal = true">
          <template #icon><n-icon><AddOutline/></n-icon></template>
          新增资金条目
        </n-button>
        <n-button size="small" secondary @click="showBatchImportModal = true">
          <template #icon><n-icon><CloudUploadOutline/></n-icon></template>
          批量导入
        </n-button>
        <n-button size="small" secondary @click="showCategoryManagerModal = true">
          <template #icon><n-icon><ListOutline/></n-icon></template>
          管理分类
        </n-button>
        <n-button size="small" quaternary @click="refreshData">
          <template #icon><n-icon><RefreshOutline/></n-icon></template>
          刷新
        </n-button>
      </div>
    </header>

    <!-- 筛选 -->
    <div class="filter-section">
      <n-select
          clearable
          v-model:value="selectedCategory"
          placeholder="选择一级分类"
          :options="categoryOptions"
          class="filter-select"
          @update:value="handleCategoryChange"
      />
      <n-select
          clearable
          v-model:value="selectedSubcategory"
          placeholder="选择二级分类"
          :options="subcategoryOptions"
          class="filter-select"
          :disabled="!selectedCategory"
      />
      <n-date-picker
          clearable
          v-model:value="selectedDate"
          type="month"
          placeholder="选择月份"
          class="filter-select"
      />
    </div>

    <!-- 指标行 -->
    <section class="metrics" style="--metric-cols: 4">
      <div class="metric">
        <span class="metric-label">广义金额</span>
        <strong class="metric-value">{{ money(latestMonthStats.broadAmount) }}</strong>
        <span class="metric-sub">当月全部金额之和</span>
      </div>
      <div class="metric">
        <span class="metric-label">广义增长</span>
        <strong class="metric-value" :class="latestMonthStats.broadGrowth >= 0 ? 'is-up' : 'is-down'">
          {{ signed(latestMonthStats.broadGrowth) }}
        </strong>
        <span class="metric-sub">较上月金额变化</span>
      </div>
      <div class="metric">
        <span class="metric-label">广义环比</span>
        <strong class="metric-value" :class="latestMonthStats.broadGrowthRate >= 0 ? 'is-up' : 'is-down'">
          {{ pct(latestMonthStats.broadGrowthRate) }}
        </strong>
        <span class="metric-sub">较上月比例</span>
      </div>
      <div class="metric">
        <span class="metric-label">广义同比</span>
        <strong class="metric-value" :class="latestMonthStats.broadYoyGrowthRate >= 0 ? 'is-up' : 'is-down'">
          {{ pct(latestMonthStats.broadYoyGrowthRate) }}
        </strong>
        <span class="metric-sub">较去年同月比例</span>
      </div>
      <div class="metric">
        <span class="metric-label">可支配金额</span>
        <strong class="metric-value">{{ money(latestMonthStats.disposableAmount) }}</strong>
        <span class="metric-sub">广义金额扣除房贷</span>
      </div>
      <div class="metric">
        <span class="metric-label">可支配增长</span>
        <strong class="metric-value" :class="latestMonthStats.disposableGrowth >= 0 ? 'is-up' : 'is-down'">
          {{ signed(latestMonthStats.disposableGrowth) }}
        </strong>
        <span class="metric-sub">较上月金额变化</span>
      </div>
      <div class="metric">
        <span class="metric-label">可支配环比</span>
        <strong class="metric-value" :class="latestMonthStats.disposableGrowthRate >= 0 ? 'is-up' : 'is-down'">
          {{ pct(latestMonthStats.disposableGrowthRate) }}
        </strong>
        <span class="metric-sub">较上月比例</span>
      </div>
      <div class="metric">
        <span class="metric-label">可支配同比</span>
        <strong class="metric-value" :class="latestMonthStats.disposableYoyGrowthRate >= 0 ? 'is-up' : 'is-down'">
          {{ pct(latestMonthStats.disposableYoyGrowthRate) }}
        </strong>
        <span class="metric-sub">较去年同月比例</span>
      </div>
    </section>

    <!-- 异常提醒 -->
    <div v-if="anomalyAlerts.length" class="anomaly-alerts">
      <n-alert
          v-for="alert in anomalyAlerts"
          :key="alert.label"
          type="warning"
          :title="alert.message"
          show-icon
      />
    </div>

    <!-- 资金条目 -->
    <section class="panel items-panel">
      <div class="panel-head">
        <div class="panel-title">
          <h2>资金条目</h2>
          <span>{{ itemsWithGrowthStats.length }} 条记录 · 按时间倒序</span>
        </div>
        <n-popover trigger="hover" placement="bottom-end">
          <template #trigger>
            <button type="button" class="statistics-help-button" aria-label="查看计算规则">
              <n-icon><HelpCircleOutline/></n-icon>
            </button>
          </template>
          <div class="statistics-help-content">
            <div class="statistics-help-title">计算规则</div>
            <div class="statistics-help-item">
              <span class="statistics-help-label">广义金额</span>
              <span>当月所有金额之和。</span>
            </div>
            <div class="statistics-help-item">
              <span class="statistics-help-label">可支配金额</span>
              <span>广义金额减去一级分类为「房贷」的金额。</span>
            </div>
            <div class="statistics-help-item">
              <span class="statistics-help-label">增长</span>
              <span>当前月份金额减去上月金额。</span>
            </div>
            <div class="statistics-help-item">
              <span class="statistics-help-label">环比</span>
              <span>增长额除以上月金额绝对值。</span>
            </div>
            <div class="statistics-help-item">
              <span class="statistics-help-label">同比</span>
              <span>当前月份金额相较去年同月的变化比例。</span>
            </div>
          </div>
        </n-popover>
      </div>

      <card-list-view
          size="small"
          :columns="columns"
          :data="itemsWithGrowthStats"
          :pagination="{...pagination,pageSize:20}"
          :loading="loading"
          :row-key="row => row.id"
          :get-cell-text="getCellText"
      >
        <template #actions="{ row }">
          <div class="card-action-btns">
            <button type="button" class="icon-btn icon-btn-primary" aria-label="查看条目" @click="handleViewItem(row)" title="查看">
              <n-icon :size="17"><EyeOutline /></n-icon>
            </button>
            <button type="button" class="icon-btn icon-btn-info" aria-label="编辑条目" @click="handleEditItem(row)" title="编辑">
              <n-icon :size="17"><CreateOutline /></n-icon>
            </button>
            <button type="button" class="icon-btn icon-btn-error" aria-label="删除条目" @click="handleDeleteItem(row)" title="删除">
              <n-icon :size="17"><TrashOutline /></n-icon>
            </button>
          </div>
        </template>
      </card-list-view>
    </section>

    <!-- 分析区：Tab 切换 + 图表网格 -->
    <section class="panel analytics-panel">
      <div class="panel-head analytics-head">
        <nav class="view-tabs">
          <button type="button" :class="{ active: chartTab === 'trend' }" @click="chartTab = 'trend'">趋势分析</button>
          <button type="button" :class="{ active: chartTab === 'structure' }" @click="chartTab = 'structure'">资产结构</button>
        </nav>
      </div>

      <div v-if="chartTab === 'trend'" class="analytics-grid">
        <div class="chart-cell chart-span-2">
          <div class="chart-cell-title">月度金额汇总</div>
          <div class="chart-cell-sub">按月份汇总的广义金额与可支配金额</div>
          <card-list-view
              size="small"
              :columns="statsColumns"
              :data="dateGroupedStats"
              :pagination="pagination"
              :row-key="row => row.date"
              :loading="loading"
              :get-cell-text="getCellText"
          />
        </div>

        <div class="chart-cell">
          <div class="chart-cell-title">二级分类资金趋势</div>
          <div class="chart-cell-sub">各二级分类的月度金额变化</div>
          <v-chart
              :option="lineChartOption"
              :style="{ height: chartHeight, width: '100%' }"
              @click="handleChartClick"
          />
        </div>

        <div class="chart-cell">
          <div class="chart-cell-title">一级分类资金趋势</div>
          <div class="chart-cell-sub">存款、股市、互联网等大类走势</div>
          <v-chart
              :option="lineChartCategoryOption"
              :style="{ height: chartHeight, width: '100%' }"
              @click="handleChartClick"
          />
        </div>

        <div class="chart-cell">
          <div class="chart-cell-title">广义 / 可支配金额走势</div>
          <div class="chart-cell-sub">剔除房贷后的可支配变化</div>
          <v-chart
              :option="areaChartOption"
              :style="{ height: chartHeight, width: '100%' }"
              @click="handleChartClick"
          />
        </div>

        <div class="chart-cell">
          <div class="chart-cell-title">资产与负债</div>
          <div class="chart-cell-sub">月度资产与负债汇总</div>
          <v-chart
              :option="annualBarChartOption"
              :style="{ height: chartHeight, width: '100%' }"
              @click="handleChartClick"
          />
        </div>
      </div>

      <div v-else class="analytics-grid">
        <div class="chart-cell">
          <div class="chart-cell-title">资产占比</div>
          <v-chart
              :option="assetPieOption"
              :style="{ height: chartHeight, width: '100%' }"
          />
        </div>

        <div class="chart-cell">
          <div class="chart-cell-title">负债占比</div>
          <v-chart
              :option="liabilityPieOption"
              :style="{ height: chartHeight, width: '100%' }"
          />
        </div>

        <div class="chart-cell chart-span-2">
          <div class="chart-cell-title">
            投资 / 存款 / 负债 / 房贷
            <n-popover trigger="hover" placement="bottom-end">
              <template #trigger>
                <button type="button" class="statistics-help-button" aria-label="查看计算规则">
                  <n-icon><HelpCircleOutline/></n-icon>
                </button>
              </template>
              <div class="statistics-help-content">
                <div class="statistics-help-title">计算规则</div>
                <div class="statistics-help-item">
                  <span class="statistics-help-label">投资</span>
                  <span>一级分类为「股市」「基金」「期货」的条目，按金额原值计入。</span>
                  <span class="statistics-help-stat">平均值 {{ categoryOverviewStats.投资.avg }} 元，较上月 {{ categoryOverviewStats.投资.change >= 0 ? '+' : '' }}{{ categoryOverviewStats.投资.change }} 元</span>
                </div>
                <div class="statistics-help-item">
                  <span class="statistics-help-label">存款</span>
                  <span>扣除投资、负债、房贷后剩余的正数金额，不含公积金。</span>
                  <span class="statistics-help-stat">平均值 {{ categoryOverviewStats.存款.avg }} 元，较上月 {{ categoryOverviewStats.存款.change >= 0 ? '+' : '' }}{{ categoryOverviewStats.存款.change }} 元</span>
                </div>
                <div class="statistics-help-item">
                  <span class="statistics-help-label">负债</span>
                  <span>金额为负的条目（不含房贷，如信用卡、花呗）。</span>
                  <span class="statistics-help-stat">平均值 {{ categoryOverviewStats.负债.avg }} 元，较上月 {{ categoryOverviewStats.负债.change >= 0 ? '+' : '' }}{{ categoryOverviewStats.负债.change }} 元</span>
                </div>
                <div class="statistics-help-item">
                  <span class="statistics-help-label">房贷</span>
                  <span>一级分类为「房贷」的条目（贷款，不含公积金）。</span>
                  <span class="statistics-help-stat">平均值 {{ categoryOverviewStats.房贷.avg }} 元，较上月 {{ categoryOverviewStats.房贷.change >= 0 ? '+' : '' }}{{ categoryOverviewStats.房贷.change }} 元</span>
                </div>
                <div class="statistics-help-item">
                  <span class="statistics-help-label">叠加规则</span>
                  <span>投资与存款叠加为一列，负债与房贷取绝对值后叠加为另一列。</span>
                </div>
              </div>
            </n-popover>
          </div>
          <v-chart
              :option="categoryOverviewChartOption"
              :style="{ height: chartHeight, width: '100%' }"
          />
        </div>
      </div>
    </section>

    <!-- 新增资金条目弹窗 -->
    <n-modal
        v-model:show="showAddItemModal"
        title="新增资金条目"
        preset="dialog"
        :destroy-on-close="true"
        width="auto"
        :min-width="300"
        max-width="95vw"
        :style="modalStyle"
    >
      <AddEditItemForm
          :categories="categories"
          :subcategories="subcategories"
          @submit="handleAddItem"
          @cancel="showAddItemModal = false"
      />
    </n-modal>

    <!-- 编辑资金条目弹窗 -->
    <n-modal
        v-model:show="showEditItemModal"
        title="编辑资金条目"
        preset="dialog"
        :destroy-on-close="true"
        width="auto"
        :min-width="300"
        max-width="95vw"
        :style="modalStyle"
    >
      <AddEditItemForm
          v-if="editingItem"
          :categories="categories"
          :subcategories="subcategories"
          :item="editingItem"
          @submit="handleUpdateItem"
          @cancel="showEditItemModal = false"
      />
    </n-modal>

    <!-- 查看资金条目详情弹窗 -->
    <n-modal
        v-model:show="showViewItemModal"
        title="资金条目详情"
        preset="dialog"
        :destroy-on-close="true"
        width="auto"
        :min-width="300"
        max-width="95vw"
        :style="modalStyle"
    >
      <ItemDetail
          v-if="viewingItem"
          :item="viewingItem"
          :categories="categories"
          :subcategories="subcategories"
          @close="showViewItemModal = false"
      />
    </n-modal>

    <!-- 删除确认弹窗 -->
    <n-modal
        v-model:show="showDeleteConfirm"
        title="删除确认"
        preset="dialog"
        negative-text="取消"
        positive-text="删除"
        @positive-click="confirmDelete"
        width="auto"
        :min-width="280"
        max-width="90vw"
        :style="modalStyle"
    >
      <div class="delete-confirm-content">
        <p>确定要删除这条资金条目吗？</p>
        <p class="item-info">金额：{{ deletingItem?.amount }}元</p>
        <p class="item-info">日期：{{ deletingItem?.record_date }}</p>
      </div>
    </n-modal>

    <!-- 分类管理弹窗 -->
    <n-modal
        v-model:show="showCategoryManagerModal"
        title="分类管理"
        preset="dialog"
        :destroy-on-close="true"
        width="auto"
        :min-width="300"
        max-width="95vw"
        :style="modalStyle"
    >
      <CategoryManagerModal
          :primary-categories="categories"
          :secondary-categories="subcategories"
          @update:primary-categories="handlePrimaryCategoriesUpdate"
          @update:secondary-categories="handleSecondaryCategoriesUpdate"
      />
    </n-modal>

    <!-- 批量导入弹窗 -->
    <n-modal
        v-model:show="showBatchImportModal"
        title="批量导入资金记录"
        preset="dialog"
        :destroy-on-close="true"
        width="auto"
        :min-width="300"
        max-width="95vw"
        :style="modalStyle"
    >
      <div class="batch-import-container">
        <div class="import-info">
          <h4>导入说明</h4>
          <ul>
            <li>支持 CSV、Excel (XLSX/XLS) 格式文件</li>
            <li>文件第一行必须包含标题行，支持的标题：金额、类型、记录日期、描述</li>
            <li>金额必须为数字，支持负数</li>
            <li>类型可选值：收入、支出</li>
            <li>记录日期格式：YYYY-MM-DD</li>
          </ul>
        </div>
        <div class="import-actions">
          <input
              ref="fileInputRef"
              type="file"
              accept=".csv,.xlsx,.xls"
              style="display: none"
              @change="handleFileChange"
          />
          <n-button
              type="primary"
              size="large"
              block
              @click="triggerFileInput"
              :loading="importing"
          >
            <template #icon>
              <n-icon>
                <CloudUploadOutline/>
              </n-icon>
            </template>
            {{ importing ? '解析中…' : '选择CSV/Excel文件' }}
          </n-button>
          <n-button
              type="default"
              size="large"
              block
              @click="downloadTemplate"
              style="margin-top: 12px"
          >
            <template #icon>
              <n-icon>
                <CloudDownloadOutline/>
              </n-icon>
            </template>
            下载Excel模板
          </n-button>
          <div class="file-format-tips">
            支持格式：CSV, Excel (XLSX, XLS)
          </div>
        </div>
        <div v-if="importResult" class="import-result">
          <n-alert
              :type="importResult.success ? 'success' : 'error'"
              :title="importResult.success ? '导入成功' : '导入失败'"
              :description="importResult.message"
              show-icon
              class="alert-with-icon"
          />
          <div v-if="importResult.badRows?.length || importResult.duplicates?.length" class="import-issues">
            <div v-if="importResult.badRows?.length" class="import-issues-group">
              <div class="import-issues-title">错误行（{{ importResult.badRows.length }}）</div>
              <div v-for="row in importResult.badRows.slice(0, 10)" :key="row.row" class="import-issue-item">
                第 {{ row.row }} 行：{{ row.reason }}
              </div>
              <div v-if="importResult.badRows.length > 10" class="import-issue-more">
                还有 {{ importResult.badRows.length - 10 }} 行未显示
              </div>
            </div>
            <div v-if="importResult.duplicates?.length" class="import-issues-group">
              <div class="import-issues-title">重复行（{{ importResult.duplicates.length }}）</div>
              <div v-for="row in importResult.duplicates.slice(0, 10)" :key="row.row" class="import-issue-item">
                第 {{ row.row }} 行：{{ row.reason }}
              </div>
              <div v-if="importResult.duplicates.length > 10" class="import-issue-more">
                还有 {{ importResult.duplicates.length - 10 }} 行未显示
              </div>
            </div>
          </div>
        </div>
      </div>
    </n-modal>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useBalanceData } from '../../composables/useBalanceData.js'

const chartTab = ref('trend')
import VChart from 'vue-echarts'
import { pagination } from '../../utils/TableConfig.js'
import {
  AddOutline,
  RefreshOutline,
  EyeOutline,
  CreateOutline,
  TrashOutline,
  ListOutline,
  HelpCircleOutline,
  CloudUploadOutline,
  CloudDownloadOutline
} from '@vicons/ionicons5'
import AddEditItemForm from './sub/AddEditItemForm.vue'
import ItemDetail from './sub/ItemDetail.vue'
import CategoryManagerModal from './sub/CategoryManagerModal.vue'
import CardListView from '../CardListView.vue'

const {
  modalStyle,
  getCellText,
  loading,
  categories,
  subcategories,
  selectedCategory,
  selectedSubcategory,
  selectedDate,
  showAddItemModal,
  showEditItemModal,
  showViewItemModal,
  showDeleteConfirm,
  showCategoryManagerModal,
  showBatchImportModal,
  fileInputRef,
  importing,
  importResult,
  chartHeight,
  lineChartOption,
  lineChartCategoryOption,
  areaChartOption,
  annualBarChartOption,
  categoryOverviewStats,
  categoryOverviewChartOption,
  assetPieOption,
  liabilityPieOption,
  handleChartClick,
  editingItem,
  viewingItem,
  deletingItem,
  categoryOptions,
  subcategoryOptions,
  latestMonthStats,
  anomalyAlerts,
  dateGroupedStats,
  statsColumns,
  itemsWithGrowthStats,
  columns,
  refreshData,
  triggerFileInput,
  handleFileChange,
  downloadTemplate,
  handleCategoryChange,
  handleAddItem,
  handleUpdateItem,
  handleViewItem,
  handleEditItem,
  handleDeleteItem,
  confirmDelete,
  handlePrimaryCategoriesUpdate,
  handleSecondaryCategoriesUpdate
} = useBalanceData()

// 指标数值格式化
const money = (v) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(Number(v) || 0)
const signed = (v) => {
  const n = Number(v) || 0
  return `${n >= 0 ? '+' : '−'}${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(Math.abs(n))}`
}
const pct = (v) => {
  if (v === null || v === undefined || !isFinite(v)) return '—'
  const n = Number(v)
  return `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}%`
}
</script>

<style scoped>
/* 页面骨架来自公共 component.css */

.anomaly-alerts {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
}

.anomaly-alerts :deep(.n-alert) {
    --n-padding: 10px 14px;
    border-radius: var(--radius-small);
}

.anomaly-alerts :deep(.n-alert-body__title) {
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
}

.anomaly-alerts :deep(.n-alert .n-base-icon) {
    font-size: 16px;
}

/* 资金条目面板 */
.items-panel {
    margin-bottom: 16px;
}

.items-panel :deep(.n-data-table) {
    font-size: 13px;
}

:deep(.actions-cell) {
    display: flex !important;
    align-items: center;
    justify-content: center;
    gap: 4px !important;
    width: 100% !important;
    padding: 0;
}

:deep(.growth-item) {
    white-space: nowrap;
}

/* 分析区：Tab 与图表同处一张卡片 */
.analytics-panel {
    margin-bottom: 16px;
}

.analytics-head {
    padding: 0 18px;
    min-height: 52px;
}

.analytics-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1px;
    background: var(--color-border);
    border-top: 1px solid var(--color-border);
}

.chart-cell {
    min-width: 0;
    background: var(--color-bg-card);
    padding: 16px 18px 10px;
}

.chart-cell-title {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 2px;
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text);
}

.chart-cell-sub {
    margin-bottom: 4px;
    font-size: 12px;
    color: var(--color-text-muted);
}

.chart-span-2 {
    grid-column: 1 / -1;
}

.chart-cell :deep(.n-data-table) {
    margin-top: 8px;
}

/* 弹窗内容 */
.delete-confirm-content {
    padding: 8px 0;
}

.item-info {
    margin: 6px 0;
    font-size: 13px;
    color: var(--color-text-secondary);
}

/* 批量导入 */
.batch-import-container {
    max-width: 560px;
    margin: 0 auto;
}

.import-info {
    margin-bottom: 20px;
    padding: 14px 16px;
    border-radius: var(--radius-small);
    background: var(--color-bg-soft);
}

.import-info h4 {
    margin: 0 0 10px;
    font-size: 14px;
    font-weight: 600;
    color: var(--color-text);
}

.import-info ul {
    margin: 0;
    padding-left: 20px;
    font-size: 13px;
    color: var(--color-text-secondary);
}

.import-info li {
    margin-bottom: 6px;
}

.import-actions {
    margin-bottom: 20px;
    text-align: center;
}

.file-format-tips {
    margin-top: 10px;
    font-size: 12px;
    color: var(--color-text-muted);
}

.import-result {
    margin-top: 20px;
}

.alert-with-icon {
    margin-bottom: 0;
}

.import-issues {
    margin-top: 10px;
    max-height: 220px;
    overflow-y: auto;
}

.import-issues-group {
    padding: 8px 10px;
    margin-bottom: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-small);
    background: var(--color-bg-card);
}

.import-issues-title {
    margin-bottom: 4px;
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text);
}

.import-issue-item {
    font-size: 12px;
    color: var(--color-text-secondary);
    line-height: 1.6;
}

.import-issue-more {
    margin-top: 4px;
    font-size: 12px;
    color: var(--color-text-muted);
}

@media (max-width: 768px) {
    .items-panel {
        margin-bottom: 16px;
    }

    .analytics-grid {
        grid-template-columns: 1fr;
    }

    .chart-cell {
        padding: 14px 14px 8px;
    }
}
</style>
