<template>
  <div class="salary-page page-shell">
    <header class="page-header">
      <div class="page-heading">
        <h1>月薪管理</h1>
        <p>薪酬记录与 HCM 工资单，一页看清</p>
      </div>
      <div class="page-actions">
        <n-button type="primary" size="small" @click="showAddModal = true">
          <template #icon><n-icon><AddOutline /></n-icon></template>
          新增记录
        </n-button>
        <n-button size="small" secondary @click="showBatchImportModal = true">
          <template #icon><n-icon><CloudUploadOutline /></n-icon></template>
          批量导入
        </n-button>
        <n-button size="small" quaternary @click="refreshData">
          <template #icon><n-icon><RefreshOutline /></n-icon></template>
          刷新
        </n-button>
      </div>
    </header>

    <!-- 指标行 -->
    <section class="metrics" style="--metric-cols: 5">
      <div class="metric">
        <span class="metric-label">应发工资</span>
        <strong class="metric-value">{{ currentHcm ? money(currentHcm.gross_pay) : '—' }}</strong>
        <span class="metric-sub">{{ hcmMonthLabel }} · HCM</span>
      </div>
      <div class="metric">
        <span class="metric-label">实发工资</span>
        <strong class="metric-value">{{ currentHcm ? money(currentHcm.net_pay) : '—' }}</strong>
        <span class="metric-sub">到手工资</span>
      </div>
      <div class="metric">
        <span class="metric-label">当月个税</span>
        <strong class="metric-value">{{ money(hcmTax) }}</strong>
        <span class="metric-sub">五险一金 {{ money(hcmInsurance) }}</span>
      </div>
      <div class="metric">
        <span class="metric-label">年终奖均值</span>
        <strong class="metric-value">{{ money(averageBonus) }}</strong>
        <span class="metric-sub">我的记录</span>
      </div>
      <div class="metric">
        <span class="metric-label">工资单覆盖</span>
        <strong class="metric-value">{{ hcmRecords.length }}</strong>
        <span class="metric-sub">个月 · {{ records.length }} 条自记</span>
      </div>
    </section>

    <!-- 视图切换与筛选 -->
    <div class="page-toolbar">
      <nav class="view-tabs">
        <button type="button" :class="{ active: activeView === 'hcm' }" @click="activeView = 'hcm'">
          HCM 工资条 <span class="count">{{ hcmRecords.length }}</span>
        </button>
        <button type="button" :class="{ active: activeView === 'mine' }" @click="activeView = 'mine'">
          我的记录 <span class="count">{{ records.length }}</span>
        </button>
      </nav>

      <div v-if="activeView === 'mine'" class="toolbar-filters">
        <n-select clearable v-model:value="selectedType" placeholder="记录类型" :options="typeOptions" size="small" />
        <n-date-picker clearable v-model:value="selectedDate" type="month" placeholder="选择月份" size="small" />
        <n-select clearable v-model:value="timeRange" placeholder="时间范围" :options="rangeOptions" size="small" />
      </div>
      <div v-else class="toolbar-filters">
        <n-select clearable v-model:value="selectedHcmMonth" placeholder="选择工资月份" :options="hcmMonthOptions" size="small" />
      </div>
    </div>

    <!-- HCM 工资条视图 -->
    <div v-if="activeView === 'hcm'" class="workspace">
      <section class="panel">
        <div class="panel-head">
          <div class="panel-title">
            <h2>{{ hcmMonthLabel }} 工资条</h2>
            <span>HCM Cloud · 原始明细</span>
          </div>
          <div class="payslip-summary">
            <div><span>应发</span><strong>{{ money(currentHcm?.gross_pay) }}</strong></div>
            <div><span>实发</span><strong>{{ money(currentHcm?.net_pay) }}</strong></div>
            <div><span>扣减</span><strong>{{ money((currentHcm?.gross_pay || 0) - (currentHcm?.net_pay || 0)) }}</strong></div>
          </div>
        </div>

        <div v-if="hcmLoading" class="panel-empty">正在加载工资单…</div>
        <div v-else-if="hcmError" class="panel-empty">HCM 工资单加载失败，请点击刷新重试</div>
        <div v-else-if="!currentHcm" class="panel-empty">暂无 HCM 工资单数据</div>
        <div v-else class="payslip-list">
          <div v-for="group in hcmGroups" :key="group.name" class="payslip-group">
            <button type="button" class="group-head" :aria-expanded="expandedGroups.includes(group.name)" @click="toggleGroup(group.name)">
              <n-icon :size="14" class="group-caret">
                <CaretUpOutline v-if="expandedGroups.includes(group.name)" />
                <CaretDownOutline v-else />
              </n-icon>
              <span class="group-name">{{ group.name }}</span>
              <span class="group-value" :class="valueTrendClass(group.value, group.prevValue, group.isCumulative)">{{ money(group.value) }}</span>
              <span class="val-prev" :class="{ 'val-prev-same': group.prevValue === group.value }">({{ group.prevValue == null ? '—' : money(group.prevValue) }})</span>
            </button>
            <div v-if="expandedGroups.includes(group.name)" class="group-items">
              <div v-for="item in group.items" :key="item.name" class="group-item">
                <span :title="item.name">{{ item.name }}</span>
                <span class="item-values">
                  <strong :class="valueTrendClass(item.value, item.prevValue, item.isCumulative)">{{ money(item.value) }}</strong>
                  <span class="val-prev" :class="{ 'val-prev-same': item.prevValue === item.value }">({{ item.prevValue == null ? '—' : money(item.prevValue) }})</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div class="panel-title">
            <h2>历史走势</h2>
            <span>应发 / 实发 / 个税</span>
          </div>
        </div>
        <div class="chart-wrap">
          <v-chart :option="hcmChartOption" :style="{ width: '100%', height: chartHeight }" />
        </div>
      </section>

      <div class="hcm-chart-row">
        <section class="panel">
          <div class="panel-head">
            <div class="panel-title">
              <h2>个税缴纳</h2>
              <span>累计 {{ money(taxStats.total) }} · 月均 {{ money(taxStats.avg) }}</span>
            </div>
          </div>
          <div class="chart-wrap">
            <v-chart :option="taxChartOption" :style="{ width: '100%', height: chartHeight }" />
          </div>
        </section>
        <section class="panel">
          <div class="panel-head">
            <div class="panel-title">
              <h2>五险一金缴纳</h2>
              <span>累计 {{ money(insuranceStats.total) }} · 月均 {{ money(insuranceStats.avg) }}</span>
            </div>
          </div>
          <div class="chart-wrap">
            <v-chart :option="insuranceChartOption" :style="{ width: '100%', height: chartHeight }" />
          </div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head">
          <div class="panel-title">
            <h2>五险一金明细</h2>
            <span>个人缴纳 · 按险种拆分</span>
          </div>
        </div>
        <div class="insurance-table-wrap">
          <table class="insurance-table">
            <thead>
              <tr>
                <th>月份</th>
                <th v-for="name in insuranceDetailNames" :key="name" :title="name">{{ String(name).replace(/个人缴纳$/, '') }}</th>
                <th>合计</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in insurancePagedRows" :key="row.year_month">
                <td>{{ row.year_month }}</td>
                <td v-for="name in insuranceDetailNames" :key="name">{{ money(row[name]) }}</td>
                <td><strong>{{ money(row.total) }}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="table-pagination">
          <button type="button" :disabled="insurancePage <= 1" @click="insurancePage--">上一页</button>
          <span>{{ insurancePage }} / {{ insuranceTotalPages }}</span>
          <button type="button" :disabled="insurancePage >= insuranceTotalPages" @click="insurancePage++">下一页</button>
        </div>
      </section>

      <div class="insurance-chart-grid">
        <section v-for="chart in insuranceCategoryCharts" :key="chart.name" class="panel">
          <div class="panel-head">
            <div class="panel-title">
              <h2>{{ chart.name }}</h2>
              <span>个人 / 公司缴纳</span>
            </div>
          </div>
          <div class="chart-wrap">
            <v-chart :option="chart.option" style="width: 100%; height: 200px" />
          </div>
        </section>
      </div>
    </div>

    <!-- 我的记录视图 -->
    <div v-else class="workspace">
      <section class="panel">
        <div class="panel-head">
          <div class="panel-title">
            <h2>收入记录</h2>
            <span>{{ filteredRecords.length }} 条 · 税前金额</span>
          </div>
        </div>
        <card-list-view
            :columns="columns"
            :data="filteredRecords"
            :loading="loading"
            :row-key="row => row.id"
            :pagination="pagination"
            :get-cell-text="getCellText"
        >
          <template #actions="{ row }">
            <div class="card-action-btns">
              <button type="button" class="icon-btn icon-btn-primary" aria-label="查看记录" @click="() => { viewingRecord = {...row}; showViewModal = true }" title="查看">
                <n-icon :size="17"><EyeOutline /></n-icon>
              </button>
              <button type="button" class="icon-btn icon-btn-info" aria-label="编辑记录" @click="() => { editingRecord = {...row}; showEditModal = true }" title="编辑">
                <n-icon :size="17"><CreateOutline /></n-icon>
              </button>
              <button type="button" class="icon-btn icon-btn-error" aria-label="删除记录" @click="() => { deletingRecord = {...row}; showDeleteConfirm = true }" title="删除">
                <n-icon :size="17"><TrashOutline /></n-icon>
              </button>
            </div>
          </template>
        </card-list-view>
      </section>

      <section class="panel">
        <div class="panel-head chart-tabs">
          <nav class="mini-tabs">
            <button v-for="tab in [{key:'flow',label:'收入趋势'},{key:'area',label:'累计面积'},{key:'annual',label:'年度对比'},{key:'avg',label:'月均工资'}]" :key="tab.key" type="button" :class="{active: activeChart === tab.key}" @click="activeChart = tab.key">{{ tab.label }}</button>
          </nav>
        </div>
        <div class="chart-wrap">
          <v-chart v-if="activeChart === 'flow'" :option="chartOption" :style="{ width: '100%', height: chartHeight }" />
          <v-chart v-else-if="activeChart === 'area'" :option="areaChartOption" :style="{ width: '100%', height: chartHeight }" />
          <v-chart v-else-if="activeChart === 'annual'" :option="annualBarChartOption" :style="{ width: '100%', height: chartHeight }" />
          <v-chart v-else :option="annualAverageSalaryChartOption" :style="{ width: '100%', height: chartHeight }" />
        </div>
      </section>
    </div>

    <!-- 新增记录弹窗 -->
    <n-modal
        v-model:show="showAddModal"
        title="新增月薪记录"
        preset="dialog"
        :destroy-on-close="true"
        :style="modalStyle"
    >
      <AddEditRecordForm
          :existing-records="records.value"
          @submit="handleAddRecord"
          @cancel="showAddModal = false"
      />
    </n-modal>

    <!-- 编辑记录弹窗 -->
    <n-modal
        v-model:show="showEditModal"
        title="编辑月薪记录"
        preset="dialog"
        :destroy-on-close="true"
        :style="modalStyle"
    >
      <AddEditRecordForm
          v-if="editingRecord"
          :record="editingRecord"
          :existing-records="records.value"
          @submit="handleUpdateRecord"
          @cancel="showEditModal = false"
      />
    </n-modal>

    <!-- 查看记录详情弹窗 -->
    <n-modal
        v-model:show="showViewModal"
        title="月薪记录详情"
        preset="dialog"
        :destroy-on-close="true"
        :style="modalStyle"
    >
      <RecordDetail
          v-if="viewingRecord"
          :item="viewingRecord"
          @close="showViewModal = false"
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
        :style="modalStyle"
    >
      <div class="delete-confirm-content">
        <p>确定要删除这条记录吗？</p>
        <p class="record-info">金额：{{ deletingRecord?.amount }}元</p>
        <p class="record-info">类型：{{ deletingRecord?.type }}</p>
        <p class="record-info">日期：{{ deletingRecord?.record_date }}</p>
      </div>
    </n-modal>

    <!-- 批量导入弹窗 -->
    <n-modal
        v-model:show="showBatchImportModal"
        title="批量导入月薪记录"
        preset="dialog"
        :destroy-on-close="true"
        :style="modalStyle"
    >
      <div class="batch-import-container">
        <div class="import-info">
          <p>请上传 CSV 或 Excel 格式的文件，文件应包含以下列：</p>
          <ul>
            <li><strong>amount</strong>：金额（数字）</li>
            <li><strong>type</strong>：类型（salary/月薪 或 bonus/年终奖）</li>
            <li><strong>record_date</strong>：工资月份（YYYY-MM-DD）</li>
            <li><strong>description</strong>：描述（可选）</li>
          </ul>
        </div>

        <div class="file-upload-section">
          <input
              ref="fileInputRef"
              type="file"
              accept=".csv,.xlsx,.xls"
              style="display: none"
              @change="handleFileChange"
          />

          <div class="upload-buttons-wrapper">
            <n-button
                type="primary"
                size="small"
                :loading="importing"
                @click="triggerFileInput"
            >
              {{ importing ? '解析中…' : '选择CSV/Excel文件' }}
            </n-button>

            <n-button
                size="small"
                @click="downloadTemplate"
            >
              下载Excel模板
            </n-button>
          </div>
        </div>

        <div v-if="importResult" class="import-result">
          <n-alert
              :type="importResult.success ? 'success' : 'error'"
              :title="importResult.success ? '导入成功' : '导入失败'"
              :description="importResult.message"
              show-icon
          />
        </div>
      </div>
    </n-modal>
  </div>
