<template>
  <div class="balance-container">
    <h2>结余管理</h2>

    <!-- 操作按钮 -->
    <div class="action-buttons">
      <n-button type="primary" @click="showAddItemModal = true">
        <template #icon>
          <n-icon>
            <AddOutline/>
          </n-icon>
        </template>
        新增资金条目
      </n-button>
      <n-button type="primary" @click="showBatchImportModal = true">
        <template #icon>
          <n-icon>
            <CloudUploadOutline/>
          </n-icon>
        </template>
        批量导入
      </n-button>
      <n-button @click="showCategoryManagerModal = true">
        <template #icon>
          <n-icon>
            <ListOutline/>
          </n-icon>
        </template>
        管理分类
      </n-button>
      <n-button @click="refreshData">
        <template #icon>
          <n-icon>
            <RefreshOutline/>
          </n-icon>
        </template>
        刷新数据
      </n-button>
    </div>

    <!-- 数据筛选 -->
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

    <!-- 资金条目列表 -->
    <div class="items-list">
      <n-card size="small">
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
              <div class="icon-btn icon-btn-primary" @click="handleViewItem(row)" title="查看">
                <n-icon :size="18"><EyeOutline /></n-icon>
              </div>
              <div class="icon-btn icon-btn-info" @click="handleEditItem(row)" title="编辑">
                <n-icon :size="18"><CreateOutline /></n-icon>
              </div>
              <div class="icon-btn icon-btn-error" @click="handleDeleteItem(row)" title="删除">
                <n-icon :size="18"><TrashOutline /></n-icon>
              </div>
            </div>
          </template>
        </card-list-view>
      </n-card>
    </div>

    <!-- 统计信息 -->
    <div class="statistics-section">
      <n-card size="small">
        <div class="statistics-header">
          <h3>统计信息</h3>
          <n-popover trigger="hover" placement="bottom-end">
            <template #trigger>
              <button type="button" class="statistics-help-button" aria-label="查看计算规则">
                <n-icon>
                  <HelpCircleOutline/>
                </n-icon>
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
                <span>广义金额减去一级分类为“房贷”的金额。</span>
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
        <div class="stats-grid">
          <div class="stat-item">
            <n-statistic label="广义金额" :value="latestMonthStats.broadAmount">
              <template #suffix>
                元
              </template>
            </n-statistic>
          </div>
          <div class="stat-item">
            <n-statistic label="可支配金额" :value="latestMonthStats.disposableAmount">
              <template #suffix>
                元
              </template>
            </n-statistic>
          </div>
          <div class="stat-item">
            <n-statistic
                label="广义金额增长"
                :value="latestMonthStats.broadGrowth"
                suffix="元"
                :value-style="{ color: latestMonthStats.broadGrowth >= 0 ? 'var(--color-up)' : 'var(--color-down)' }"
            >
              <template #prefix>
                <n-icon v-if="latestMonthStats.broadGrowth > 0">
                  <TrendingUpOutline/>
                </n-icon>
                <n-icon v-else-if="latestMonthStats.broadGrowth < 0">
                  <TrendingDownOutline/>
                </n-icon>
              </template>
              <template #suffix>
                元
              </template>
            </n-statistic>
          </div>
          <div class="stat-item">
            <n-statistic
                label="广义金额环比"
                :value="latestMonthStats.broadGrowthRate"
                :value-style="{ color: latestMonthStats.broadGrowthRate >= 0 ? 'var(--color-up)' : 'var(--color-down)' }"
            >
              <template #prefix>
                <n-icon v-if="latestMonthStats.broadGrowthRate > 0">
                  <TrendingUpOutline/>
                </n-icon>
                <n-icon v-else-if="latestMonthStats.broadGrowthRate < 0">
                  <TrendingDownOutline/>
                </n-icon>
              </template>
              <template #suffix>
                %
              </template>
            </n-statistic>
          </div>
          <div class="stat-item">
            <n-statistic
                label="广义金额同比"
                :value="latestMonthStats.broadYoyGrowthRate"
                :value-style="{ color: latestMonthStats.broadYoyGrowthRate >= 0 ? 'var(--color-up)' : 'var(--color-down)' }"
            >
              <template #prefix>
                <n-icon v-if="latestMonthStats.broadYoyGrowthRate > 0">
                  <TrendingUpOutline/>
                </n-icon>
                <n-icon v-else-if="latestMonthStats.broadYoyGrowthRate < 0">
                  <TrendingDownOutline/>
                </n-icon>
              </template>
              <template #suffix>
                %
              </template>
            </n-statistic>
          </div>
          <div class="stat-item">
            <n-statistic
                label="可支配金额增长"
                :value="latestMonthStats.disposableGrowth"
                suffix="元"
                :value-style="{ color: latestMonthStats.disposableGrowth >= 0 ? 'var(--color-up)' : 'var(--color-down)' }"
            >
              <template #prefix>
                <n-icon v-if="latestMonthStats.disposableGrowth > 0">
                  <TrendingUpOutline/>
                </n-icon>
                <n-icon v-else-if="latestMonthStats.disposableGrowth < 0">
                  <TrendingDownOutline/>
                </n-icon>
              </template>
              <template #suffix>
                元
              </template>
            </n-statistic>
          </div>
          <div class="stat-item">
            <n-statistic
                label="可支配金额环比"
                :value="latestMonthStats.disposableGrowthRate"
                suffix="%"
                :value-style="{ color: latestMonthStats.disposableGrowthRate >= 0 ? 'var(--color-up)' : 'var(--color-down)' }"
            >
              <template #prefix>
                <n-icon v-if="latestMonthStats.disposableGrowthRate > 0">
                  <TrendingUpOutline/>
                </n-icon>
                <n-icon v-else-if="latestMonthStats.disposableGrowthRate < 0">
                  <TrendingDownOutline/>
                </n-icon>
              </template>
              <template #suffix>
                %
              </template>
            </n-statistic>
          </div>
          <div class="stat-item">
            <n-statistic
                label="可支配金额同比"
                :value="latestMonthStats.disposableYoyGrowthRate"
                :value-style="{ color: latestMonthStats.disposableYoyGrowthRate >= 0 ? 'var(--color-up)' : 'var(--color-down)' }"
            >
              <template #prefix>
                <n-icon v-if="latestMonthStats.disposableYoyGrowthRate > 0">
                  <TrendingUpOutline/>
                </n-icon>
                <n-icon v-else-if="latestMonthStats.disposableYoyGrowthRate < 0">
                  <TrendingDownOutline/>
                </n-icon>
              </template>
              <template #suffix>
                %
              </template>
            </n-statistic>
          </div>
        </div>
        <div v-if="anomalyAlerts.length" class="anomaly-alerts">
          <n-alert
              v-for="alert in anomalyAlerts"
              :key="alert.label"
              :type="alert.type === 'up' ? 'warning' : 'info'"
              :title="alert.message"
              show-icon
          />
        </div>
      </n-card>
    </div>

    <!-- 广义金额和可支配金额表格 -->
    <div class="items-list">
      <n-card size="small">
        <card-list-view
            size="small"
            :columns="statsColumns"
            :data="dateGroupedStats"
            :pagination="pagination"
            :row-key="row => row.date"
            :loading="loading"
            :get-cell-text="getCellText"
        />
      </n-card>
    </div>

    <!-- 折线图 -->
    <div class="items-list">
      <n-card size="small">
        <v-chart
            :option="lineChartOption"
            :style="{ height: chartHeight, width: '100%' }"
            @click="handleChartClick"
        />
      </n-card>
    </div>

    <!-- 一级分类资金变化趋势 -->
    <div class="items-list">
      <n-card size="small">
        <v-chart
            :option="lineChartCategoryOption"
            :style="{ height: chartHeight, width: '100%' }"
            @click="handleChartClick"
        />
      </n-card>
    </div>

    <!-- 面积图 -->
    <div class="items-list">
      <n-card size="small">
        <v-chart
            :option="areaChartOption"
            :style="{ height: chartHeight, width: '100%' }"
            @click="handleChartClick"
        />
      </n-card>
    </div>

    <!-- 年度汇总柱状图 -->
    <div class="items-list">
      <n-card size="small">
        <v-chart
            :option="annualBarChartOption"
            :style="{ height: chartHeight, width: '100%' }"
            @click="handleChartClick"
        />
      </n-card>
    </div>

    <!-- 数据占比卡片 -->
    <div class="items-list">
      <n-card size="small">
        <div class="pie-charts-container">
          <!-- 资产占比饼图 -->
          <div class="pie-chart-wrapper">
            <!--            <n-skeleton v-if="loading" animated text :rows="5" style="height: 250px; width: 100%;" /> -->
            <v-chart
                :option="assetPieOption"
                :style="{ height: '300px', width: '100%' }"
            />
          </div>

          <!-- 负债占比饼图 -->
          <div class="pie-chart-wrapper">
            <!--            <n-skeleton v-if="loading" animated text :rows="5" style="height: 250px; width: 100%;"/>-->
            <v-chart
                :option="liabilityPieOption"
                :style="{ height: '300px', width: '100%' }"
            />
          </div>
        </div>
      </n-card>
    </div>

    <!-- 投资/存款/负债 对比柱状图 -->
    <div class="items-list">
      <n-card size="small">
        <div class="chart-header">
          <h3>投资 / 存款 / 负债 / 房贷</h3>
          <n-popover trigger="hover" placement="bottom-end">
            <template #trigger>
              <button type="button" class="statistics-help-button" aria-label="查看计算规则">
                <n-icon>
                  <HelpCircleOutline/>
                </n-icon>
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
      </n-card>
    </div>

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
            {{ importing ? '解析中...' : '选择CSV/Excel文件' }}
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
import { useBalanceData } from '../../composables/useBalanceData.js'
import VChart from 'vue-echarts'
import { pagination } from '../../utils/TableConfig.js'
import {
  AddOutline,
  RefreshOutline,
  EyeOutline,
  CreateOutline,
  TrashOutline,
  ListOutline,
  TrendingUpOutline,
  TrendingDownOutline,
  HelpCircleOutline,
  CloudUploadOutline,
  CloudDownloadOutline
} from '@vicons/ionicons5'
import AddEditItemForm from './sub/AddEditItemForm.vue'
import ItemDetail from './sub/ItemDetail.vue'
import CategoryManagerModal from './sub/CategoryManagerModal.vue'
import CardListView from '../CardListView.vue'