</template>

<script setup>
import {ref, onMounted, computed, h, watch} from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import {use} from 'echarts/core'
import {LineChart} from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent
} from 'echarts/components'
import {CanvasRenderer} from 'echarts/renderers'

// 注册必需的组件
use([
  LineChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer
])
import {
  fetchRecords,
  fetchHcmRecords,
  addRecord,
  updateRecord,
  deleteRecord,
  batchInsertRecords
} from '../../services/salaryService.js'
import {useMessage, NIcon, NButton} from 'naive-ui'
import * as XLSX from 'xlsx'
import {
  AddOutline,
  RefreshOutline,
  SearchOutline,
  EyeOutline,
  CreateOutline,
  TrashOutline,
  CloudUploadOutline,
  CashOutline,
  GiftOutline,
  CaretUpOutline,
  CaretDownOutline
} from '@vicons/ionicons5'

import AddEditRecordForm from './sub/AddEditRecordForm.vue'
import RecordDetail from './sub/RecordDetail.vue'
import CardListView from '../CardListView.vue'
import {labelWidth, valueWidth, percentWidth,pagination} from '../../utils/TableConfig.js'
import {commonChartConfig, pieChartCommonConfig} from '../../utils/ChartConfig.js'
import { useMobileModal } from '../../composables/useMobileModal.js'
import VChart from "vue-echarts";

const router = useRouter()
const { modalStyle, isMobile } = useMobileModal()

// 卡片布局自定义文本提取
const getCellText = (row, col) => {
  switch (col.key) {
    case 'type': return row.type === 'salary' ? '月薪' : '年终奖'
    case 'amount': return `${row.amount?.toFixed(2) || 0}元`
    case 'record_date': return new Date(row.record_date).toLocaleDateString()
    case 'growth': {
      const v = parseFloat(row.growth || 0)
      return `${v >= 0 ? '+' : ''}${v.toFixed(2)}元`
    }
    case 'mom': return `${row.mom || 0}%`
    case 'yoy': return `${row.yoy || 0}%`
    default: return row[col.key] ?? ''
  }
}

// 基础状态
const message = useMessage()
const loading = ref(false)
const records = ref([])
const selectedType = ref(null)
const selectedDate = ref(null)

// 图表相关状态
const timeRange = ref('all') // 'all', '1y', '3y', 'thisYear'
const chartHeight = computed(() => isMobile.value ? '250px' : '350px')

// ===== HCM 工资条集成（与 salary_records 共用本页） =====
const activeView = ref('hcm')
const activeChart = ref('flow')
const hcmRecords = ref([])
const hcmLoading = ref(false)
const hcmError = ref(false)
const selectedHcmMonth = ref(null)
const expandedGroups = ref(['应发工资', '五险一金个人缴纳', '个税缴纳'])

const money = (v) => new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v) || 0)

const sortedHcm = computed(() => [...hcmRecords.value].sort((a, b) => String(b.year_month).localeCompare(String(a.year_month))))
const hcmMonthOptions = computed(() => sortedHcm.value.map((r) => ({ label: r.year_month, value: r.year_month })))
const currentHcm = computed(() => sortedHcm.value.find((r) => r.year_month === selectedHcmMonth.value) || sortedHcm.value[0] || null)
const hcmMonthLabel = computed(() => currentHcm.value?.year_month || '暂无数据')

const hcmGroupValue = (row, name) => {
  const group = Array.isArray(row?.raw_data) ? row.raw_data.find((g) => g?.name === name) : null
  return Number(group?.value) || 0
}
const hcmTax = computed(() => hcmGroupValue(currentHcm.value, '个税缴纳'))
const hcmInsurance = computed(() => hcmGroupValue(currentHcm.value, '五险一金个人缴纳'))

const prevHcm = computed(() => {
  const rows = sortedHcm.value
  const i = rows.findIndex((r) => r.year_month === currentHcm.value?.year_month)
  return i >= 0 ? rows[i + 1] || null : null
})

const extractHcmGroups = (row) => {
  const raw = row?.raw_data
  if (!Array.isArray(raw)) return []
  return raw
    .filter((g) => g && g.name && !String(g.name).startsWith('如有疑问'))
    .map((g) => ({
      name: g.name,
      value: Number(g.value) || 0,
      isCumulative: String(g.name).includes('累计'),
      items: (Array.isArray(g.detail) ? g.detail : Array.isArray(g.entry) ? g.entry : [])
        .filter((it) => it && it.name && it.value !== null && String(it.value).trim() !== '')
        .map((it) => ({ name: it.name, value: Number(it.value) || 0, isCumulative: String(it.name).includes('累计') }))
    }))
}

const hcmGroups = computed(() => {
  const prevGroups = extractHcmGroups(prevHcm.value)
  const prevByName = new Map(prevGroups.map((g) => [g.name, g]))
  return extractHcmGroups(currentHcm.value).map((g) => {
    const pg = prevByName.get(g.name)
    return {
      ...g,
      prevValue: pg ? pg.value : null,
      items: g.items.map((it) => {
        const pit = pg?.items.find((x) => x.name === it.name)
        return { ...it, prevValue: pit ? pit.value : null }
      })
    }
  })
})

const valueTrendClass = (value, prev, isCumulative) => {
  if (prev == null || isCumulative) return ''
  return value > prev ? 'val-up' : value < prev ? 'val-down' : ''
}

const hcmChartOption = computed(() => {
  const rows = [...hcmRecords.value].sort((a, b) => String(a.year_month).localeCompare(String(b.year_month)))
  const labels = rows.map((r) => r.year_month)
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', valueFormatter: (v) => `${Number(v).toFixed(2)} 元` },
    legend: { data: ['应发', '实发', '个税'], bottom: 0, textStyle: { color: '#4B5563', fontSize: 11 } },
    grid: { left: 8, right: 8, top: 16, bottom: 36, containLabel: true },
    xAxis: {
      type: 'category', data: labels, boundaryGap: false,
      axisLabel: { color: '#9CA3AF', fontSize: 10, interval: Math.max(0, Math.floor(labels.length / 8)) },
      axisLine: { lineStyle: { color: '#ECECF0' } }, axisTick: { show: false }
    },
    yAxis: [
      { type: 'value', axisLabel: { color: '#9CA3AF', fontSize: 10, formatter: (v) => { const n = Number(v); if (n === 0) return '0'; return Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(1)}万` : n.toLocaleString('zh-CN') } }, splitLine: { lineStyle: { color: '#F4F4F5' } } },
      { type: 'value', axisLabel: { color: '#D97706', fontSize: 10 }, splitLine: { show: false } }
    ],
    series: [
      { name: '应发', type: 'line', smooth: true, symbol: 'none', data: rows.map((r) => Number(r.gross_pay) || 0), lineStyle: { width: 2, color: '#E5484D' }, itemStyle: { color: '#E5484D' } },
      { name: '实发', type: 'line', smooth: true, symbol: 'none', data: rows.map((r) => Number(r.net_pay) || 0), lineStyle: { width: 2, color: '#0E9F6E' }, itemStyle: { color: '#0E9F6E' } },
      { name: '个税', type: 'bar', yAxisIndex: 1, data: rows.map((r) => hcmGroupValue(r, '个税缴纳')), barMaxWidth: 6, itemStyle: { color: 'rgba(217, 119, 6, 0.5)', borderRadius: [2, 2, 0, 0] } }
    ]
  }
})

const makeMonthlyChart = (getValue, color) => {
  const rows = [...hcmRecords.value].sort((a, b) => String(a.year_month).localeCompare(String(b.year_month)))
  const labels = rows.map((r) => r.year_month)
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', valueFormatter: (v) => `${Number(v).toFixed(2)} 元` },
    grid: { left: 8, right: 8, top: 16, bottom: 24, containLabel: true },
    xAxis: {
      type: 'category', data: labels,
      axisLabel: { color: '#9CA3AF', fontSize: 10, interval: Math.max(0, Math.floor(labels.length / 6)) },
      axisLine: { lineStyle: { color: '#ECECF0' } }, axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#9CA3AF', fontSize: 10, formatter: (v) => { const n = Number(v); if (n === 0) return '0'; return Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(1)}万` : n.toLocaleString('zh-CN') } },
      splitLine: { lineStyle: { color: '#F4F4F5' } }
    },
    series: [{ type: 'bar', data: rows.map(getValue), barMaxWidth: 12, itemStyle: { color, borderRadius: [2, 2, 0, 0] } }]
  }
}

const taxChartOption = computed(() => makeMonthlyChart((r) => hcmGroupValue(r, '个税缴纳'), 'rgba(217, 119, 6, 0.55)'))

const insuranceChartOption = computed(() => makeMonthlyChart((r) => hcmGroupValue(r, '五险一金个人缴纳'), 'rgba(59, 130, 246, 0.55)'))

const getInsuranceItems = (row) => {
  const group = Array.isArray(row?.raw_data) ? row.raw_data.find((g) => g?.name === '五险一金个人缴纳') : null
  return Array.isArray(group?.detail) ? group.detail : Array.isArray(group?.entry) ? group.entry : []
}

const insuranceDetailNames = computed(() => [...new Set(hcmRecords.value.flatMap((r) => getInsuranceItems(r)
  .filter((it) => it?.name && String(it.name).includes('个人缴纳') && !String(it.name).includes('合计'))
  .map((it) => it.name)))])

const insuranceDetailRows = computed(() => {
  const rows = [...hcmRecords.value].sort((a, b) => String(b.year_month).localeCompare(String(a.year_month)))
  return rows.map((r) => {
    const items = getInsuranceItems(r)
    const row = { year_month: r.year_month }
    insuranceDetailNames.value.forEach((name) => { row[name] = Number(items.find((it) => it?.name === name)?.value) || 0 })
    row.total = insuranceDetailNames.value.reduce((s, name) => s + row[name], 0)
    return row
  })
})

const insurancePage = ref(1)
const insurancePageSize = 12
const insuranceTotalPages = computed(() => Math.max(1, Math.ceil(insuranceDetailRows.value.length / insurancePageSize)))
const insurancePagedRows = computed(() => {
  const start = (insurancePage.value - 1) * insurancePageSize
  return insuranceDetailRows.value.slice(start, start + insurancePageSize)
})

const insuranceCategories = ['养老保险', '医疗保险', '失业保险', '工伤保险', '生育保险', '公积金']

const makeInsuranceCategoryChart = (category) => {
  const rows = [...hcmRecords.value].sort((a, b) => String(a.year_month).localeCompare(String(b.year_month)))
  const labels = rows.map((r) => r.year_month)
  const candidates = [
    { name: '个人', key: `${category}个人缴纳`, color: 'rgba(59, 130, 246, 0.7)' },
    { name: '公司', key: `${category}公司缴纳`, color: 'rgba(245, 158, 11, 0.7)' }
  ]
  const series = candidates
    .filter((s) => rows.some((r) => getInsuranceItems(r).some((it) => it?.name === s.key)))
    .map((s) => ({
      name: s.name,
      type: 'bar',
      data: rows.map((r) => Number(getInsuranceItems(r).find((it) => it?.name === s.key)?.value) || 0),
      barMaxWidth: 10,
      itemStyle: { color: s.color, borderRadius: [2, 2, 0, 0] }
    }))
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', valueFormatter: (v) => `${Number(v).toFixed(2)} 元` },
    legend: { data: series.map((s) => s.name), show: series.length > 1, bottom: 0, textStyle: { color: '#4B5563', fontSize: 10 } },
    grid: { left: 8, right: 8, top: 16, bottom: series.length > 1 ? 36 : 24, containLabel: true },
    xAxis: {
      type: 'category', data: labels,
      axisLabel: { color: '#9CA3AF', fontSize: 10, interval: Math.max(0, Math.floor(labels.length / 6)) },
      axisLine: { lineStyle: { color: '#ECECF0' } }, axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#9CA3AF', fontSize: 10, formatter: (v) => { const n = Number(v); if (n === 0) return '0'; return Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(1)}万` : n.toLocaleString('zh-CN') } },
      splitLine: { lineStyle: { color: '#F4F4F5' } }
    },
    series
  }
}