const {
  router,
  modalStyle,
  isMobile,
  getCellText,
  message,
  loading,
  categories,
  subcategories,
  items,
  selectedCategory,
  selectedSubcategory,
  selectedDate,
  selectedTimeRange,
  timeRangeOptions,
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
  customChartMin,
  customChartMax,
  showCustomLimitsForm,
  timeFilteredMonthlyStats,
  lineChartOption,
  lineChartCategoryOption,
  areaChartOption,
  monthlyAssetsAndLiabilities,
  annualBarChartOption,
  categoryOverviewRows,
  categoryOverviewStats,
  categoryOverviewChartOption,
  currentMonthItems,
  assetPieData,
  liabilityPieData,
  assetPieOption,
  liabilityPieOption,
  handleChartClick,
  applyCustomLimits,
  resetCustomLimits,
  editingItem,
  viewingItem,
  deletingItem,
  categoryOptions,
  subcategoryOptions,
  monthlyStats,
  calculateGrowthStats,
  totalAmount,
  calculateBroadAndDisposableAmount,
  latestMonthStats,
  anomalyAlerts,
  dateGroupedStats,
  statsColumns,
  filterByTimeRange,
  filteredItems,
  itemsWithGrowthStats,
  columns,
  loadData,
  refreshData,
  triggerFileInput,
  handleFileChange,
  handleBatchImport,
  readFile,
  parseCSV,
  createPrimaryCategory,
  createSecondaryCategory,
  parseExcel,
  extractAndCreateCategories,
  validateRecordsWithCategories,
  validateRecords,
  batchInsertRecords,
  downloadTemplate,
  handleCategoryChange,
  applyFilters,
  resetFilters,
  formatLocalDate,
  handleAddItem,
  handleEditItem,
  handleUpdateItem,
  handleViewItem,
  handleDeleteItem,
  confirmDelete,
  handlePrimaryCategoriesUpdate,
  handleSecondaryCategoriesUpdate
} = useBalanceData()
</script>