const insuranceCategoryCharts = computed(() => insuranceCategories.map((name) => ({ name, option: makeInsuranceCategoryChart(name) })))

const sumStats = (name) => {
  const values = hcmRecords.value.map((r) => hcmGroupValue(r, name))
  const total = values.reduce((s, v) => s + v, 0)
  return { total, avg: values.length ? total / values.length : 0 }
}
const taxStats = computed(() => sumStats('个税缴纳'))
const insuranceStats = computed(() => sumStats('五险一金个人缴纳'))

const toggleGroup = (name) => {
  const i = expandedGroups.value.indexOf(name)
  if (i >= 0) expandedGroups.value.splice(i, 1)
  else expandedGroups.value.push(name)
}


// 弹窗状态
const showAddModal = ref(false)
const showEditModal = ref(false)
const showViewModal = ref(false)
const showDeleteConfirm = ref(false)
const showBatchImportModal = ref(false)

// 操作记录
const editingRecord = ref(null)
const viewingRecord = ref(null)
const deletingRecord = ref(null)

// 批量导入
const fileInputRef = ref(null)
const importResult = ref(null)
const importing = ref(false)

// 计算属性
const typeOptions = [
  {label: '所有类型', value: null},
  {label: '月薪', value: 'salary'},
  {label: '年终奖', value: 'bonus'}
]

// 计算属性
const rangeOptions = [
  {label: '全部', value: 'all'},
  {label: '今年', value: 'thisYear'},
  {label: '上一年', value: 'lastYear'},
  {label: '近一年', value: '1y'},
  {label: '上三年', value: 'last3Years'},
  {label: '近三年', value: '3y'},
]

const filteredRecords = computed(() => {
  let result = [...records.value]
  if (selectedType.value) {
    result = result.filter(record => record.type === selectedType.value)
  }
  if (selectedDate.value) {
    const selectedDateObj = selectedDate.value instanceof Date ? selectedDate.value : new Date(selectedDate.value)
    if (!isNaN(selectedDateObj.getTime())) {
      const year = selectedDateObj.getFullYear()
      const month = selectedDateObj.getMonth()
      result = result.filter(record => {
        const recordDate = new Date(record.record_date)
        return recordDate.getFullYear() === year && recordDate.getMonth() === month
      })
    }
  }

  // 按日期排序（从旧到新）
  result = result.sort((a, b) => new Date(a.record_date) - new Date(b.record_date))

  // 计算增长、同比和环比
  const calculatedResult = result.map(record => {
    const recordDate = new Date(record.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()

    let growth = 0
    let yoy = 0
    let mom = 0

    if (record.type === 'salary') {
      // 月薪计算逻辑：月度比较
      // 查找上个月同类型记录
      const lastMonthRecord = result.find(r => {
        const rDate = new Date(r.record_date)
        return r.type === record.type &&
            rDate.getFullYear() === (month === 0 ? year - 1 : year) &&
            rDate.getMonth() === (month === 0 ? 11 : month - 1)
      })

      // 查找去年同期同类型记录
      const lastYearRecord = result.find(r => {
        const rDate = new Date(r.record_date)
        return r.type === record.type &&
            rDate.getFullYear() === year - 1 &&
            rDate.getMonth() === month
      })

      // 计算增长（当前金额 - 上个月金额）
      growth = lastMonthRecord ? record.amount - lastMonthRecord.amount : 0

      // 计算环比（增长 / 上个月金额 * 100%）
      mom = lastMonthRecord ? (growth / lastMonthRecord.amount * 100).toFixed(2) : 0

      // 计算同比（(当前金额 - 去年同期金额) / 去年同期金额 * 100%）
      yoy = lastYearRecord ? ((record.amount - lastYearRecord.amount) / lastYearRecord.amount * 100).toFixed(2) : 0
    } else if (record.type === 'bonus') {
      // 年终奖计算逻辑：年度比较
      // 查找去年同类型记录（不考虑月份，只考虑年份）
      const lastYearRecord = result.find(r => {
        const rDate = new Date(r.record_date)
        return r.type === record.type &&
            rDate.getFullYear() === year - 1
      })

      // 计算增长（当前金额 - 去年金额）
      growth = lastYearRecord ? record.amount - lastYearRecord.amount : 0

      // 计算同比（(当前金额 - 去年金额) / 去年金额 * 100%）
      yoy = lastYearRecord ? ((record.amount - lastYearRecord.amount) / lastYearRecord.amount * 100).toFixed(2) : 0

      // 年终奖环比为0（因为是年度发放，没有月度环比）
      mom = 0
    }

    return {
      ...record,
      growth,
      yoy,
      mom
    }
  })

  // 最终按日期从新到旧排序
  const sortedResult = calculatedResult.sort((a, b) => new Date(b.record_date) - new Date(a.record_date))

  // 分页处理
  return sortedResult
})


// 按时间范围过滤的记录
const timeFilteredRecords = computed(() => {
  let result = [...records.value]

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  // 根据时间范围过滤记录
  if (timeRange.value === '1y') {
    // 近一年
    const oneYearAgo = new Date(currentYear - 1, currentMonth, now.getDate())
    result = result.filter(r => new Date(r.record_date) >= oneYearAgo)
  } else if (timeRange.value === '3y') {
    // 近三年
    const threeYearsAgo = new Date(currentYear - 3, currentMonth, now.getDate())
    result = result.filter(r => new Date(r.record_date) >= threeYearsAgo)
  } else if (timeRange.value === 'thisYear') {
    // 今年
    const thisYearStart = new Date(currentYear, 0, 1)
    result = result.filter(r => new Date(r.record_date) >= thisYearStart)
  } else if (timeRange.value === 'lastYear') {
    // 上一年（去年完整自然年）
    const lastYearStart = new Date(currentYear - 1, 0, 1)
    const lastYearEnd = new Date(currentYear, 0, 0)
    result = result.filter(r => {
      const recordDate = new Date(r.record_date)
      return recordDate >= lastYearStart && recordDate <= lastYearEnd
    })
  } else if (timeRange.value === 'last3Years') {
    // 上三年（前三个完整自然年）
    const threeYearsAgoStart = new Date(currentYear - 3, 0, 1)
    const lastYearEnd = new Date(currentYear, 0, 0)
    result = result.filter(r => {
      const recordDate = new Date(r.record_date)
      return recordDate >= threeYearsAgoStart && recordDate <= lastYearEnd
    })
  }

  return result
})

// 修改统计信息，使其受时间范围影响
const totalAmount = computed(() => {
  return timeFilteredRecords.value.reduce((sum, record) => sum + record.amount, 0).toFixed(2)
})

const averageSalary = computed(() => {
  const salaryRecords = timeFilteredRecords.value.filter(record => record.type === 'salary')
  return salaryRecords.length === 0 ? 0 : (salaryRecords.reduce((sum, r) => sum + r.amount, 0) / salaryRecords.length).toFixed(2)
})

const averageBonus = computed(() => {
  const bonusRecords = timeFilteredRecords.value.filter(record => record.type === 'bonus')
  return bonusRecords.length === 0 ? 0 : (bonusRecords.reduce((sum, r) => sum + r.amount, 0) / bonusRecords.length).toFixed(2)
})

const averageAnnualSalary = computed(() => {
  // 计算月薪平均
  const salaryRecords = timeFilteredRecords.value.filter(record => record.type === 'salary')
  const avgSalary = salaryRecords.length === 0 ? 0 : (salaryRecords.reduce((sum, r) => sum + r.amount, 0) / salaryRecords.length)

  // 计算年终奖平均
  const bonusRecords = timeFilteredRecords.value.filter(record => record.type === 'bonus')
  const avgBonus = bonusRecords.length === 0 ? 0 : (bonusRecords.reduce((sum, r) => sum + r.amount, 0) / bonusRecords.length)

  // 平均年薪 = 月薪平均 * 12 + 年终奖平均
  return (avgSalary * 12 + avgBonus).toFixed(2)
})// 按时间范围筛选后的月度数据

// 图表数据处理
const chartData = computed(() => {
  // 首先获取所有原始记录
  let chartRecords = [...records.value]

  // 应用selectedType和selectedDate过滤
  if (selectedType.value) {
    chartRecords = chartRecords.filter(record => record.type === selectedType.value)
  }
  if (selectedDate.value) {
    const selectedDateObj = selectedDate.value instanceof Date ? selectedDate.value : new Date(selectedDate.value)
    if (!isNaN(selectedDateObj.getTime())) {
      const year = selectedDateObj.getFullYear()
      const month = selectedDateObj.getMonth()
      chartRecords = chartRecords.filter(record => {
        const recordDate = new Date(record.record_date)
        return recordDate.getFullYear() === year && recordDate.getMonth() === month
      })
    }
  }

  // 应用timeRange过滤
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  if (timeRange.value === '1y') {
    const oneYearAgo = new Date(currentYear - 1, currentMonth, now.getDate())
    chartRecords = chartRecords.filter(r => new Date(r.record_date) >= oneYearAgo)
  } else if (timeRange.value === '3y') {
    const threeYearsAgo = new Date(currentYear - 3, currentMonth, now.getDate())
    chartRecords = chartRecords.filter(r => new Date(r.record_date) >= threeYearsAgo)
  } else if (timeRange.value === 'thisYear') {
    const thisYearStart = new Date(currentYear, 0, 1)
    chartRecords = chartRecords.filter(r => new Date(r.record_date) >= thisYearStart)
  } else if (timeRange.value === 'lastYear') {
    // 上一年（去年完整自然年）
    const lastYearStart = new Date(currentYear - 1, 0, 1)
    const lastYearEnd = new Date(currentYear, 0, 0)
    chartRecords = chartRecords.filter(r => {
      const recordDate = new Date(r.record_date)
      return recordDate >= lastYearStart && recordDate <= lastYearEnd
    })
  } else if (timeRange.value === 'last3Years') {
    // 上三年（前三个完整自然年）
    const threeYearsAgoStart = new Date(currentYear - 3, 0, 1)
    const lastYearEnd = new Date(currentYear, 0, 0)
    chartRecords = chartRecords.filter(r => {
      const recordDate = new Date(r.record_date)
      return recordDate >= threeYearsAgoStart && recordDate <= lastYearEnd
    })
  }

  // 按日期排序（从旧到新）
  chartRecords = chartRecords.sort((a, b) => new Date(a.record_date) - new Date(b.record_date))

  // 计算增长、同比和环比
  const calculatedChartRecords = chartRecords.map(record => {
    const recordDate = new Date(record.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()

    let growth = 0
    let yoy = 0
    let mom = 0

    if (record.type === 'salary') {
      // 月薪计算逻辑：月度比较
      // 查找上个月同类型记录
      const lastMonthRecord = chartRecords.find(r => {
        const rDate = new Date(r.record_date)
        return r.type === record.type &&
            rDate.getFullYear() === (month === 0 ? year - 1 : year) &&
            rDate.getMonth() === (month === 0 ? 11 : month - 1)
      })

      // 查找去年同期同类型记录
      const lastYearRecord = chartRecords.find(r => {
        const rDate = new Date(r.record_date)
        return r.type === record.type &&
            rDate.getFullYear() === year - 1 &&
            rDate.getMonth() === month
      })

      // 计算增长（当前金额 - 上个月金额）
      growth = lastMonthRecord ? record.amount - lastMonthRecord.amount : 0

      // 计算环比（增长 / 上个月金额 * 100%）
      mom = lastMonthRecord ? (growth / lastMonthRecord.amount * 100).toFixed(2) : 0

      // 计算同比（(当前金额 - 去年同期金额) / 去年同期金额 * 100%）
      yoy = lastYearRecord ? ((record.amount - lastYearRecord.amount) / lastYearRecord.amount * 100).toFixed(2) : 0
    }

    return {
      ...record,
      growth,
      yoy,
      mom
    }
  })

  // 过滤出所有记录（包括月薪和年终奖），并按日期排序
  const allRecords = calculatedChartRecords
      .sort((a, b) => new Date(a.record_date) - new Date(b.record_date))

  // 按月份分组（包括月薪和年终奖）
  const monthGroups = {}

  // 首先处理所有记录，用于计算累计收入
  const allChartRecordsSorted = chartRecords
    .sort((a, b) => new Date(a.record_date) - new Date(b.record_date))

  // 按月份分组，用于计算月度数据（只保留月薪，年终奖单独处理）
  const salaryRecords = calculatedChartRecords
      .filter(r => r.type === 'salary')
      .sort((a, b) => new Date(a.record_date) - new Date(b.record_date))

  // 处理月薪记录，按月份分组
  salaryRecords.forEach(record => {
    const date = new Date(record.record_date)
    const year = date.getFullYear()
    const month = date.getMonth()
    const key = `${year}-${String(month + 1).padStart(2, '0')}`

    if (!monthGroups[key]) {
      monthGroups[key] = {
        month: key,
        amount: 0,
        yoy: 0,
        mom: 0
      }
    }

    // 使用最新的记录数据（如果同一月份有多个记录）
    monthGroups[key] = {
      month: key,
      amount: record.amount,
      yoy: parseFloat(record.yoy || 0),
      mom: parseFloat(record.mom || 0)
    }
  })

  // 转换为数组并按月份排序
  const sortedData = Object.values(monthGroups).sort((a, b) => a.month.localeCompare(b.month))

  // 提取图表所需数据
  const months = sortedData.map(item => item.month)
  const amounts = sortedData.map(item => item.amount)
  // 计算增长数据
  const growthData = sortedData.map((item, index) => {
    if (index === 0) return 0 // 第一个月没有增长数据
    return item.amount - sortedData[index - 1].amount
  })
  const yoyData = sortedData.map(item => item.yoy)
  const momData = sortedData.map(item => item.mom)

  // 计算累计总收入（包括月薪和年终奖）
  let cumulativeTotal = 0
  const cumulativeTotalData = sortedData.map(item => {
    const monthYear = item.month
    // 累加该月份及之前的所有记录（包括月薪和年终奖）
    const recordsUpToMonth = allChartRecordsSorted.filter(record => {
      const recordDate = new Date(record.record_date)
      const recordMonthKey = `${recordDate.getFullYear()}-${String(recordDate.getMonth() + 1).padStart(2, '0')}`
      return recordMonthKey <= monthYear
    })
    
    cumulativeTotal = recordsUpToMonth.reduce((sum, record) => sum + record.amount, 0)
    return cumulativeTotal
  })

  // 计算每年累计收入（包括月薪和年终奖）
  let cumulativeByYear = {} // 按年份存储累计值
  const cumulativeThisYearData = sortedData.map(item => {
    const itemYear = parseInt(item.month.split('-')[0])
    
    // 筛选出该年份截至当前月份的所有记录（包括月薪和年终奖）
    const month = parseInt(item.month.split('-')[1])
    const recordsUpToCurrentMonth = allChartRecordsSorted.filter(record => {
      const recordDate = new Date(record.record_date)
      const recordYear = recordDate.getFullYear()
      const recordMonth = recordDate.getMonth() + 1
      
      return recordYear === itemYear && recordMonth <= month
    })
    
    // 计算该年份截至当前月份的累计收入
    const cumulativeForYear = recordsUpToCurrentMonth.reduce((sum, record) => sum + record.amount, 0)
    
    return cumulativeForYear
  })

  // 计算年度收入数据和实际月份数
  const annualData = {} // 按年份存储总收入
  const annualMonthCount = {} // 按年份存储实际月份数

  // 获取所有包含年终奖的记录
  const allChartRecords = chartRecords
    .sort((a, b) => new Date(a.record_date) - new Date(b.record_date))

  // 遍历所有记录，包括月薪和年终奖
  allChartRecords.forEach(record => {
    const recordDate = new Date(record.record_date)
    const year = recordDate.getFullYear()
    
    if (!annualData[year]) {
      annualData[year] = 0
      annualMonthCount[year] = new Set()
    }
    
    // 累加年度收入，包括月薪和年终奖
    annualData[year] += record.amount
    
    // 统计每个年份的实际月份数（只统计月薪的月份）
    if (record.type === 'salary') {
      const month = recordDate.getMonth() + 1
      const monthKey = `${year}-${month}`
      annualMonthCount[year].add(monthKey)
    }
  })
  
  // 确保所有年份都有年度收入数据
  sortedData.forEach(item => {
    const year = parseInt(item.month.split('-')[0])
    if (!annualData[year]) {
      annualData[year] = 0
      annualMonthCount[year] = new Set()
    }
  })

  // 计算年维度月均工资：年度总收入 / 实际月份数
  const annualAverageSalary = {} // 按年份存储月均工资
  Object.entries(annualData).forEach(([year, total]) => {
    const monthCount = annualMonthCount[year] ? annualMonthCount[year].size : 0
    // 避免除以0，最少按1个月计算
    annualAverageSalary[year] = monthCount > 0 ? total / monthCount : total
  })

  // 转换为数组并按年份排序
  const annualDataArray = Object.entries(annualData)
      .map(([year, amount]) => ({year: parseInt(year), amount}))
      .sort((a, b) => a.year - b.year)

  // 转换年维度月均工资为数组并按年份排序
  const annualAverageSalaryArray = Object.entries(annualAverageSalary)
      .map(([year, average]) => ({year: parseInt(year), average}))
      .sort((a, b) => a.year - b.year)

  return {
    months,
    amounts,
    growthData,
    yoyData,
    momData,
    cumulativeTotalData,
    cumulativeThisYearData,
    annualData: annualDataArray,
    annualAverageSalary: annualAverageSalaryArray
  }
})

// 主图表配置
const chartOption = computed(() => {
  const {months, amounts, growthData, yoyData, momData, cumulativeTotalData, cumulativeThisYearData} = chartData.value

  return {
    ...commonChartConfig,
    tooltip: commonChartConfig.tooltip,
    legend: {
      ...commonChartConfig.legend,
      data: ['月薪', '增长', '同比', '环比']
    },
    grid: {
      ...commonChartConfig.grid,
      left: '1%',
      right: '1%'
    },
    xAxis: {
      ...commonChartConfig.xAxis,
      boundaryGap: false,
      data: months,
      axisLabel: {
        ...commonChartConfig.xAxis.axisLabel,
        interval: 2,
        rotate: 45,
        fontSize: '8px'
      },
    },
    yAxis: [
      {
        ...commonChartConfig.yAxis, name: '金额（元）',
        position: 'left',
        axisLabel: {
          ...commonChartConfig.yAxis.axisLabel,
          formatter: '{value}',
          show: true
        }
      }, {
        ...commonChartConfig.yAxis, name: '比率（%）',
        position: 'right',
        axisLabel: {
          ...commonChartConfig.yAxis.axisLabel,
          formatter: '{value}',
          show: true
        }
      }],
    series: [
      {
        name: '月薪',
        type: 'line',
        data: amounts,
        smooth: true,
        symbol: 'none', // 移除折线上的点
        // itemStyle: {
        //   color: '#2080f0'
        // }
      },
      {
        name: '增长',
        type: 'bar',
        data: growthData,
        // itemStyle: {
        //   color: '#ff9800'
        // }
      },
      {
        name: '同比',
        type: 'line',
        yAxisIndex: 1,
        data: yoyData,
        smooth: true,
        symbol: 'none', // 移除折线上的点
        // itemStyle: {
        //   color: '#E5484D'
        // }
      },
      {
        name: '环比',
        type: 'line',
        yAxisIndex: 1,
        data: momData,
        smooth: true,
        symbol: 'none', // 移除折线上的点
        // itemStyle: {
        //   color: '#0E9F6E'
        // }
      }
    ]
  }
})


// 面积图配置
const areaChartOption = computed(() => {
  const {months, cumulativeTotalData, cumulativeThisYearData} = chartData.value

  return {
    ...commonChartConfig,
    legend: {
      ...commonChartConfig.legend,
      data: ['累计总收入', '年度累计收入'],
      textStyle: {
        fontSize: '10px'
      }
    },
    grid: {
      ...commonChartConfig.grid,
      left: '1%',
      right: '1%'
    },
    xAxis: {
      ...commonChartConfig.xAxis,
      type: 'category',
      boundaryGap: false,
      data: months,
      axisLabel: {
        ...commonChartConfig.xAxis.axisLabel,
        interval: 2,
        rotate: 45,
        fontSize: '8px'
      },
      axisLine: {
        onZero: true
      }
    },
    yAxis: [
      {
        ...commonChartConfig.yAxis,
        type: 'value',
        name: '金额（元）',
        position: 'left',
        axisLabel: {
          formatter: '{value}',
          fontSize: '8px',
          margin: 4,
          show: true
        }
      }
    ],
    series: [
      {
        name: '累计总收入',
        type: 'line',
        data: cumulativeTotalData,
        smooth: true,
        symbol: 'none',
        lineStyle: {
          color: '#E5484D',
          width: 1.5
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {offset: 0, color: 'rgba(229, 72, 77, 0.26)'},
              {offset: 1, color: 'rgba(229, 72, 77, 0.02)'}
            ]
          }
        }
      },
      {
        name: '年度累计收入',
        type: 'line',
        data: cumulativeThisYearData,
        smooth: true,
        symbol: 'none',
        lineStyle: {
          color: '#d97706',
          width: 1
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {offset: 0, color: 'rgba(217, 119, 6, 0.3)'},
              {offset: 1, color: 'rgba(217, 119, 6, 0.05)'}
            ]
          }
        }
      }
    ]
  }
})