<style scoped>
.balance-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 30px 20px;
  min-height: calc(100vh - 120px);
}

.balance-container h2 {
  font-size: 2rem;
  font-weight: 600;
  margin: 0 0 30px 0;
  color: var(--custom-color);
  text-align: center;
}

.filter-select {
  min-width: 180px;
  flex: 1;
}

/* 饼图容器样式 */
.pie-charts-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
  margin-top: 10px;
}

.pie-chart-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 5px;
  background-color: rgba(255, 255, 255, 0.05);
  border-radius: var(--custom-border-radius);
  border: var(--custom-border);
  transition: all 0.3s ease;
}

.pie-chart-wrapper:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.pie-chart-wrapper h4 {
  font-size: 1rem;
  font-weight: 500;
  margin: 0 0 15px 0;
  color: var(--custom-color);
  text-align: center;
}

.empty-chart-message {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 250px;
  width: 100%;
  color: #999;
  font-size: 0.9rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .pie-charts-container {
    grid-template-columns: 1fr;
  }
}

.items-list {
  margin-bottom: 30px;
}

.items-list :deep(.n-card) {
  border-radius: var(--custom-border-radius);
  box-shadow: var(--custom-box-shadow);
  border: var(--custom-border);
  overflow: hidden;
}

.items-list :deep(.n-data-table) {
  font-size: 0.95rem;
}

.items-list :deep(.n-data-table-thead) {
  background-color: rgba(255, 255, 255, 0.08);
}

.items-list :deep(.n-data-table-thead-th) {
  font-weight: 600;
  color: var(--custom-color);
  padding: 12px 16px;
  border-bottom: 2px solid var(--custom-color-secondary);
}

.items-list :deep(.n-data-table-tbody-td) {
  padding: 12px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.items-list :deep(.n-data-table-tbody-tr:hover) {
  background-color: rgba(255, 255, 255, 0.05);
  transition: background-color 0.2s ease;
}

.items-list :deep(.n-data-table-td) {
  color: var(--custom-color);
}

.items-list :deep(.n-pagination) {
  margin-top: 15px;
  display: flex;
  justify-content: center;
}

/* 操作列容器 */
:deep(.actions-cell) {
  display: flex !important;
  align-items: center;
  justify-content: center;
  gap: 8px !important; /* 图标按钮间距 */
  width: 100% !important;
  padding: 4px 0;
}

/* 异常波动提醒 */
.anomaly-alerts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 20px 20px;
}

/* 通用图标按钮样式 */
:deep(.icon-btn) {
  width: 32px;
  height: 32px;
  border-radius: 50%; /* 圆形 */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  outline: none;
}

/* 主色调（查看） */
:deep(.icon-btn-primary) {
  color: var(--color-down);
}

:deep(.icon-btn-primary:hover) {
  background-color: #14874b;
  box-shadow: 0 2px 8px rgba(24, 160, 88, 0.3);
  transform: scale(1.05);
}

/* 信息色（编辑） */
:deep(.icon-btn-info) {
  color: #2080f0;
}

:deep(.icon-btn-info:hover) {
  background-color: #1870e0;
  box-shadow: 0 2px 8px rgba(32, 128, 240, 0.3);
  transform: scale(1.05);
}

/* 错误色（删除） */
:deep(.icon-btn-error) {
  color: var(--color-up);
}

:deep(.icon-btn-error:hover) {
  background-color: #e03535;
  box-shadow: 0 2px 8px rgba(245, 63, 63, 0.3);
  transform: scale(1.05);
}

/* 点击反馈 */
:deep(.icon-btn:active) {
  transform: scale(0.95);
}

.form-container {
  max-width: 500px;
  margin: 0 auto;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 25px;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.item-detail {
  max-width: 500px;
  margin: 0 auto;
}

.detail-row {
  margin-bottom: 20px;
  padding: 10px;
  background-color: rgba(255, 255, 255, 0.05);
  border-radius: 5px;
}

.detail-label {
  display: inline-block;
  width: 120px;
  font-weight: bold;
  color: var(--custom-color-secondary);
}

.detail-value {
  display: inline-block;
  vertical-align: top;
  color: var(--custom-color);
}

.item-info {
  color: var(--custom-color-secondary);
  margin: 8px 0;
  font-size: 0.9rem;
}

.delete-confirm-content {
  padding: 20px 0;
}

/* 批量导入样式 */
.batch-import-container {
  max-width: 600px;
  margin: 0 auto;
}

.import-info {
  margin-bottom: 24px;
  padding: 16px;
  background-color: var(--color-bg-soft);
  border-radius: var(--radius);
}

.import-issues {
  margin-top: 12px;
  max-height: 220px;
  overflow-y: auto;
}

.import-issues-group {
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-small);
  margin-bottom: 8px;
  background: var(--color-bg-card);
}