// 年度收入柱状图配置
const annualBarChartOption = computed(() => {
  const {annualData} = chartData.value

  // 提取年度数据
  const years = annualData.map(item => item.year)
  const amounts = annualData.map(item => item.amount)

  return {
    ...commonChartConfig,
    grid: commonChartConfig.grid,
    xAxis: {
      ...commonChartConfig.xAxis,
      type: 'category',
      data: years,
      axisLabel: {
        ...commonChartConfig.xAxis.axisLabel,
        interval: 0,
        rotate: 0,
        fontSize: '8px'
      }
    },
    yAxis: {
      ...commonChartConfig.yAxis,
      type: 'value',
      name: '金额（元）',
      axisLabel: {
        ...commonChartConfig.yAxis.axisLabel,
        formatter: '{value}',
        show: true
      }
    },
    series: [
      {
        name: '年度收入',
        type: 'bar',
        data: amounts,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {offset: 0, color: '#E5484D'},
              {offset: 1, color: '#C22E34'}
            ]
          }
        },
        emphasis: {
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {offset: 0, color: '#C22E34'},
                {offset: 1, color: '#F28166'}
              ]
            }
          }
        }
      },
      {
        name: '年度收入趋势',
        type: 'line',
        data: amounts,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          color: '#111827',
          width: 2
        },
        itemStyle: {
          color: '#111827',
          borderColor: '#fff',
          borderWidth: 2
        },
        emphasis: {
          itemStyle: {
            symbolSize: 8
          }
        }
      }
    ]
  }
})

// 年维度月均工资图表配置
const annualAverageSalaryChartOption = computed(() => {
  const {annualAverageSalary} = chartData.value

  // 提取年维度月均工资数据
  const years = annualAverageSalary.map(item => item.year)
  const averageSalaries = annualAverageSalary.map(item => item.average)

  return {
    ...commonChartConfig,
    grid: {
      ...commonChartConfig.grid,
      left: '1%',
      right: '1%'
    },
    xAxis: {
      ...commonChartConfig.xAxis,
      type: 'category',
      data: years,
      axisLabel: {
        ...commonChartConfig.xAxis.axisLabel,
        interval: 0,
        rotate: 0,
        fontSize: '8px'
      }
    },
    yAxis: {
      ...commonChartConfig.yAxis,
      type: 'value',
      name: '金额（元）',
      axisLabel: {
        ...commonChartConfig.yAxis.axisLabel,
        formatter: '{value}',
        show: true
      }
    },
    series: [
      {
        name: '月均工资',
        type: 'bar',
        data: averageSalaries,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {offset: 0, color: '#E5484D'},
              {offset: 1, color: '#C22E34'}
            ]
          }
        },
        emphasis: {
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {offset: 0, color: '#0E9F6E'},
                {offset: 1, color: '#85ce61'}
              ]
            }
          }
        }
      },
      {
        name: '月均工资趋势',
        type: 'line',
        data: averageSalaries,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          color: '#111827',
          width: 2
        },
        itemStyle: {
          color: '#111827',
          borderColor: '#fff',
          borderWidth: 2
        },
        emphasis: {
          itemStyle: {
            symbolSize: 8
          }
        }
      }
    ]
  }
})