.import-issues-title {
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 6px;
  font-size: 13px;
}

.import-issue-item {
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.8;
}

.import-issue-more {
  font-size: 12px;
  color: var(--color-text-muted);
  margin-top: 4px;
}

.import-info h4 {
  margin: 0 0 12px 0;
  color: var(--custom-color);
  font-size: 16px;
  font-weight: 600;
}

.import-info ul {
  margin: 0;
  padding-left: 20px;
  color: var(--custom-color-secondary);
  font-size: 14px;
}

.import-info li {
  margin-bottom: 8px;
  line-height: 1.5;
}

.import-actions {
  margin-bottom: 24px;
  text-align: center;
}

.file-format-tips {
  margin-top: 12px;
  color: var(--custom-color-secondary);
  font-size: 12px;
  text-align: center;
}

.import-result {
  margin-top: 24px;
}

.alert-with-icon {
  margin-bottom: 0;
}

/* 图表相关样式 */
/* 图表容器样式优化 */
.chart-section {
  margin-bottom: 30px;
  width: 100%; /* 强制容器宽度100% */
  box-sizing: border-box; /* 确保padding不影响宽度计算 */
}

.chart-section :deep(.n-card) {
  border-radius: var(--custom-border-radius);
  box-shadow: var(--custom-box-shadow);
  border: var(--custom-border);
  overflow: hidden;
}

.charts-config-section {
  margin-bottom: 30px;
}

.charts-config-actions {
  margin-bottom: 20px;
  display: flex;
  justify-content: flex-end;
}

.custom-limits-form {
  padding: 20px;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: var(--custom-border-radius);
  border: var(--custom-border);
}

.custom-limits-form h4 {
  margin: 0 0 20px 0;
  font-size: 1.1rem;
  color: var(--custom-color);
}

.form-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 15px;
}

.form-actions {
  margin-left: auto;
  display: flex;
  gap: 10px;
}

.statistics-header {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  min-height: 32px;
}

.chart-header {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 12px;
  min-height: 32px;
}

.chart-header h3 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  text-align: center;
}

.statistics-header h3 {
  margin: 0;
  text-align: center;
}

.statistics-help-button {
  position: absolute;
  right: 0;
  top: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.04));
  color: var(--custom-color-secondary);
  cursor: pointer;
  transform: translateY(-50%);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(8px);
  transition: all 0.2s ease;
}

.statistics-help-button:hover {
  color: var(--custom-color);
  border-color: rgba(255, 255, 255, 0.28);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.08));
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.18);
}

.statistics-help-content {
  max-width: 340px;
  padding: 4px 2px;
  color: var(--custom-color);
}

.statistics-help-title {
  margin-bottom: 10px;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--custom-color);
}

.statistics-help-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  line-height: 1.6;
}

.statistics-help-item + .statistics-help-item {
  margin-top: 8px;
}

.statistics-help-label {
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--custom-color-secondary);
}

.statistics-help-stat {
  font-size: 0.82rem;
  color: var(--custom-color-secondary);
  opacity: 0.85;
}

.amounts-table-section {
  margin-bottom: 30px;
  width: 100%; /* 强制容器宽度100% */
  box-sizing: border-box; /* 确保padding不影响宽度计算 */
}

/* 平板设备响应式设计 */
@media (max-width: 768px) {
  .balance-container {
    padding: 20px 15px;
  }

  .balance-container h2 {
    font-size: 1.5rem;
    margin-bottom: 20px;
  }

  .action-buttons {
    flex-direction: column;
    gap: 10px;
    align-items: stretch;
  }

  .action-buttons :deep(.n-button) {
    width: 100%;
  }

  .filter-section {
    flex-direction: column;
    gap: 10px;
    padding: 15px;
  }

  .filter-select {
    width: 100%;
    max-width: 100%;
    min-width: auto;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 15px;
  }

  .statistics-section :deep(.n-card) {
    padding: 15px;
  }

  .stat-item {
    padding: 20px 15px;
  }

  .stat-item :deep(.n-statistic-value) {
    font-size: 1.5rem;
  }

  .statistics-help-content {
    max-width: 260px;
  }

  .statistics-header {
    padding-right: 40px;
  }

  .actions-cell {
    flex-direction: column;
    align-items: center;
  }

  .detail-label {
    display: block;
    width: 100%;
    margin-bottom: 5px;
  }

  .form-row {
    flex-direction: column;
    align-items: flex-start;
  }

  .form-actions {
    margin-left: 0;
    margin-top: 15px;
    align-self: flex-end;
  }

  .chart-section :deep(.n-card) {
    padding: 10px;
  }

  /* 表格响应式设计 */
  .items-list :deep(.n-data-table) {
    font-size: 0.85rem;
  }

  .items-list :deep(.n-data-table-thead-th),
  .items-list :deep(.n-data-table-tbody-td) {
    padding: 8px 10px;
  }

  /* 统计表格响应式设计 */
  .amounts-table-section :deep(.n-data-table) {
    font-size: 0.85rem;
  }

  /* 图表高度响应式调整 */
  .chart-section :deep(.v-chart) {
    height: 300px !important;
  }
}

/* 手机设备响应式设计 */
@media (max-width: 480px) {
  .balance-container {
    padding: 15px 10px;
    min-height: calc(100vh - 100px);
  }

  .balance-container h2 {
    font-size: 1.3rem;
    margin-bottom: 15px;
  }

  .action-buttons {
    margin-bottom: 20px;
  }

  .filter-section {
    margin-bottom: 20px;
    padding: 12px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .stat-item {
    padding: 15px 12px;
  }

  .stat-item :deep(.n-statistic-value) {
    font-size: 1.3rem;
  }

  .stat-item :deep(.n-statistic-suffix) {
    font-size: 1rem;
  }

  .statistics-section {
    margin-bottom: 20px;
  }

  .statistics-header {
    margin-bottom: 12px;
    padding-right: 40px;
  }

  .items-list {
    margin-bottom: 20px;
  }

  .chart-section {
    margin-bottom: 20px;
  }

  /* 表格响应式设计 - 允许横向滚动 */
  .items-list :deep(.n-card) {
    overflow-x: auto;
  }

  .items-list :deep(.n-data-table-wrapper) {
    overflow-x: auto;
    width: 100%;
  }

  .amounts-table-section :deep(.n-card) {
    overflow-x: auto;
  }

  .amounts-table-section :deep(.n-data-table-wrapper) {
    overflow-x: auto;
    width: 100%;
  }

  /* 图表高度进一步调整 */
  .chart-section :deep(.v-chart) {
    height: 250px !important;
  }

  /* 批量导入样式调整 */
  .batch-import-container {
    padding: 0 10px;
  }

  /* 详情页样式调整 */
  .detail-row {
    padding: 8px;
  }

  .detail-label {
    font-size: 0.9rem;
  }

  .detail-value {
    font-size: 0.9rem;
  }
}

/* 卡片操作按钮 */
.card-action-btns {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
  align-items: center;
}

.card-action-btns .icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  outline: none;
  -webkit-tap-highlight-color: transparent;
  color: #aaa;
}

.card-action-btns .icon-btn:active {
  transform: scale(0.92);
}

.card-action-btns .icon-btn-primary:active {
  color: var(--color-down);
  background-color: rgba(24, 160, 88, 0.1);
}

.card-action-btns .icon-btn-info:active {
  color: #2080f0;
  background-color: rgba(32, 128, 240, 0.1);
}

.card-action-btns .icon-btn-error:active {
  color: var(--color-up);
  background-color: rgba(245, 63, 63, 0.1);
}

@media (max-width: 768px) {
  .card-action-btns {
    width: 100%;
    justify-content: flex-end;
    gap: 6px;
  }
}

/* 超小屏幕设备响应式设计 */
@media (max-width: 360px) {
  .balance-container {
    padding: 10px 8px;
  }

  .action-buttons {
    gap: 8px;
  }

  .filter-section {
    gap: 8px;
    padding: 10px;
  }

  .stats-grid {
    gap: 10px;
  }

  .stat-item {
    padding: 12px 10px;
  }

  /* 图表高度最小调整 */
  .chart-section :deep(.v-chart) {
    height: 200px !important;
  }
}
</style>