// 组件挂载时初始化
onMounted(() => {
  loadData()
})

// 表格列配置（核心：操作列用render函数实现）
const columns = [
  {
    title: '记录类型',
    key: 'type',
    minWidth: 88,
    render(row) {
// 使用图标表示类型
      const icon = row.type === 'salary' ?
          h(NIcon, {size: 16, color: '#E5484D'}, {default: () => h(CashOutline)}) :
          h(NIcon, {size: 16, color: '#E5484D'}, {default: () => h(GiftOutline)})
      const text = h('span', {
        style: {marginLeft: '8px', fontSize: '12px'} // 调整文字样式和间距
      }, row.type === 'salary' ? '月薪' : '年终奖');
      return h('div', {
        title: row.type === 'salary' ? '月薪' : '年终奖',
        style: {
          display: 'flex',        // 启用 flex 布局
          alignItems: 'center',   // 垂直居中对齐子元素
        }
      }, [icon, text])
    }
  },
  {
    title: '金额',
    key: 'amount',
    minWidth: 108,
    render(row) {
      return `${Number(row.amount).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`
    }
  },
  {
    title: '工资月份',
    key: 'record_date',
    minWidth: 88,
    render(row) {
      return new Date(row.record_date).toLocaleDateString()
    }
  },
  {
    title: '增长',
    key: 'growth',
    minWidth: 108,
    render(row) {
      const value = parseFloat(row.growth || 0)
      const isNegative = value < 0
      const displayValue = `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      const icon = isNegative ?
          h(NIcon, {size: 14, color: '#0E9F6E'}, {default: () => h(CaretDownOutline)}) :
          h(NIcon, {size: 14, color: '#E5484D'}, {default: () => h(CaretUpOutline)})
      return h('div', {
        class: 'growth-item',
        style: {color: isNegative ? '#0E9F6E' : '#E5484D'}
      }, [icon, ` ${displayValue}元`])
    }
  },
  {
    title: '环比',
    key: 'mom',
    minWidth: 82,
    render(row) {
      const value = parseFloat(row.mom || 0)
      const isNegative = value < 0
      const displayValue = `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      const icon = isNegative ?
          h(NIcon, {size: 14, color: '#0E9F6E'}, {default: () => h(CaretDownOutline)}) :
          h(NIcon, {size: 14, color: '#E5484D'}, {default: () => h(CaretUpOutline)})
      return h('div', {
        class: 'growth-item',
        style: {color: isNegative ? '#0E9F6E' : '#E5484D'}
      }, [icon, ` ${displayValue}%`])
    }
  },
  {
    title: '同比',
    key: 'yoy',
    minWidth: 82,
    render(row) {
      const value = parseFloat(row.yoy || 0)
      const isNegative = value < 0
      const displayValue = `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
      const icon = isNegative ?
          h(NIcon, {size: 14, color: '#0E9F6E'}, {default: () => h(CaretDownOutline)}) :
          h(NIcon, {size: 14, color: '#E5484D'}, {default: () => h(CaretUpOutline)})
      return h('div', {
        class: 'growth-item',
        style: {color: isNegative ? '#0E9F6E' : '#E5484D'}
      }, [icon, ` ${displayValue}%`])
    }
  },
  {
    title: '',
    key: 'actions',
    minWidth: 108, // 纯图标列宽可更小
    render(row) {
      return h('div', {class: 'actions-cell'}, [
        // 查看图标按钮（原生 div + NIcon）
        h('div', {
          class: 'icon-btn icon-btn-primary',
          onClick: () => {
            viewingRecord.value = {...row}
            showViewModal.value = true
          },
          title: '查看记录' // 悬浮提示
        }, [
          h(NIcon, {size: 18}, {default: () => h(EyeOutline)})
        ]),
        // 编辑图标按钮
        h('div', {
          class: 'icon-btn icon-btn-info',
          onClick: () => {
            editingRecord.value = {...row}
            showEditModal.value = true
          },
          title: '编辑记录'
        }, [
          h(NIcon, {size: 18}, {default: () => h(CreateOutline)})
        ]),
        // 删除图标按钮
        h('div', {
          class: 'icon-btn icon-btn-error',
          onClick: () => {
            deletingRecord.value = {...row}
            showDeleteConfirm.value = true
          },
          title: '删除记录'
        }, [
          h(NIcon, {size: 18}, {default: () => h(TrashOutline)})
        ])
      ])
    }
  }]

// 数据加载
const loadData = async () => {
  loading.value = true
  hcmLoading.value = true
  hcmError.value = false
  try {
    const [salaryRows, hcmRows] = await Promise.all([
      fetchRecords().catch((e) => { console.error('薪资记录加载失败:', e); message.error('薪资记录加载失败: ' + e.message); return [] }),
      fetchHcmRecords().catch((e) => { console.error('HCM 工资单加载失败:', e); hcmError.value = true; return [] })
    ])
    records.value = salaryRows
    hcmRecords.value = hcmRows
    if (hcmRows.length && !selectedHcmMonth.value) {
      selectedHcmMonth.value = hcmRows[0].year_month
    }
  } catch (error) {
    console.error('加载失败:', error)
    message.error('数据加载失败: ' + error.message)
    records.value = []
    hcmRecords.value = []
  } finally {
    loading.value = false
    hcmLoading.value = false
  }
}

// 工具方法
const refreshData = () => loadData()

const handleAddRecord = async (formData) => {
  try {
    const data = await addRecord(formData)
    records.value.unshift(data)
    showAddModal.value = false
    message.success('新增成功')
  } catch (error) {
    console.error('新增失败:', error)
    message.error('新增失败: ' + error.message)
  }
}

const handleUpdateRecord = async (formData) => {
  try {
    const data = await updateRecord(formData)
    const index = records.value.findIndex(r => r.id === formData.id)
    if (index !== -1) records.value[index] = data
    showEditModal.value = false
    editingRecord.value = null
    message.success('更新成功')
  } catch (error) {
    console.error('更新失败:', error)
    message.error('更新失败: ' + error.message)
  }
}

const confirmDelete = async () => {
  try {
    await deleteRecord(deletingRecord.value.id)
    records.value = records.value.filter(r => r.id !== deletingRecord.value.id)
    showDeleteConfirm.value = false
    deletingRecord.value = null
    message.success('删除成功')
  } catch (error) {
    console.error('删除失败:', error)
    message.error('删除失败: ' + error.message)
  }
}

// 批量导入相关
const triggerFileInput = () => fileInputRef.value?.click()
const handleFileChange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  await handleBatchImport(file)
}

const handleBatchImport = async (file) => {
  try {
    importing.value = true
    importResult.value = null
    message.loading('解析文件中...', {duration: 2000})

    let records
    const ext = file.name.split('.').pop().toLowerCase()
    if (ext === 'csv') {
      const content = await readFile(file)
      records = parseCSV(content)
    } else if (['xlsx', 'xls'].includes(ext)) {
      records = await parseExcel(file)
    } else {
      throw new Error('仅支持csv/xlsx/xls格式')
    }

    if (!records || records.length === 0) throw new Error('文件无数据')
    const validRecords = validateRecords(records)
    await batchInsertRecords(validRecords)
    await loadData()

    importResult.value = {
      success: true,
      message: `成功导入 ${validRecords.length} 条记录`
    }
    message.success(`导入成功：${validRecords.length} 条`)
    setTimeout(() => {
      showBatchImportModal.value = false
      importResult.value = null
    }, 2000)
  } catch (error) {
    console.error('导入失败:', error)
    importResult.value = {
      success: false,
      message: error.message
    }
    message.error('导入失败: ' + error.message)
  } finally {
    importing.value = false
  }
}

const readFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = (e) => reject(new Error('文件读取失败'))
    reader.readAsText(file)
  })
}

const parseCSV = (content) => {
  const lines = content.split('\n').filter(line => line.trim())
  if (lines.length < 1) return []
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
  return lines.slice(1).map((line, i) => {
    const values = line.split(',').map(v => v.trim())
    const record = {}
    headers.forEach((h, j) => record[h] = values[j] || '')
    return record
  })
}

const parseExcel = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, {type: 'array'})
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        let json = XLSX.utils.sheet_to_json(worksheet)
        json = json.map(item => {
          const normalized = {}
          Object.keys(item).forEach(key => normalized[key.trim().toLowerCase()] = item[key])
          return normalized
        })
        resolve(json)
      } catch (error) {
        reject(new Error('Excel解析失败: ' + error.message))
      }
    }
    reader.onerror = () => reject(new Error('Excel读取失败'))
    reader.readAsArrayBuffer(file)
  })
}

const validateRecords = (records) => {
  const valid = []
  records.forEach((record, i) => {
    const errors = []
    const rowNum = i + 2

    // 验证金额
    const amount = record.amount ? parseFloat(record.amount.toString().trim()) : NaN
    if (isNaN(amount) || amount <= 0) errors.push(`金额必须是正数（第${rowNum}行）`)

    // 验证类型
    let type = record.type ? record.type.toString().trim().toLowerCase() : ''
    if (type === '月薪') type = 'salary'
    if (type === '年终奖') type = 'bonus'
    if (!['salary', 'bonus'].includes(type)) errors.push(`类型无效（第${rowNum}行）`)

    // 验证日期
    let recordDate = record.record_date
    if (recordDate && typeof recordDate === 'number') {
      recordDate = XLSX.SSF.format('yyyy-mm-dd', recordDate)
    }
    recordDate = recordDate ? recordDate.toString().trim() : ''
    if (!recordDate || isNaN(Date.parse(recordDate))) errors.push(`日期无效（第${rowNum}行）`)

    if (errors.length === 0) {
      valid.push({
        amount,
        type,
        record_date: recordDate,
        description: (record.description || '').toString().trim()
      })
    } else {
      message.warning(`第${rowNum}行：${errors.join('；')}`)
    }
  })
  if (valid.length === 0) throw new Error('无有效记录')
  return valid
}

const downloadTemplate = () => {
  const templateData = [
    {amount: 10000, type: 'salary', record_date: '2025-12-01', description: '12月月薪'},
    {amount: 50000, type: 'bonus', record_date: '2025-12-20', description: '2025年终奖'}
  ]
  const ws = XLSX.utils.json_to_sheet(templateData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '月薪记录模板')
  XLSX.writeFile(wb, '月薪记录导入模板.xlsx')
  message.success('模板下载成功')
}


</script>

<style scoped>
/* 页面骨架（背景、页面头、按钮、指标行、面板、筛选、图标按钮）来自公共 component.css */
.salary-page {
    background: transparent;
    min-height: auto;
}

/* 单栏工作区：主数据在上、图表在下 */
.workspace {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.hcm-chart-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
}

.insurance-table-wrap {
    overflow-x: auto;
    padding: 0 22px 4px;
}

.insurance-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    white-space: nowrap;
}

.insurance-table th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: #fff;
    padding: 8px 12px;
    font-weight: 500;
    color: var(--color-text-muted);
    border-bottom: 1px solid var(--color-border);
}

.insurance-table td {
    padding: 7px 12px;
    text-align: center;
    color: var(--color-text-secondary);
    font-variant-numeric: tabular-nums;
    border-bottom: 1px solid var(--color-bg-soft);
}

.insurance-table th:first-child,
.insurance-table td:first-child {
    text-align: left;
    position: sticky;
    left: 0;
    background: #fff;
    color: var(--color-text);
}

.insurance-table th:last-child,
.insurance-table td:last-child {
    font-weight: 600;
    color: var(--color-text);
}

.insurance-chart-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
}

.table-pagination {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    padding: 10px 22px 14px;
    font-size: 12px;
    color: var(--color-text-muted);
}

.table-pagination button {
    border: 0;
    background: none;
    padding: 2px 6px;
    font-size: 12px;
    color: var(--color-text-secondary);
    cursor: pointer;
}

.table-pagination button:hover:not(:disabled) {
    color: var(--color-brand);
}

.table-pagination button:disabled {
    opacity: 0.45;
    cursor: default;
}

.payslip-summary {
    display: flex;
    gap: 28px;
    flex-wrap: wrap;
}

.payslip-summary > div {
    display: flex;
    align-items: baseline;
    gap: 7px;
}

.payslip-summary span {
    font-size: 12px;
    color: var(--color-text-muted);
}

.payslip-summary strong {
    font-size: 14px;
    font-weight: 600;
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
}

/* 工资条明细：干净的分组行 + 两列明细 */
.payslip-list {
    padding: 4px 22px 12px;
}

.payslip-group:last-child .group-head {
    border-bottom: 0;
}

.group-head {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    padding: 13px 0;
    border: 0;
    border-bottom: 1px solid var(--color-border);
    background: none;
    text-align: left;
    cursor: pointer;
    user-select: none;
}

.group-head:hover .group-name {
    color: var(--color-brand);
}

.group-head:focus-visible {
    outline: 2px solid var(--color-brand);
    outline-offset: 2px;
    border-radius: 4px;
}

.group-caret {
    color: var(--color-text-muted) !important;
    flex-shrink: 0;
}

.group-name {
    flex: 1;
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text);
    transition: color 0.15s ease;
}

.group-value {
    font-size: 13px;
    font-weight: 500;
    color: var(--color-text-secondary);
    font-variant-numeric: tabular-nums;
    min-width: 92px;
    text-align: right;
}

.group-items {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 340px));
    justify-content: start;
    column-gap: 56px;
    padding: 4px 0 10px 23px;
    border-bottom: 1px solid var(--color-border);
}

.group-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    padding: 6px 0;
    font-size: 12.5px;
    color: var(--color-text-secondary);
}

.group-item span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.group-item strong {
    color: var(--color-text);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
    width: 92px;
    text-align: right;
}

.item-values {
    display: flex;
    align-items: baseline;
    gap: 10px;
    flex-shrink: 0;
}

.val-up {
    color: #0E9F6E !important;
}

.val-down {
    color: #E5484D !important;
}

.val-prev {
    color: var(--color-text-muted);
    font-weight: 400;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    width: 92px;
    text-align: right;
}

.val-prev-same {
    opacity: 0.55;
}

/* 图表区 */
.chart-tabs {
    padding: 12px 22px;
    align-items: center;
}

.toolbar-filters :deep(.n-select),
.toolbar-filters :deep(.n-date-picker) {
    width: 150px;
    flex: none;
}

/* 弹窗内容 */
.batch-import-container {
    max-width: 500px;
    margin: 0 auto;
}

.import-info {
    margin-bottom: 20px;
    padding: 14px 16px;
    background-color: var(--color-bg-soft);
    border-radius: var(--radius-small);
}

.import-info p {
    margin: 0 0 8px;
    font-size: 13px;
    color: var(--color-text-secondary);
}

.import-info ul {
    margin: 0;
    padding-left: 18px;
    font-size: 12px;
    color: var(--color-text-muted);
    line-height: 1.8;
}

.file-upload-section {
    margin-bottom: 16px;
    text-align: center;
}

.upload-buttons-wrapper {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
}

.import-result {
    margin-top: 8px;
}

.delete-confirm-content {
    padding: 8px 0;
}

.delete-confirm-content p {
    margin: 6px 0;
    font-size: 13px;
    color: var(--color-text-secondary);
}

.record-info {
    color: var(--color-text-muted);
    margin: 8px 0;
    font-size: 12px;
}

/* 表格单元格对齐 */
:deep(.n-data-table-th:first-child),
:deep(.n-data-table-td:first-child) {
    padding-left: 22px !important;
}

:deep(.n-data-table-th:last-child),
:deep(.n-data-table-td:last-child) {
    padding-right: 22px !important;
}

:deep(.n-data-table-td) {
    vertical-align: middle !important;
}

:deep(.growth-item) {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    line-height: 1;
    white-space: nowrap;
}

:deep(.actions-cell) {
    display: flex !important;
    align-items: center;
    justify-content: center;
    gap: 4px !important;
    width: 100% !important;
    padding: 0;
}

@media (max-width: 1180px) {
    .metrics {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@media (max-width: 900px) {
    .insurance-chart-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .group-items {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 768px) {
    .hcm-chart-row,
    .insurance-chart-grid {
        grid-template-columns: 1fr;
    }

    .metrics {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .payslip-list {
        padding: 0 16px 8px;
    }

    .payslip-summary {
        gap: 16px;
    }

    .page-actions {
        width: 100%;
    }

    .toolbar-filters :deep(.n-select),
    .toolbar-filters :deep(.n-date-picker) {
        width: 150px;
    }

    .card-action-btns {
        width: 100%;
        justify-content: flex-end;
        gap: 6px;
    }

}
</style>
