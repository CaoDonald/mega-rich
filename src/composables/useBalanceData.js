import {ref, onMounted, computed, watch, h} from 'vue'
import { useRouter } from 'vue-router'
import {supabase} from '../supabase.js'
import {useMessage, NIcon, NButton} from 'naive-ui'
import {use} from 'echarts/core'
import {CanvasRenderer} from 'echarts/renderers'
import {LineChart, BarChart, PieChart} from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  DataZoomComponent,
  MarkLineComponent
} from 'echarts/components'
import * as XLSX from 'xlsx'
import { toDateString } from '../utils/date.js'

// 注册 ECharts 组件
use([
  CanvasRenderer,
  LineChart,
  BarChart,
  PieChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  DataZoomComponent,
  MarkLineComponent
])
import {
  AddOutline,
  RefreshOutline,
  SearchOutline,
  EyeOutline,
  CreateOutline,
  TrashOutline,
  ListOutline,
  TrendingUpOutline,
  TrendingDownOutline,
  SettingsOutline,
  CaretUpOutline,
  CaretDownOutline,
  HelpCircleOutline,
  CloudUploadOutline,
  CloudDownloadOutline
} from '@vicons/ionicons5'
import { commonChartConfig, pieChartCommonConfig } from '../utils/ChartConfig.js';
import {labelWidth, valueWidth, percentWidth,pagination} from '../utils/TableConfig.js'
import { useMobileModal } from './useMobileModal.js'

export function useBalanceData() {
const router = useRouter()
const { modalStyle, isMobile } = useMobileModal()

// 卡片布局自定义文本提取
const getCellText = (row, col) => {
  switch (col.key) {
    case 'category': {
      const sub = subcategories.value.find(s => s.id === row.subcategory_id)
      if (!sub) return ''
      const cat = categories.value.find(c => c.id === sub.category_id)
      return cat?.name || ''
    }
    case 'subcategory': {
      const sub = subcategories.value.find(s => s.id === row.subcategory_id)
      return sub?.name || ''
    }
    case 'amount': return `${row.amount >= 0 ? '+' : ''}${Math.abs(Number(row.amount) || 0).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`
    case 'record_date': return new Date(row.record_date).toLocaleDateString()
    case 'growth': {
      const v = parseFloat(row.growth || 0)
      return `${v >= 0 ? '+' : ''}${Math.abs(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`
    }
    case 'growthRate': return `${parseFloat(row.growthRate || 0) >= 0 ? '+' : ''}${Math.abs(row.growthRate || 0).toFixed(2)}%`
    case 'yoyGrowthRate':
      if (!row.hasYoy) return '-'
      return `${parseFloat(row.yoyGrowthRate || 0) >= 0 ? '+' : ''}${Math.abs(row.yoyGrowthRate || 0).toFixed(2)}%`
    default: return row[col.key] ?? ''
  }
}

// 获取消息实例
const message = useMessage()

// 数据状态
const loading = ref(false)
const categories = ref([])
const subcategories = ref([])
const items = ref([])

// 筛选状态
const selectedCategory = ref(null)
const selectedSubcategory = ref(null)
const selectedDate = ref(null)
const selectedTimeRange = ref('all')

// 时间范围选项
const timeRangeOptions = [
  {label: '全部', value: 'all'},
  {label: '今年', value: 'this_year'},
  {label: '上一年', value: 'last_year'},
  {label: '近一年', value: 'last_12_months'},
  {label: '上三年', value: 'last_3_years'},
  {label: '近三年', value: 'last_36_months'}
]

// 弹窗状态
const showAddItemModal = ref(false)
const showEditItemModal = ref(false)
const showViewItemModal = ref(false)
const showDeleteConfirm = ref(false)
const showCategoryManagerModal = ref(false)
const showBatchImportModal = ref(false)

// 批量导入状态
const fileInputRef = ref(null)
const importing = ref(false)
const importResult = ref(null)

// 图表状态
const chartHeight = computed(() => isMobile.value ? '220px' : '380px')
const customChartMin = ref(null)
const customChartMax = ref(null)
const showCustomLimitsForm = ref(false)


// 按时间范围筛选后的月度数据
const timeFilteredMonthlyStats = computed(() => {
  // 先根据时间范围筛选原始条目
  const filtered = filterByTimeRange(items.value, selectedTimeRange.value)

  // 按月份和二级分类分组，每个分组只保留最新的一条记录
  const monthlySubcategoryData = new Map()

  // 遍历所有条目，按月份和二级分类分组
  filtered.forEach(item => {
    const recordDate = new Date(item.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()
    const subcategoryId = item.subcategory_id
    const key = `${year}-${month}-${subcategoryId}`

    // 检查是否已有该月份该二级分类的数据
    if (!monthlySubcategoryData.has(key)) {
      monthlySubcategoryData.set(key, item)
    } else {
      // 如果已有数据，比较日期，只保留最新的
      const existingItem = monthlySubcategoryData.get(key)
      const existingDate = new Date(existingItem.record_date)
      if (recordDate > existingDate) {
        monthlySubcategoryData.set(key, item)
      }
    }
  })

  // 将筛选后的条目重新按月份分组
  const monthlyData = new Map()

  Array.from(monthlySubcategoryData.values()).forEach(item => {
    const recordDate = new Date(item.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()
    const key = `${year}-${month}`

    if (!monthlyData.has(key)) {
      monthlyData.set(key, {amount: 0, count: 0, items: []})
    }

    const monthData = monthlyData.get(key)
    monthData.amount += item.amount
    monthData.count += 1
    monthData.items.push(item)
    monthData.year = year
    monthData.month = month
  })

  // 转换为数组并按日期排序
  return Array.from(monthlyData.entries())
      .map(([key, data]) => ({...data, key}))
      .sort((a, b) => {
        const [yearA, monthA] = a.key.split('-').map(Number)
        const [yearB, monthB] = b.key.split('-').map(Number)
        if (yearA !== yearB) return yearA - yearB
        return monthA - monthB
      })
})

// 折线图数据
const lineChartOption = computed(() => {
  const stats = timeFilteredMonthlyStats.value
  const xAxisData = stats.map(stat => `${stat.year}-${(stat.month + 1).toString().padStart(2, '0')}`)

  // 按二级分类分组，计算每个分类在每个月的金额
  const subcategoryAmounts = new Map()

  // 遍历所有月度数据
  stats.forEach(stat => {
    const monthKey = stat.key

    // 遍历当月所有条目
    stat.items.forEach(item => {
      const subcategoryId = item.subcategory_id

      // 查找二级分类
      const subcategory = subcategories.value.find(s => s.id === subcategoryId)
      if (!subcategory) return

      // 检查是否需要根据一级分类过滤
      if (selectedCategory.value) {
        // 查找二级分类所属的一级分类
        const category = categories.value.find(c => c.id === subcategory.category_id)
        if (!category || category.id !== selectedCategory.value) {
          return // 不符合选中的一级分类，跳过
        }
      }

      // 检查是否需要根据二级分类过滤
      if (selectedSubcategory.value && subcategoryId !== selectedSubcategory.value) {
        return // 不符合选中的二级分类，跳过
      }

      const subcategoryName = subcategory.name

      // 初始化二级分类数据
      if (!subcategoryAmounts.has(subcategoryName)) {
        subcategoryAmounts.set(subcategoryName, new Map())
      }

      const subcategoryMap = subcategoryAmounts.get(subcategoryName)
      // 累加当月金额
      const currentAmount = subcategoryMap.get(monthKey) || 0
      subcategoryMap.set(monthKey, currentAmount + item.amount)
    })
  })

  // 准备系列数据
  const series = []
  const legendData = []

  // 定义颜色数组，用于不同的二级分类
  const colors = ['#E5484D', '#F28166', '#E0A03A', '#8C7BB5', '#5C87C7', '#0E9F6E', '#C77BA0', '#6BA3A0', '#A98B6B', '#7A8797', '#D96C6C', '#B29A57', '#8F7ED1', '#5FA36B', '#C98B5E']
  let colorIndex = 0

  // 为每个二级分类创建系列
  subcategoryAmounts.forEach((amountMap, subcategoryName) => {
    // 准备该分类在所有月份的数据
    const data = stats.map(stat => {
      return amountMap.get(stat.key) || 0
    })

    series.push({
      name: subcategoryName,
      type: 'line',
      data: data,
      smooth: true,
      emphasis: {
        focus: 'series'
      },
      itemStyle: {
        color: colors[colorIndex % colors.length]
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            {offset: 0, color: `${colors[colorIndex % colors.length]}4d`}, // 4d 是透明度
            {offset: 1, color: `${colors[colorIndex % colors.length]}0d`} // 0d 是透明度
          ]
        }
      }
    })

    legendData.push(subcategoryName)
    colorIndex++
  })

  return {
    title: {
      ...commonChartConfig.title,
      text: '二级分类资金变化趋势',
    },
    tooltip: commonChartConfig.tooltip,
    grid: commonChartConfig.grid,
    legend: {
      ...commonChartConfig.legend,
      data: legendData,
    },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        data: xAxisData,
        ...commonChartConfig.xAxis
      }
    ],
    yAxis: [
      {
        type: 'value',
        min: customChartMin.value !== null ? customChartMin.value : 'dataMin',
        max: customChartMax.value !== null ? customChartMax.value : 'dataMax',
        ...commonChartConfig.yAxis
      }
    ],
    series: series
  }
})

// 一级分类资金变化趋势数据
const lineChartCategoryOption = computed(() => {
  const stats = timeFilteredMonthlyStats.value
  const xAxisData = stats.map(stat => `${stat.year}-${(stat.month + 1).toString().padStart(2, '0')}`)

  // 按一级分类分组，计算每个分类在每个月的金额
  const categoryAmounts = new Map()

  // 遍历所有月度数据
  stats.forEach(stat => {
    const monthKey = stat.key

    // 遍历当月所有条目
    stat.items.forEach(item => {
      const subcategoryId = item.subcategory_id

      // 查找二级分类
      const subcategory = subcategories.value.find(s => s.id === subcategoryId)
      if (!subcategory) return

      // 查找一级分类
      const category = categories.value.find(c => c.id === subcategory.category_id)
      if (!category) return

      // 检查是否需要根据一级分类过滤
      if (selectedCategory.value && category.id !== selectedCategory.value) {
        return // 不符合选中的一级分类，跳过
      }

      const categoryName = category.name

      // 初始化一级分类数据
      if (!categoryAmounts.has(categoryName)) {
        categoryAmounts.set(categoryName, new Map())
      }

      const categoryMap = categoryAmounts.get(categoryName)
      // 累加当月金额
      const currentAmount = categoryMap.get(monthKey) || 0
      categoryMap.set(monthKey, currentAmount + item.amount)
    })
  })

  // 准备系列数据
  const series = []
  const legendData = []

  // 定义颜色数组，用于不同的一级分类
  const colors = ['#E5484D', '#F28166', '#E0A03A', '#8C7BB5', '#5C87C7', '#0E9F6E', '#C77BA0', '#6BA3A0', '#A98B6B', '#7A8797', '#D96C6C', '#B29A57', '#8F7ED1', '#5FA36B', '#C98B5E']
  let colorIndex = 0

  // 为每个一级分类创建系列
  categoryAmounts.forEach((amountMap, categoryName) => {
    // 准备该分类在所有月份的数据
    const data = stats.map(stat => {
      return amountMap.get(stat.key) || 0
    })

    series.push({
      name: categoryName,
      type: 'line',
      data: data,
      smooth: true,
      emphasis: {
        focus: 'series'
      },
      itemStyle: {
        color: colors[colorIndex % colors.length]
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            {offset: 0, color: `${colors[colorIndex % colors.length]}4d`}, // 4d 是透明度
            {offset: 1, color: `${colors[colorIndex % colors.length]}0d`} // 0d 是透明度
          ]
        }
      }
    })

    legendData.push(categoryName)
    colorIndex++
  })

  return {
    title: {
      ...commonChartConfig.title,
      text: '一级分类资金变化趋势',
    },
    tooltip: commonChartConfig.tooltip,
    legend: {
      ...commonChartConfig.legend,
      data: legendData,
    },
    grid: commonChartConfig.grid,
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        data: xAxisData,
        ...commonChartConfig.xAxis
      }
    ],
    yAxis: [
      {
        type: 'value',
        min: customChartMin.value !== null ? customChartMin.value : 'dataMin',
        max: customChartMax.value !== null ? customChartMax.value : 'dataMax',
        ...commonChartConfig.yAxis
      }
    ],
    series: series
  }
})

// 面积图数据
const areaChartOption = computed(() => {
  // 获取原始月度数据
  const originalStats = timeFilteredMonthlyStats.value

  // 筛选符合条件的月度数据
  const filteredStats = originalStats.filter(stat => {
    // 检查该月度数据中是否有符合条件的条目
    return stat.items.some(item => {
      const subcategoryId = item.subcategory_id

      // 查找二级分类
      const subcategory = subcategories.value.find(s => s.id === subcategoryId)
      if (!subcategory) return false

      // 检查是否需要根据一级分类过滤
      if (selectedCategory.value) {
        // 查找二级分类所属的一级分类
        const category = categories.value.find(c => c.id === subcategory.category_id)
        if (!category || category.id !== selectedCategory.value) {
          return false // 不符合选中的一级分类
        }
      }

      // 检查是否需要根据二级分类过滤
      if (selectedSubcategory.value && subcategoryId !== selectedSubcategory.value) {
        return false // 不符合选中的二级分类
      }

      return true
    })
  })

  // 使用过滤后的数据，如果过滤后为空则使用原始数据
  const stats = filteredStats.length > 0 ? filteredStats : originalStats
  const xAxisData = stats.map(stat => `${stat.year}-${(stat.month + 1).toString().padStart(2, '0')}`)

  // 计算广义金额和可支配金额的当月数据
  const broadAmountData = stats.map(stat => {
    // 筛选符合条件的条目
    const filteredItems = stat.items.filter(item => {
      const subcategoryId = item.subcategory_id

      // 查找二级分类
      const subcategory = subcategories.value.find(s => s.id === subcategoryId)
      if (!subcategory) return false

      // 检查是否需要根据一级分类过滤
      if (selectedCategory.value) {
        // 查找二级分类所属的一级分类
        const category = categories.value.find(c => c.id === subcategory.category_id)
        if (!category || category.id !== selectedCategory.value) {
          return false // 不符合选中的一级分类，跳过
        }
      }

      // 检查是否需要根据二级分类过滤
      if (selectedSubcategory.value && subcategoryId !== selectedSubcategory.value) {
        return false // 不符合选中的二级分类，跳过
      }

      return true
    })

    // 计算广义金额
    const {broadAmount} = calculateBroadAndDisposableAmount(filteredItems)

    return broadAmount
  })

  const disposableAmountData = stats.map(stat => {
    // 筛选符合条件的条目
    const filteredItems = stat.items.filter(item => {
      const subcategoryId = item.subcategory_id

      // 查找二级分类
      const subcategory = subcategories.value.find(s => s.id === subcategoryId)
      if (!subcategory) return false

      // 检查是否需要根据一级分类过滤
      if (selectedCategory.value) {
        // 查找二级分类所属的一级分类
        const category = categories.value.find(c => c.id === subcategory.category_id)
        if (!category || category.id !== selectedCategory.value) {
          return false // 不符合选中的一级分类，跳过
        }
      }

      // 检查是否需要根据二级分类过滤
      if (selectedSubcategory.value && subcategoryId !== selectedSubcategory.value) {
        return false // 不符合选中的二级分类，跳过
      }

      return true
    })

    // 计算可支配金额
    const {disposableAmount} = calculateBroadAndDisposableAmount(filteredItems)

    return disposableAmount
  })

  return {
    title: {
      ...commonChartConfig.title,
      text: '总金额变化'
    },
    tooltip: commonChartConfig.tooltip,
    color: ['#E5484D', '#5C87C7'],
    legend: {
      ...commonChartConfig.legend,
      data: ['广义金额', '可支配金额'],
    },
    grid: commonChartConfig.grid,
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: xAxisData,
      ...commonChartConfig.xAxis
    },
    yAxis: {
      type: 'value',
      min: customChartMin.value !== null ? customChartMin.value : 'dataMin',
      max: customChartMax.value !== null ? customChartMax.value : 'dataMax',
      ...commonChartConfig.yAxis
    },
    series: [
      {
        name: '广义金额',
        type: 'line',
        data: broadAmountData,
        smooth: true,
        lineStyle: {
          color: '#E5484D',
          width: 2
        },
        itemStyle: {
          color: '#E5484D'
        },
        emphasis: {
          focus: 'series'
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
        name: '可支配金额',
        type: 'line',
        data: disposableAmountData,
        smooth: true,
        lineStyle: {
          color: '#5C87C7',
          width: 2
        },
        itemStyle: {
          color: '#5C87C7'
        },
        emphasis: {
          focus: 'series'
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {offset: 0, color: 'rgba(92, 135, 199, 0.22)'},
              {offset: 1, color: 'rgba(92, 135, 199, 0.02)'}
            ]
          }
        }
      }
    ]
  }
})

// 月度负债和资产数据
const monthlyAssetsAndLiabilities = computed(() => {
  // 先按月份和二级分类分组，每个分组只保留最新的一条记录
  const monthlySubcategoryData = new Map()

  // 遍历所有条目，按月份和二级分类分组，保留最新记录
  items.value.forEach(item => {
    const recordDate = new Date(item.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()
    const subcategoryId = item.subcategory_id
    const key = `${year}-${month}-${subcategoryId}`

    // 检查是否已有该月份该二级分类的数据
    if (!monthlySubcategoryData.has(key)) {
      monthlySubcategoryData.set(key, item)
    } else {
      // 如果已有数据，比较日期，只保留最新的
      const existingItem = monthlySubcategoryData.get(key)
      const existingDate = new Date(existingItem.record_date)
      if (recordDate > existingDate) {
        monthlySubcategoryData.set(key, item)
      }
    }
  })

  // 再按月份分组计算资产和负债
  const monthlyData = new Map()

  Array.from(monthlySubcategoryData.values()).forEach(item => {
    const subcategoryId = item.subcategory_id

    // 查找二级分类
    const subcategory = subcategories.value.find(s => s.id === subcategoryId)
    if (!subcategory) return

    // 检查是否需要根据一级分类过滤
    if (selectedCategory.value) {
      // 查找二级分类所属的一级分类
      const category = categories.value.find(c => c.id === subcategory.category_id)
      if (!category || category.id !== selectedCategory.value) {
        return // 不符合选中的一级分类，跳过
      }
    }

    // 检查是否需要根据二级分类过滤
    if (selectedSubcategory.value && subcategoryId !== selectedSubcategory.value) {
      return // 不符合选中的二级分类，跳过
    }

    const recordDate = new Date(item.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()
    const key = `${year}-${month}`

    if (!monthlyData.has(key)) {
      monthlyData.set(key, {positive: 0, negative: 0, year, month})
    }

    const monthData = monthlyData.get(key)
    if (item.amount > 0) {
      monthData.positive += item.amount
    } else {
      monthData.negative += item.amount
    }
  })

  // 转换为数组并按月份排序
  return Array.from(monthlyData.values())
      .sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year
        return a.month - b.month
      })
})

// 月度资金汇总面积图数据
const annualBarChartOption = computed(() => {
  const data = monthlyAssetsAndLiabilities.value
  const xAxisData = data.map(item => `${item.year}-${(item.month + 1).toString().padStart(2, '0')}`)
  const positiveData = data.map(item => parseFloat(item.positive.toFixed(2)))
  const negativeData = data.map(item => Math.abs(parseFloat(item.negative.toFixed(2))))

  return {
    title: {
      ...commonChartConfig.title,
      text: '月度资金汇总',
    },
    tooltip: commonChartConfig.tooltip,
    color: ['#E5484D', '#5C87C7'],
    legend: {
      ...commonChartConfig.legend,
      data: ['资产', '负债'],
    },
    grid: commonChartConfig.grid,
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: xAxisData
    },
    yAxis: {
      type: 'value',
      ...commonChartConfig.yAxis
    },
    series: [
      {
        name: '资产',
        type: 'line',
        data: positiveData,
        smooth: true,
        lineStyle: {
          color: '#E5484D',
          width: 2
        },
        itemStyle: {
          color: '#E5484D'
        },
        emphasis: {
          focus: 'series'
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
        name: '负债',
        type: 'line',
        data: negativeData,
        smooth: true,
        lineStyle: {
          color: '#5C87C7',
          width: 2
        },
        itemStyle: {
          color: '#5C87C7'
        },
        emphasis: {
          focus: 'series'
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {offset: 0, color: 'rgba(92, 135, 199, 0.22)'},
              {offset: 1, color: 'rgba(92, 135, 199, 0.02)'}
            ]
          }
        }
      }
    ]
  }
})

// 投资/存款/负债/房贷 各组月度数据
const categoryOverviewRows = computed(() => {
  const stats = timeFilteredMonthlyStats.value

  // 投资分类名集合（按一级分类名匹配）
  const investCategoryNames = new Set(['股市', '基金', '期货'])

  // 计算每个月每个组的金额
  return stats.map(stat => {
    const groups = { 投资: 0, 存款: 0, 负债: 0, 房贷: 0 }
    stat.items.forEach(item => {
      const sub = subcategories.value.find(s => s.id === item.subcategory_id)
      if (!sub) return
      const cat = categories.value.find(c => c.id === sub.category_id)
      if (!cat) return

      // 1. 投资：按一级分类名匹配
      if (investCategoryNames.has(cat.name)) {
        groups.投资 += item.amount
        return
      }

      // 2. 排除公积金
      if (sub.name === '公积金') return

      // 3. 房贷：一级分类为房贷（贷款）
      if (cat.name === '房贷') {
        groups.房贷 += item.amount
        return
      }

      // 4. 负债（不含房贷）：金额为负
      if (item.amount < 0) {
        groups.负债 += item.amount
        return
      }

      // 5. 存款：剩下的正数
      groups.存款 += item.amount
    })
    return groups
  })
})

// 投资/存款/负债/房贷 各项的平均值与最新月变化绝对值
const categoryOverviewStats = computed(() => {
  const rows = categoryOverviewRows.value
  const keys = ['投资', '存款', '负债', '房贷']
  const result = {}

  keys.forEach(key => {
    const values = rows.map(r => r[key])
    const validValues = values.filter(v => v !== 0)

    // 平均值
    const sum = values.reduce((acc, v) => acc + v, 0)
    const avg = validValues.length > 0
      ? parseFloat((sum / validValues.length).toFixed(2))
      : 0

    // 变化绝对值：最新月减去上月
    let change = 0
    if (values.length >= 2) {
      const latest = values[values.length - 1]
      const prev = values[values.length - 2]
      change = parseFloat((latest - prev).toFixed(2))
    }

    result[key] = { avg, change }
  })

  return result
})

// 投资/存款/负债/房贷 三大类对比柱状图（投资+存款叠加，负债+房贷叠加取绝对值）
const categoryOverviewChartOption = computed(() => {
  const stats = timeFilteredMonthlyStats.value
  const xAxisData = stats.map(stat => `${stat.year}-${(stat.month + 1).toString().padStart(2, '0')}`)
  const rows = categoryOverviewRows.value

  return {
    title: {
      ...commonChartConfig.title,
      text: '投资 / 存款 / 负债 / 房贷'
    },
    tooltip: commonChartConfig.tooltip,
    legend: {
      ...commonChartConfig.legend,
      data: ['投资', '存款', '负债', '房贷']
    },
    grid: commonChartConfig.grid,
    xAxis: {
      type: 'category',
      boundaryGap: true,
      data: xAxisData,
      ...commonChartConfig.xAxis
    },
    yAxis: {
      type: 'value',
      ...commonChartConfig.yAxis
    },
    series: [
      {
        name: '投资',
        type: 'bar',
        stack: 'asset',
        data: rows.map(r => parseFloat(r.投资.toFixed(2))),
        itemStyle: { color: '#E5484D' }
      },
      {
        name: '存款',
        type: 'bar',
        stack: 'asset',
        data: rows.map(r => parseFloat(r.存款.toFixed(2))),
        itemStyle: { color: '#F28166' }
      },
      {
        name: '负债',
        type: 'bar',
        stack: 'liability',
        data: rows.map(r => parseFloat(Math.abs(r.负债).toFixed(2))),
        itemStyle: { color: '#0E9F6E' }
      },
      {
        name: '房贷',
        type: 'bar',
        stack: 'liability',
        data: rows.map(r => parseFloat(Math.abs(r.房贷).toFixed(2))),
        itemStyle: { color: '#5C87C7' }
      }
    ]
  }
})

// 当前选中月份的数据
const currentMonthItems = computed(() => {
  if (selectedDate.value) {
    // 有选中月份，直接过滤
    const selected = new Date(selectedDate.value)
    const year = selected.getFullYear()
    const month = selected.getMonth()
    return filteredItems.value.filter(item => {
      const itemDate = new Date(item.record_date)
      return itemDate.getFullYear() === year && itemDate.getMonth() === month
    })
  }

  // 没有选中月份，先尝试当前月份
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const currentMonthData = filteredItems.value.filter(item => {
    const itemDate = new Date(item.record_date)
    return itemDate.getFullYear() === currentYear && itemDate.getMonth() === currentMonth
  })
  if (currentMonthData.length > 0) {
    return currentMonthData
  }

  // 当前月份无数据，取最新月份的数据
  if (filteredItems.value.length === 0) return []
  const latestDate = filteredItems.value.reduce((latest, item) => {
    const d = new Date(item.record_date)
    return d > latest ? d : latest
  }, new Date(0))
  const latestYear = latestDate.getFullYear()
  const latestMonth = latestDate.getMonth()
  return filteredItems.value.filter(item => {
    const itemDate = new Date(item.record_date)
    return itemDate.getFullYear() === latestYear && itemDate.getMonth() === latestMonth
  })
})

// ===== 饼图 tooltip 的上月占比对比（仅增强 tooltip，不改图形结构） =====
// 当前饼图实际展示的月份
const currentMonthKey = computed(() => {
  if (currentMonthItems.value.length > 0) {
    const d = new Date(currentMonthItems.value[0].record_date)
    return { year: d.getFullYear(), month: d.getMonth() }
  }
  if (selectedDate.value) {
    const d = new Date(selectedDate.value)
    return { year: d.getFullYear(), month: d.getMonth() }
  }
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() }
})

// 上月条目：从全量数据取（filteredItems 已被选中月份过滤过），沿用相同分类筛选
const previousMonthItems = computed(() => {
  const { year, month } = currentMonthKey.value
  const prev = new Date(year, month - 1, 1)
  const py = prev.getFullYear()
  const pm = prev.getMonth()
  let result = items.value.filter(item => {
    const d = new Date(item.record_date)
    return d.getFullYear() === py && d.getMonth() === pm
  })
  if (selectedCategory.value) {
    const subIds = subcategories.value
      .filter(s => s.category_id === selectedCategory.value)
      .map(s => s.id)
    result = result.filter(item => subIds.includes(item.subcategory_id))
  }
  if (selectedSubcategory.value) {
    result = result.filter(item => item.subcategory_id === selectedSubcategory.value)
  }
  return result
})

// 上月一级/二级分类金额与占比，口径与当前饼图一致
const previousPieStats = computed(() => {
  const build = (source, positive) => {
    const primary = new Map()
    const secondary = new Map()
    source.forEach(item => {
      const raw = Number(item.amount) || 0
      if (positive ? raw <= 0 : raw >= 0) return
      const value = positive ? raw : Math.abs(raw)
      const sub = subcategories.value.find(s => s.id === item.subcategory_id)
      if (!sub) return
      const cat = categories.value.find(c => c.id === sub.category_id)
      if (!cat) return
      primary.set(cat.name, (primary.get(cat.name) || 0) + value)
      secondary.set(sub.name, (secondary.get(sub.name) || 0) + value)
    })
    const pTotal = Array.from(primary.values()).reduce((sum, v) => sum + v, 0)
    const sTotal = Array.from(secondary.values()).reduce((sum, v) => sum + v, 0)
    const toStats = (map, total) => {
      const result = new Map()
      map.forEach((v, k) => result.set(k, { amount: v, percent: total > 0 ? (v / total) * 100 : 0 }))
      return result
    }
    return { primary: toStats(primary, pTotal), secondary: toStats(secondary, sTotal) }
  }
  return {
    asset: build(previousMonthItems.value, true),
    liability: build(previousMonthItems.value, false)
  }
})

// 标签：本月占比后面跟上月占比，本月占比按涨跌着色（涨绿跌红）
const buildPieLabel = (prevStats, isPrimary) => {
  const level = isPrimary ? 'primary' : 'secondary'
  return {
    ...pieChartCommonConfig.series[isPrimary ? 0 : 1].label,
    formatter: (params) => {
      const prev = prevStats?.[level]?.get(params.name)
      const cur = params.percent
      let pctText
      if (!prev) {
        pctText = `${cur}%`
      } else {
        const change = parseFloat((cur - prev.percent).toFixed(2))
        const style = change > 0 ? 'up' : change < 0 ? 'down' : 'flat'
        pctText = `{${style}|${cur}%} ({prev|${prev.percent.toFixed(1)}%})`
      }
      return isPrimary ? pctText : `${params.name}\n${pctText}`
    },
    rich: {
      up: { color: '#16A34A', fontWeight: 'bold', fontSize: 11 },
      down: { color: '#DC2626', fontWeight: 'bold', fontSize: 11 },
      flat: { color: '#4B5563', fontWeight: 'bold', fontSize: 11 },
      prev: { color: '#9CA3AF', fontSize: 10 }
    }
  }
}

// 悬浮详情：本月金额/占比 + 上月金额/占比 + 变化百分点（涨绿跌红）
const buildPieTooltip = (prevStats) => ({
  ...pieChartCommonConfig.tooltip,
  formatter: (params) => {
    const name = params.name
    const level = params.seriesIndex === 0 ? 'primary' : 'secondary'
    const prev = prevStats?.[level]?.get(name)
    const fmt = n => Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
    let html = `<div style="line-height:1.6"><b>${name}</b><br/>本月 ${fmt(params.value)} 元 · ${params.percent}%`
    if (prev) {
      const change = parseFloat((params.percent - prev.percent).toFixed(2))
      const color = change > 0 ? '#16A34A' : change < 0 ? '#DC2626' : '#fff'
      const arrow = change > 0 ? '↑' : change < 0 ? '↓' : ''
      html += `<br/>上月 ${fmt(prev.amount)} 元 · ${prev.percent.toFixed(2)}%`
      html += `<br/>占比变化 <span style="color:${color}">${change > 0 ? '+' : ''}${change}pct ${arrow}</span>`
    } else {
      html += '<br/>上月 —'
    }
    return html + '</div>'
  }
})

// 资产占比数据 - 嵌套饼图
const assetPieData = computed(() => {
  // 1. 准备基础数据结构
  // 一级分类：名称 -> 总金额
  const primaryCategoryMap = new Map()
  // 二级分类：一级分类名称 -> 二级分类名称 -> 金额
  const secondaryCategoryGroupMap = new Map()

  // 2. 遍历数据，统计一级/二级分类金额
  currentMonthItems.value
      .filter(item => item.amount > 0)
      .forEach(item => {
        const subcategory = subcategories.value.find(s => s.id === item.subcategory_id)
        if (!subcategory) return

        const category = categories.value.find(c => c.id === subcategory.category_id)
        if (!category) return

        // 2.1 统计一级分类金额
        const primaryAmount = primaryCategoryMap.get(category.name) || 0
        primaryCategoryMap.set(category.name, primaryAmount + item.amount)

        // 2.2 按一级分类分组统计二级分类金额
        // 先获取当前一级分类下的二级分类映射（不存在则新建）
        const secondaryMap = secondaryCategoryGroupMap.get(category.name) || new Map()
        // 累加当前二级分类的金额
        const secondaryAmount = secondaryMap.get(subcategory.name) || 0
        secondaryMap.set(subcategory.name, secondaryAmount + item.amount)
        // 把更新后的二级分类映射存回一级分组
        secondaryCategoryGroupMap.set(category.name, secondaryMap)
      })

  // 3. 处理一级分类数据（排序：金额降序）
  const primaryData = Array.from(primaryCategoryMap.entries())
      .map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value)

  // 4. 处理二级分类数据（核心逻辑）
  const secondaryData = []
  // 4.1 按一级分类的排序顺序遍历
  primaryData.forEach(primaryItem => {
    const primaryName = primaryItem.name
    // 4.2 获取当前一级分类下的所有二级分类
    const secondaryMap = secondaryCategoryGroupMap.get(primaryName)
    if (!secondaryMap) return

    // 4.3 二级分类自身排序（金额降序）
    const sortedSecondary = Array.from(secondaryMap.entries())
        .map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }))
        .sort((a, b) => b.value - a.value)

    // 4.4 把排序后的二级分类添加到最终数组
    secondaryData.push(...sortedSecondary)
  })

  return {
    primary: primaryData,
    secondary: secondaryData
  }
})
// 负债占比数据 - 嵌套饼图
const liabilityPieData = computed(() => {
  // 按一级分类和二级分类分组计算负债金额（负数，取绝对值）
  const primaryCategoryMap = new Map()
  const secondaryCategoryMap = new Map()

  // 第一遍遍历：计算一级分类和二级分类金额
  currentMonthItems.value
      .filter(item => item.amount < 0)
      .forEach(item => {
        const subcategoryId = item.subcategory_id
        const subcategory = subcategories.value.find(s => s.id === subcategoryId)
        if (!subcategory) return

        const category = categories.value.find(c => c.id === subcategory.category_id)
        if (!category) return

        // 计算一级分类金额（取绝对值）
        const primaryAmount = primaryCategoryMap.get(category.name) || 0
        primaryCategoryMap.set(category.name, primaryAmount + Math.abs(item.amount))

        // 计算二级分类金额，使用一级分类+二级分类作为键
        const secondaryKey = `${subcategory.name}`
        const secondaryAmount = secondaryCategoryMap.get(secondaryKey) || 0
        secondaryCategoryMap.set(secondaryKey, secondaryAmount + Math.abs(item.amount))
      })

  // 转换为饼图数据格式
  return {
    primary: Array.from(primaryCategoryMap.entries())
        .map(([name, value]) => ({name, value: parseFloat(value.toFixed(2))}))
        .sort((a, b) => b.value - a.value),
    secondary: Array.from(secondaryCategoryMap.entries())
        .map(([name, value]) => ({name, value: parseFloat(value.toFixed(2))}))
        .sort((a, b) => b.value - a.value)
  }
})
// 资产占比饼图配置 - 内环一级（原样），外环二级带上月占比对比
const assetPieOption = computed(() => {
  const stats = previousPieStats.value.asset
  return {
    title: {
      ...pieChartCommonConfig.title,
      text: '资产'
    },
    tooltip: buildPieTooltip(stats),
    legend: pieChartCommonConfig.legend,
    series: [
      {
        ...pieChartCommonConfig.series[0],
        data: assetPieData.value.primary,
      },
      {
        ...pieChartCommonConfig.series[1],
        label: buildPieLabel(stats, false),
        data: assetPieData.value.secondary,
      }
    ]
  }
})

// 负债占比饼图配置 - 内环一级（原样），外环二级带上月占比对比
const liabilityPieOption = computed(() => {
  const stats = previousPieStats.value.liability
  return {
    title: {
      ...pieChartCommonConfig.title,
      text: '负债'
    },
    tooltip: buildPieTooltip(stats),
    legend: pieChartCommonConfig.legend,
    series: [
      {
        ...pieChartCommonConfig.series[0],
        data: liabilityPieData.value.primary,
      },
      {
        ...pieChartCommonConfig.series[1],
        label: buildPieLabel(stats, false),
        data: liabilityPieData.value.secondary,
      }
    ]
  }
})

// 图表点击事件
const handleChartClick = (params) => {
  // message.info(`点击了: ${params.name} - ${params.value}`)
}

// 自定义图表上下限
const applyCustomLimits = () => {
  showCustomLimitsForm.value = false
}

const resetCustomLimits = () => {
  customChartMin.value = null
  customChartMax.value = null
}

// 监听筛选条件变化，重置自定义上下限
watch(
    [selectedCategory, selectedSubcategory, selectedDate, selectedTimeRange],
    () => {
      resetCustomLimits()
    }
)

// 当前操作的条目
const editingItem = ref(null)
const viewingItem = ref(null)
const deletingItem = ref(null)

// 计算属性
const categoryOptions = computed(() => {
  return categories.value.filter(c => c).map(c => ({label: c.name, value: c.id}))
})

const subcategoryOptions = computed(() => {
  if (!selectedCategory.value) {
    return subcategories.value.filter(s => s).map(s => ({label: s.name, value: s.id}))
  }
  return subcategories.value
      .filter(s => s && s.category_id === selectedCategory.value)
      .map(s => ({label: s.name, value: s.id}))
})

// 按月份分组计算
const monthlyStats = computed(() => {
  const monthlyData = new Map()

  filteredItems.value.forEach(item => {
    const recordDate = new Date(item.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()
    const key = `${year}-${month}`

    if (!monthlyData.has(key)) {
      monthlyData.set(key, {amount: 0, count: 0, items: []})
    }

    const monthData = monthlyData.get(key)
    monthData.amount += item.amount
    monthData.count += 1
    monthData.items.push(item)
    monthData.year = year
    monthData.month = month
  })

  // 转换为数组并按日期排序
  return Array.from(monthlyData.entries())
      .map(([key, data]) => ({...data, key}))
      .sort((a, b) => {
        const [yearA, monthA] = a.key.split('-').map(Number)
        const [yearB, monthB] = b.key.split('-').map(Number)
        if (yearA !== yearB) return yearA - yearB
        return monthA - monthB
      })
})

// 计算增长、同比、环比
const calculateGrowthStats = (currentAmount, currentKey, monthlyStats) => {
  const [currentYear, currentMonth] = currentKey.split('-').map(Number)

  // 计算环比：与上月比较
  const previousMonthKey = currentMonth === 0
      ? `${currentYear - 1}-${11}`
      : `${currentYear}-${currentMonth - 1}`
  const previousMonthData = monthlyStats.find(stat => stat.key === previousMonthKey)
  const previousAmount = previousMonthData?.amount || 0

  const growth = currentAmount - previousAmount
  const growthRate = previousAmount === 0 ? 0 : ((growth / Math.abs(previousAmount)) * 100).toFixed(2)

  // 计算同比：与去年同月比较
  const sameMonthLastYearKey = `${currentYear - 1}-${currentMonth}`
  const sameMonthLastYearData = monthlyStats.find(stat => stat.key === sameMonthLastYearKey)
  const sameMonthLastYearAmount = sameMonthLastYearData?.amount || 0

  const yoyGrowth = currentAmount - sameMonthLastYearAmount
  const yoyGrowthRate = sameMonthLastYearAmount === 0 ? 0 : ((yoyGrowth / Math.abs(sameMonthLastYearAmount)) * 100).toFixed(2)

  return {
    growth: parseFloat(growth.toFixed(2)),
    growthRate: parseFloat(growthRate),
    yoyGrowth: parseFloat(yoyGrowth.toFixed(2)),
    yoyGrowthRate: parseFloat(yoyGrowthRate)
  }
}

// 统计信息
const totalAmount = computed(() => {
  return filteredItems.value.reduce((sum, item) => sum + item.amount, 0).toFixed(2)
})

// 计算广义金额和可支配金额
const calculateBroadAndDisposableAmount = (items) => {
  // 广义金额：所有金额之和
  const broadAmount = items.reduce((sum, item) => sum + item.amount, 0)

  // 计算可支配金额：广义金额减去一级分类为房贷的金额
  const nonDisposableAmount = items.reduce((sum, item) => {
    // 查找二级分类
    const subcategory = subcategories.value.find(s => s.id === item.subcategory_id)
    if (!subcategory) return sum

    // 查找一级分类
    const category = categories.value.find(c => c.id === subcategory.category_id)
    if (!category) return sum

    // 检查是否为房贷一级分类
    if (category.name === '房贷') {
      return sum + item.amount
    }

    return sum
  }, 0)

  const disposableAmount = broadAmount - nonDisposableAmount

  return {
    broadAmount: parseFloat(broadAmount.toFixed(2)),
    disposableAmount: parseFloat(disposableAmount.toFixed(2))
  }
}

const latestMonthStats = computed(() => {
  if (monthlyStats.value.length === 0) {
    return {
      currentAmount: 0,
      broadAmount: 0,
      disposableAmount: 0,
      growth: 0,
      growthRate: 0,
      yoyGrowth: 0,
      yoyGrowthRate: 0,
      broadGrowth: 0,
      broadGrowthRate: 0,
      broadYoyGrowth: 0,
      broadYoyGrowthRate: 0,
      disposableGrowth: 0,
      disposableGrowthRate: 0,
      disposableYoyGrowth: 0,
      disposableYoyGrowthRate: 0
    }
  }

  // 获取最新月份数据（如果选择了月份，则为选择的月份）
  const latestStat = monthlyStats.value[monthlyStats.value.length - 1]
  const currentAmount = latestStat.amount

  // 计算广义金额和可支配金额
  const {broadAmount, disposableAmount} = calculateBroadAndDisposableAmount(latestStat.items)

  // 计算金额的增长统计
  const amountGrowthStats = calculateGrowthStats(currentAmount, latestStat.key, monthlyStats.value)

  // 计算广义金额的增长统计
  const broadGrowthStats = calculateGrowthStats(broadAmount, latestStat.key,
      monthlyStats.value.map(stat => ({
        ...stat,
        amount: calculateBroadAndDisposableAmount(stat.items).broadAmount
      }))
  )

  // 计算可支配金额的增长统计
  const disposableGrowthStats = calculateGrowthStats(disposableAmount, latestStat.key,
      monthlyStats.value.map(stat => ({
        ...stat,
        amount: calculateBroadAndDisposableAmount(stat.items).disposableAmount
      }))
  )

  return {
    currentAmount,
    broadAmount,
    disposableAmount,
    ...amountGrowthStats,
    broadGrowth: broadGrowthStats.growth,
    broadGrowthRate: broadGrowthStats.growthRate,
    broadYoyGrowth: broadGrowthStats.yoyGrowth,
    broadYoyGrowthRate: broadGrowthStats.yoyGrowthRate,
    disposableGrowth: disposableGrowthStats.growth,
    disposableGrowthRate: disposableGrowthStats.growthRate,
    disposableYoyGrowth: disposableGrowthStats.yoyGrowth,
    disposableYoyGrowthRate: disposableGrowthStats.yoyGrowthRate
  }
})

// 异常波动提醒：环比变化超过阈值时提示核对
const anomalyAlerts = computed(() => {
  const alerts = []
  const stats = latestMonthStats.value
  const check = (label, rate) => {
    if (rate === null || rate === undefined || !isFinite(rate)) return
    if (Math.abs(rate) < 20) return
    alerts.push({
      label,
      rate,
      type: rate > 0 ? 'up' : 'down',
      message: `${label}环比${rate > 0 ? '增长' : '下降'} ${Math.abs(rate).toFixed(1)}%，建议核对本月数据`
    })
  }
  check('广义金额', stats.broadGrowthRate)
  check('可支配金额', stats.disposableGrowthRate)
  return alerts
})

// 按日期分组的统计数据（广义金额和可支配金额）
const dateGroupedStats = computed(() => {
  // 按日期分组
  const dateMap = new Map()

  filteredItems.value.forEach(item => {
    const recordDate = new Date(item.record_date)
    const dateKey = recordDate.toISOString().split('T')[0] // YYYY-MM-DD

    if (!dateMap.has(dateKey)) {
      dateMap.set(dateKey, {
        date: dateKey,
        items: []
      })
    }

    dateMap.get(dateKey).items.push(item)
  })

  // 计算基本统计数据
  const basicStats = Array.from(dateMap.values()).map(stat => {
    // 广义金额：当日所有金额之和
    const broadAmount = stat.items.reduce((sum, item) => sum + item.amount, 0)

    // 计算可支配金额：广义金额减去一级分类为房贷的金额
    const nonDisposableAmount = stat.items.reduce((sum, item) => {
      // 查找二级分类
      const subcategory = subcategories.value.find(s => s.id === item.subcategory_id)
      if (!subcategory) return sum

      // 查找一级分类
      const category = categories.value.find(c => c.id === subcategory.category_id)
      if (!category) return sum

      // 检查是否为房贷一级分类
      if (category.name === '房贷') {
        return sum + item.amount
      }

      return sum
    }, 0)

    const disposableAmount = broadAmount - nonDisposableAmount

    return {
      date: stat.date,
      broadAmount: parseFloat(broadAmount.toFixed(2)),
      disposableAmount: parseFloat(disposableAmount.toFixed(2))
    }
  }).sort((a, b) => new Date(a.date) - new Date(b.date)) // 先按日期正序排列，方便计算指标

  // 按月份分组统计，用于同比计算
  const monthStatsMap = new Map()
  basicStats.forEach(stat => {
    const currentDate = new Date(stat.date)
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const monthKey = `${year}-${month}`

    if (!monthStatsMap.has(monthKey)) {
      monthStatsMap.set(monthKey, {
        broadAmount: 0,
        disposableAmount: 0
      })
    }

    const monthStat = monthStatsMap.get(monthKey)
    monthStat.broadAmount += stat.broadAmount
    monthStat.disposableAmount += stat.disposableAmount
  })

  // 计算增长、环比、同比指标
  return basicStats.map((stat, index) => {
    const currentDate = new Date(stat.date)
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    // 广义金额指标
    // 1. 增长（与前一天比较）
    const prevBroadAmount = index > 0 ? basicStats[index - 1].broadAmount : 0
    const broadGrowth = stat.broadAmount - prevBroadAmount
    const broadGrowthRate = prevBroadAmount === 0 ? 0 : ((broadGrowth / Math.abs(prevBroadAmount)) * 100)

    // 2. 同比（与去年同月比较）
    const sameMonthLastYearKey = `${year - 1}-${month}`
    const sameMonthLastYearStat = monthStatsMap.get(sameMonthLastYearKey)
    const sameMonthLastYearBroadAmount = sameMonthLastYearStat?.broadAmount || 0
    const broadYoyGrowth = stat.broadAmount - sameMonthLastYearBroadAmount
    const broadYoyGrowthRate = sameMonthLastYearBroadAmount === 0 ? 0 : ((broadYoyGrowth / Math.abs(sameMonthLastYearBroadAmount)) * 100)

    // 可支配金额指标
    // 1. 增长（与前一天比较）
    const prevDisposableAmount = index > 0 ? basicStats[index - 1].disposableAmount : 0
    const disposableGrowth = stat.disposableAmount - prevDisposableAmount
    const disposableGrowthRate = prevDisposableAmount === 0 ? 0 : ((disposableGrowth / Math.abs(prevDisposableAmount)) * 100)

    // 2. 同比（与去年同月比较）
    const sameMonthLastYearDisposableAmount = sameMonthLastYearStat?.disposableAmount || 0
    const disposableYoyGrowth = stat.disposableAmount - sameMonthLastYearDisposableAmount
    const disposableYoyGrowthRate = sameMonthLastYearDisposableAmount === 0 ? 0 : ((disposableYoyGrowth / Math.abs(sameMonthLastYearDisposableAmount)) * 100)

    return {
      ...stat,
      // 广义金额指标
      broadGrowth: parseFloat(broadGrowth.toFixed(2)),
      broadGrowthRate: parseFloat(broadGrowthRate.toFixed(2)),
      broadYoyGrowth: parseFloat(broadYoyGrowth.toFixed(2)),
      broadYoyGrowthRate: parseFloat(broadYoyGrowthRate.toFixed(2)),
      // 可支配金额指标
      disposableGrowth: parseFloat(disposableGrowth.toFixed(2)),
      disposableGrowthRate: parseFloat(disposableGrowthRate.toFixed(2)),
      disposableYoyGrowth: parseFloat(disposableYoyGrowth.toFixed(2)),
      disposableYoyGrowthRate: parseFloat(disposableYoyGrowthRate.toFixed(2)),
      hasYoy: !!sameMonthLastYearStat
    }
  }).sort((a, b) => new Date(b.date) - new Date(a.date)) // 最终按日期倒序排列
})

// 新增表格列配置
const statsColumns = [
  {
    title: '日期',
    key: 'date',
    minWidth: labelWidth,
    render(row) {
      return new Date(row.date).toLocaleDateString()
    }
  },
  {
    title: '广义金额',
    key: 'broadGroup',
    children: [
      {
        title: '金额',
        key: 'broadAmount',
        minWidth: valueWidth,
        render(row) {
          const isPositive = row.broadAmount >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.broadAmount > 0 ? '+' : row.broadAmount < 0 ? '−' : ''}${Math.abs(row.broadAmount).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`)
        }
      },
      {
        title: '增长',
        key: 'broadGrowth',
        minWidth: valueWidth,
        render(row) {
          const isPositive = row.broadGrowth >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.broadGrowth > 0 ? '+' : row.broadGrowth < 0 ? '−' : ''}${Math.abs(row.broadGrowth).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`)
        }
      },
      {
        title: '环比',
        key: 'broadGrowthRate',
        minWidth: percentWidth,
        render(row) {
          const isPositive = row.broadGrowthRate >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.broadGrowthRate > 0 ? '+' : row.broadGrowthRate < 0 ? '−' : ''}${Math.abs(row.broadGrowthRate).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}%`)
        }
      },
      {
        title: '同比',
        key: 'broadYoyGrowthRate',
        minWidth: percentWidth,
        render(row) {
          if (!row.hasYoy) return h('span', '-')
          const isPositive = row.broadYoyGrowthRate >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.broadYoyGrowthRate > 0 ? '+' : row.broadYoyGrowthRate < 0 ? '−' : ''}${Math.abs(row.broadYoyGrowthRate).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}%`)
        }
      }
    ]
  },
  {
    title: '可支配金额',
    key: 'disposableGroup',
    children: [
      {
        title: '金额',
        key: 'disposableAmount',
        minWidth: valueWidth,
        render(row) {
          const isPositive = row.disposableAmount >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.disposableAmount > 0 ? '+' : row.disposableAmount < 0 ? '−' : ''}${Math.abs(row.disposableAmount).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`)
        }
      },
      {
        title: '增长',
        key: 'disposableGrowth',
        minWidth: valueWidth,
        render(row) {
          const isPositive = row.disposableGrowth >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.disposableGrowth > 0 ? '+' : row.disposableGrowth < 0 ? '−' : ''}${Math.abs(row.disposableGrowth).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`)
        }
      },
      {
        title: '环比',
        key: 'disposableGrowthRate',
        minWidth: percentWidth,
        render(row) {
          const isPositive = row.disposableGrowthRate >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.disposableGrowthRate > 0 ? '+' : row.disposableGrowthRate < 0 ? '−' : ''}${Math.abs(row.disposableGrowthRate).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}%`)
        }
      },
      {
        title: '同比',
        key: 'disposableYoyGrowthRate',
        minWidth: percentWidth,
        render(row) {
          if (!row.hasYoy) return h('span', '-')
          const isPositive = row.disposableYoyGrowthRate >= 0
          return h('div', {
            style: {
              color: isPositive ? '#E5484D' : '#0E9F6E'
            }
          }, `${row.disposableYoyGrowthRate > 0 ? '+' : row.disposableYoyGrowthRate < 0 ? '−' : ''}${Math.abs(row.disposableYoyGrowthRate).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}%`)
        }
      }
    ]
  }
]

// 根据时间范围筛选
const filterByTimeRange = (items, timeRange) => {
  const now = new Date()
  const currentYear = now.getFullYear()

  return items.filter(item => {
    const itemDate = new Date(item.record_date)
    const itemYear = itemDate.getFullYear()

    switch (timeRange) {
      case 'this_year':
        return itemYear === currentYear
      case 'last_year':
        return itemYear === currentYear - 1
      case 'last_12_months':
        const oneYearAgo = new Date()
        oneYearAgo.setFullYear(now.getFullYear() - 1)
        return itemDate >= oneYearAgo
      case 'last_3_years':
        return itemYear >= currentYear - 3 && itemYear < currentYear
      case 'last_36_months':
        const threeYearsAgo = new Date()
        threeYearsAgo.setFullYear(now.getFullYear() - 3)
        return itemDate >= threeYearsAgo
      case 'all':
      default:
        return true
    }
  })
}

// 筛选后的条目
const filteredItems = computed(() => {
  let result = [...items.value]

  // 按一级分类筛选
  if (selectedCategory.value) {
    const categorySubcategories = subcategories.value
        .filter(s => s.category_id === selectedCategory.value)
        .map(s => s.id)
    result = result.filter(item => categorySubcategories.includes(item.subcategory_id))
  }

  // 按二级分类筛选
  if (selectedSubcategory.value) {
    result = result.filter(item => item.subcategory_id === selectedSubcategory.value)
  }

  // 按月份筛选
  if (selectedDate.value) {
    const date = new Date(selectedDate.value)
    const year = date.getFullYear()
    const month = date.getMonth()
    result = result.filter(item => {
      const itemDate = new Date(item.record_date)
      return itemDate.getFullYear() === year && itemDate.getMonth() === month
    })
  }

  // 按时间范围筛选
  result = filterByTimeRange(result, selectedTimeRange.value)

  // 按日期降序排序
  return result.sort((a, b) => new Date(b.record_date) - new Date(a.record_date))
})

// 计算带有增长统计的条目
const itemsWithGrowthStats = computed(() => {
  // 获取所有条目，按日期降序排序
  const allItems = [...items.value].sort((a, b) => new Date(b.record_date) - new Date(a.record_date))

  // 创建一个映射，按二级分类分组所有条目
  const itemsBySubcategory = new Map()
  allItems.forEach(item => {
    if (!itemsBySubcategory.has(item.subcategory_id)) {
      itemsBySubcategory.set(item.subcategory_id, [])
    }
    itemsBySubcategory.get(item.subcategory_id).push(item)
  })

  // 创建一个映射，存储每个二级分类下每个月份的最新记录（用于同比计算）
  const monthlyLatestBySubcategory = new Map()
  allItems.forEach(item => {
    const recordDate = new Date(item.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()
    const subcategoryKey = item.subcategory_id
    const monthKey = `${year}-${month}`

    if (!monthlyLatestBySubcategory.has(subcategoryKey)) {
      monthlyLatestBySubcategory.set(subcategoryKey, new Map())
    }

    const subcategoryMonthlyMap = monthlyLatestBySubcategory.get(subcategoryKey)
    if (!subcategoryMonthlyMap.has(monthKey)) {
      subcategoryMonthlyMap.set(monthKey, item)
    }
  })

  return filteredItems.value.map(item => {
    const recordDate = new Date(item.record_date)
    const year = recordDate.getFullYear()
    const month = recordDate.getMonth()
    const subcategoryId = item.subcategory_id

    // 获取同一二级分类下的所有条目
    const sameSubcategoryItems = itemsBySubcategory.get(subcategoryId) || []

    // 查找当前条目的上一条记录（同一二级分类，按日期排序）
    const currentIndex = sameSubcategoryItems.findIndex(i => i.id === item.id)
    const previousItem = currentIndex < sameSubcategoryItems.length - 1 ? sameSubcategoryItems[currentIndex + 1] : null

    // 计算增长和环比（与上一条记录比较）
    let growth = 0
    let growthRate = 0

    if (previousItem) {
      growth = item.amount - previousItem.amount
      growthRate = previousItem.amount === 0 ? 0 : ((growth / Math.abs(previousItem.amount)) * 100).toFixed(2)
    }

    // 计算同比（与去年同月最新记录比较）
    let yoyGrowth = 0
    let yoyGrowthRate = 0

    const sameMonthLastYearKey = `${year - 1}-${month}`
    const subcategoryMonthlyMap = monthlyLatestBySubcategory.get(subcategoryId)
    const sameMonthLastYearItem = subcategoryMonthlyMap?.get(sameMonthLastYearKey)

    if (sameMonthLastYearItem) {
      yoyGrowth = item.amount - sameMonthLastYearItem.amount
      yoyGrowthRate = sameMonthLastYearItem.amount === 0 ? 0 : ((yoyGrowth / Math.abs(sameMonthLastYearItem.amount)) * 100).toFixed(2)
    }

    return {
      ...item,
      growth: parseFloat(growth.toFixed(2)),
      growthRate: parseFloat(growthRate),
      yoyGrowth: parseFloat(yoyGrowth.toFixed(2)),
      yoyGrowthRate: parseFloat(yoyGrowthRate),
      hasYoy: !!sameMonthLastYearItem
    }
  })
})

// 表格列配置
const columns = [
  {
    title: '一级分类',
    key: 'category',
    minWidth: labelWidth,
    render(row) {
      const subcategory = subcategories.value.find(s => s.id === row.subcategory_id)
      if (!subcategory) return ''
      const category = categories.value.find(c => c.id === subcategory.category_id)
      return category?.name || ''
    }
  },
  {
    title: '二级分类',
    key: 'subcategory',
    minWidth: labelWidth,
    render(row) {
      const subcategory = subcategories.value.find(s => s.id === row.subcategory_id)
      return subcategory?.name || ''
    }
  },
  {
    title: '金额',
    key: 'amount',
    minWidth: valueWidth,
    render(row) {
      const isPositive = row.amount >= 0
      const prefix = row.amount > 0 ? '+' : ''
      return h('span', {
        style: {
          color: isPositive ? '#E5484D' : '#0E9F6E',
          fontVariantNumeric: 'tabular-nums'
        }
      }, `${prefix}${Math.abs(row.amount).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}元`)
    }
  },
  {
    title: '记录日期',
    key: 'record_date',
    minWidth: labelWidth,
    render(row) {
      return new Date(row.record_date).toLocaleDateString()
    }
  },
  {
    title: '增长',
    key: 'growth',
    minWidth: valueWidth,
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
    key: 'growthRate',
    width:  percentWidth,
    render(row) {
      const value = parseFloat(row.growthRate || 0)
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
    key: 'yoyGrowthRate',
    width:  percentWidth,
    render(row) {
      if (!row.hasYoy) return h('span', '-')
      const value = parseFloat(row.yoyGrowthRate || 0)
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
    minWidth: labelWidth,
    render(row) {
      return h('div', {class: 'actions-cell'}, [
        // 查看图标按钮
        h('div', {
          class: 'icon-btn icon-btn-primary',
          onClick: () => handleViewItem(row),
          title: '查看记录'
        }, [
          h(NIcon, {size: 18}, {default: () => h(EyeOutline)})
        ]),
        // 编辑图标按钮
        h('div', {
          class: 'icon-btn icon-btn-info',
          onClick: () => handleEditItem(row),
          title: '编辑记录'
        }, [
          h(NIcon, {size: 18}, {default: () => h(CreateOutline)})
        ]),
        // 删除图标按钮
        h('div', {
          class: 'icon-btn icon-btn-error',
          onClick: () => handleDeleteItem(row),
          title: '删除记录'
        }, [
          h(NIcon, {size: 18}, {default: () => h(TrashOutline)})
        ])
      ])
    }
  }
]

// 方法
const loadData = async () => {
  loading.value = true
  try {
    // 加载一级分类
    const {data: categoriesData} = await supabase
        .from('balance_categories')
        .select('*')
        .order('created_at', {ascending: true})
    categories.value = categoriesData || []

    // 加载二级分类
    const {data: subcategoriesData} = await supabase
        .from('balance_subcategories')
        .select('*')
        .order('created_at', {ascending: true})
    subcategories.value = subcategoriesData || []

    // 加载资金条目
    const {data: itemsData} = await supabase
        .from('balance_items')
        .select('*')
        .order('record_date', {ascending: false})
    items.value = itemsData || []

    //message.success('数据加载成功')
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('数据加载失败')
  } finally {
    loading.value = false
  }
}

const refreshData = () => {
  loadData()
}

// 批量导入相关方法
const triggerFileInput = () => fileInputRef.value?.click()

const handleFileChange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  try {
    await handleBatchImport(file)
  } finally {
    // 读取完成后再清空，避免部分浏览器在解析前清空 value 导致 File 读取不回调
    e.target.value = ''
  }
}

const handleBatchImport = async (file) => {
  let watchdog
  try {
    importing.value = true
    importResult.value = null
    message.loading('解析文件中...', {duration: 2000})

    // 兜底：任何一步长期无响应都结束"解析中"状态，避免界面永久卡住
    watchdog = setTimeout(() => {
      if (importing.value) {
        importing.value = false
        importResult.value = {success: false, message: '导入超时，请刷新页面后重试'}
        message.error('导入超时，请刷新页面后重试')
        console.error('[导入] 流程超时，最后一步未返回')
      }
    }, 60000)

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

    // 1. 提取所有分类，统一创建不存在的分类
    const {primaryCategoriesMap, secondaryCategoriesMap} = await extractAndCreateCategories(records)

    // 2. 验证记录，使用已创建的分类ID
    const { valid: validRecords, badRows, duplicates } = await validateRecordsWithCategories(
      records, primaryCategoriesMap, secondaryCategoriesMap
    )

    // 3. 批量插入记录
    await batchInsertRecords(validRecords)
    await loadData()

    importResult.value = {
      success: true,
      message: `成功导入 ${validRecords.length} 条记录`,
      badRows,
      duplicates
    }
    if (badRows.length || duplicates.length) {
      message.warning(`导入完成：跳过 ${badRows.length} 行错误、${duplicates.length} 行重复`)
    } else {
      message.success(`导入成功：${validRecords.length} 条`)
    }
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
    clearTimeout(watchdog)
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
  const headers = lines[0].split(',').map(h => h.trim())
  return lines.slice(1).map((line, i) => {
    const values = line.split(',').map(v => v.trim())
    const record = {}
    headers.forEach((h, j) => record[h] = values[j] || '')
    return record
  })
}

// 创建分类的辅助函数
const createPrimaryCategory = async (name) => {
  try {
    const {data, error} = await supabase
        .from('balance_categories')
        .insert({
          name: name,
          description: `${name}分类（自动创建）`
        })
        .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('创建一级分类失败:', error)
    throw error
  }
}

const createSecondaryCategory = async (name, categoryId) => {
  try {
    const {data: {user}} = await supabase.auth.getUser()
    if (!user) throw new Error('请先登录')

    const {data, error} = await supabase
        .from('balance_subcategories')
        .insert({
          user_id: user.id,
          category_id: categoryId,
          name: name,
          description: `${name}子分类（自动创建）`
        })
        .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('创建二级分类失败:', error)
    throw error
  }
}

const parseExcel = async (file) => {
  // 用 file.arrayBuffer() 替代 FileReader，避免部分浏览器下 onload 不触发导致永久等待
  const buffer = await file.arrayBuffer()
  try {
    const workbook = XLSX.read(new Uint8Array(buffer), {type: 'array'})
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const json = XLSX.utils.sheet_to_json(worksheet)
    return json
  } catch (error) {
    console.error('[导入] Excel 解析异常:', error)
    throw new Error('Excel解析失败: ' + error.message)
  }
}

// 提取并创建分类的函数
const extractAndCreateCategories = async (records) => {
  // 使用Map存储分类，避免重复创建
  const primaryCategoriesSet = new Set()
  const secondaryCategoriesMap = new Map() // key: 一级分类名称|二级分类名称, value: 二级分类名称

  // 1. 提取所有分类组合
  for (const record of records) {
    let primaryCategoryName = (record['一级分类'] || '').toString().trim()
    const secondaryCategoryName = (record['二级分类'] || '').toString().trim()

    if (!secondaryCategoryName) continue // 二级为空，跳过（后续验证会报错）

    // 一级分类为空时，从现有二级分类中推断一级分类
    if (!primaryCategoryName) {
      const matchingSubs = subcategories.value.filter(s => s && s.name === secondaryCategoryName)
      if (matchingSubs.length === 1) {
        const existingPrimary = categories.value.find(c => c && c.id === matchingSubs[0].category_id)
        if (existingPrimary) {
          primaryCategoryName = existingPrimary.name
        }
      } else if (matchingSubs.length > 1) {
        throw new Error(`二级分类"${secondaryCategoryName}"存在于多个一级分类下，请在文件中明确填写一级分类`)
      }
      if (!primaryCategoryName) {
        throw new Error(`二级分类"${secondaryCategoryName}"找不到对应的一级分类，请先在分类管理中新建一级分类，再重新导入`)
      }
    }

    primaryCategoriesSet.add(primaryCategoryName)
    // 使用一级分类+二级分类作为唯一键，确保不同一级分类下的同名二级分类可以共存
    const comboKey = `${primaryCategoryName}|${secondaryCategoryName}`
    secondaryCategoriesMap.set(comboKey, {primaryCategoryName, secondaryCategoryName})
  }

  // 2. 创建不存在的一级分类
  message.info(`开始处理一级分类，共 ${primaryCategoriesSet.size} 个...`)
  for (const name of primaryCategoriesSet) {
    // 检查是否已存在
    const exists = categories.value.filter(c => c).some(c => c.name === name)
    if (!exists) {
      try {
        // 自动创建一级分类
        await createPrimaryCategory(name)
        message.info(`自动创建了一级分类 "${name}"`)
      } catch (error) {
        console.error(`创建一级分类失败：${error.message}`)
        throw error
      }
    }
  }

  // 3. 重新查询所有一级分类
  message.info('重新加载一级分类数据...')
  const {data: categoriesData} = await supabase
      .from('balance_categories')
      .select('*')
      .order('created_at', {ascending: true})
  categories.value = categoriesData || []

  // 4. 创建不存在的二级分类
  message.info(`开始处理二级分类，共 ${secondaryCategoriesMap.size} 个...`)
  for (const [comboKey, {primaryCategoryName, secondaryCategoryName}] of secondaryCategoriesMap) {
    // 查找对应的一级分类ID
    const primaryCategory = categories.value.filter(c => c).find(c => c.name === primaryCategoryName)
    if (!primaryCategory || !primaryCategory.id) {
      throw new Error(`无法获取一级分类"${primaryCategoryName}"的ID`)
    }

    // 检查二级分类是否已存在
    const exists = subcategories.value.filter(s => s).some(s =>
        s.name === secondaryCategoryName && s.category_id === primaryCategory.id
    )

    if (!exists) {
      try {
        // 自动创建二级分类
        await createSecondaryCategory(secondaryCategoryName, primaryCategory.id)
        message.info(`自动创建了二级分类 "${secondaryCategoryName}"`)
      } catch (error) {
        console.error(`创建二级分类失败：${error.message}`)
        throw error
      }
    }
  }

  // 5. 重新查询所有二级分类
  message.info('重新加载二级分类数据...')
  const {data: subcategoriesData} = await supabase
      .from('balance_subcategories')
      .select('*')
      .order('created_at', {ascending: true})
  subcategories.value = subcategoriesData || []

  // 6. 构建分类映射
  const finalPrimaryCategoriesMap = new Map()
  for (const category of categories.value) {
    if (category && category.name && category.id) {
      finalPrimaryCategoriesMap.set(category.name, category.id)
    }
  }

  const finalSecondaryCategoriesMap = new Map()
  for (const subcategory of subcategories.value) {
    if (subcategory && subcategory.name && subcategory.id && subcategory.category_id) {
      // 找到对应的一级分类名称
      const primaryCategory = categories.value.find(c => c && c.id === subcategory.category_id)
      if (primaryCategory && primaryCategory.name) {
        const comboKey = `${primaryCategory.name}|${subcategory.name}`
        finalSecondaryCategoriesMap.set(comboKey, subcategory.id)
      }
    }
  }

  return {primaryCategoriesMap: finalPrimaryCategoriesMap, secondaryCategoriesMap: finalSecondaryCategoriesMap}
}

// 使用预创建的分类验证记录
const validateRecordsWithCategories = async (records, primaryCategoriesMap, secondaryCategoriesMap) => {
  const valid = []
  const badRows = []
  const duplicates = []
  const seen = new Set()

  // 与库内已有记录比对，避免重复导入
  const existingKeys = new Set(items.value.map(item => {
    const sub = subcategories.value.find(s => s.id === item.subcategory_id)
    const cat = sub ? categories.value.find(c => c.id === sub.category_id) : null
    return [item.record_date, Number(item.amount), cat?.name || '', sub?.name || '', (item.description || '').trim()].join('|')
  }))

  for (let i = 0; i < records.length; i++) {
    const record = records[i]
    const errors = []
    const rowNum = i + 2

    // 1. 提取数据（只支持中文列名），缺失字段不应导致崩溃
    const amount = parseFloat((record['金额'] ?? '').toString().trim())
    let recordDate = record['记录日期']
    const description = (record['描述'] || '').toString().trim()
    let primaryCategoryName = (record['一级分类'] || '').toString().trim()
    const secondaryCategoryName = (record['二级分类'] || '').toString().trim()

    if (isNaN(amount)) errors.push('金额必须是数字')

    if (!secondaryCategoryName) {
      errors.push('二级分类不能为空')
    } else if (!primaryCategoryName) {
      const matchingSubs = subcategories.value.filter(s => s && s.name === secondaryCategoryName)
      if (matchingSubs.length === 1) {
        const existingPrimary = categories.value.find(c => c && c.id === matchingSubs[0].category_id)
        if (existingPrimary) primaryCategoryName = existingPrimary.name
      } else if (matchingSubs.length > 1) {
        errors.push(`二级分类"${secondaryCategoryName}"存在于多个一级分类下，请明确填写一级分类`)
      }
      if (!primaryCategoryName) {
        errors.push(`二级分类"${secondaryCategoryName}"找不到对应一级分类`)
      }
    }

    let subcategoryId = null
    if (primaryCategoryName && secondaryCategoryName) {
      subcategoryId = secondaryCategoriesMap.get(`${primaryCategoryName}|${secondaryCategoryName}`)
      if (!subcategoryId) errors.push('分类映射失败')
    }

    // 2. 日期：Excel 序列号 / 字符串，统一用本地日期
    if (typeof recordDate === 'number') {
      try {
        recordDate = XLSX.SSF.format('yyyy-mm-dd', recordDate)
      } catch {
        errors.push('日期转换失败')
      }
    } else {
      recordDate = (recordDate ?? '').toString().trim()
      if (recordDate) {
        const parsed = new Date(recordDate)
        if (!isNaN(parsed.getTime())) recordDate = toDateString(parsed)
      }
    }
    if (!recordDate || isNaN(Date.parse(recordDate))) {
      errors.push('日期格式无效，请使用 YYYY-MM-DD')
    }

    if (errors.length > 0) {
      badRows.push({ row: rowNum, reason: errors.join('；') })
      continue
    }

    // 3. 查重：文件内重复 + 与库内已有记录重复
    const key = [recordDate, amount, primaryCategoryName, secondaryCategoryName, description].join('|')
    if (seen.has(key) || existingKeys.has(key)) {
      duplicates.push({ row: rowNum, reason: seen.has(key) ? '文件内重复' : '与现有记录重复' })
      continue
    }
    seen.add(key)

    valid.push({
      amount,
      subcategory_id: subcategoryId,
      record_date: recordDate,
      description
    })
  }

  if (valid.length === 0) {
    throw new Error(`无有效记录：${badRows.length} 行错误、${duplicates.length} 行重复`)
  }

  return { valid, badRows, duplicates }
}

// 保留原validateRecords函数，以便向后兼容
const validateRecords = validateRecordsWithCategories

const batchInsertRecords = async (records) => {
  const {data: {user}, error: authError} = await supabase.auth.getUser()
  if (authError || !user) throw new Error('请先登录')

  const recordsWithUserId = records.map(r => ({
    ...r,
    user_id: user.id,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }))

  const batchSize = 50
  for (let i = 0; i < recordsWithUserId.length; i += batchSize) {
    const batch = recordsWithUserId.slice(i, i + batchSize)
    const startRow = i + 2 // 记录从第2行开始（第1行是标题）
    const endRow = Math.min(i + batchSize + 1, records.length + 1)

    try {
      const {error} = await supabase.from('balance_items').insert(batch)
      if (error) {
        throw new Error(`第${startRow}行至第${endRow}行导入失败: ${error.message}`)
      }
    } catch (error) {
      // 增强错误信息，包含行号范围
      if (!error.message.includes('行')) {
        throw new Error(`第${startRow}行至第${endRow}行导入失败: ${error.message}`)
      }
      throw error
    }
  }
}

const downloadTemplate = () => {
  // 创建简洁的模板数据，参照月薪模块
  const templateData = [
    {
      "一级分类": "收入",
      "二级分类": "工资",
      "金额": 5000.00,
      "记录日期": "2025-12-01",
      "描述": "12月工资收入"
    },
    {
      "一级分类": "支出",
      "二级分类": "日常消费",
      "金额": -2000.00,
      "记录日期": "2025-12-05",
      "描述": "购买生活用品"
    }
  ]

  // 创建工作簿和单个工作表
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(templateData)

  // 添加工作表到工作簿
  XLSX.utils.book_append_sheet(wb, ws, '资金记录模板')

  // 下载文件
  XLSX.writeFile(wb, '资金记录导入模板.xlsx')

  // 显示成功消息
  message.success('模板下载成功')
}

const handleCategoryChange = (value) => {
  selectedCategory.value = value
  selectedSubcategory.value = null
}

const applyFilters = () => {
  // 筛选逻辑已在computed属性中实现
}

const resetFilters = () => {
  selectedCategory.value = null
  selectedSubcategory.value = null
  selectedDate.value = null
  selectedTimeRange.value = 'all'
}

// 实时筛选：当筛选条件变化时，自动应用筛选
watch(
    [selectedCategory, selectedSubcategory, selectedDate, selectedTimeRange],
    () => {
      // 筛选逻辑已在computed属性中实现，这里可以添加额外的逻辑
    }
)

const formatLocalDate = (value) => {
  const date = new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const handleAddItem = async (formData) => {
  try {
    const recordDate = formatLocalDate(formData.record_date)
    const {data, error} = await supabase
        .from('balance_items')
        .insert({
          subcategory_id: formData.subcategory_id,
          amount: formData.amount,
          record_date: recordDate,
          description: formData.description
        })
        .select()
        .single()

    if (error) throw error

    items.value.unshift(data)
    showAddItemModal.value = false
    message.success('资金条目新增成功')
  } catch (error) {
    console.error('新增资金条目失败:', error)
    message.error('资金条目新增失败')
  }
}

const handleEditItem = (item) => {
  editingItem.value = {...item}
  showEditItemModal.value = true
}

const handleUpdateItem = async (formData) => {
  try {
    const recordDate = formatLocalDate(formData.record_date)
    const {data, error} = await supabase
        .from('balance_items')
        .update({
          subcategory_id: formData.subcategory_id,
          amount: formData.amount,
          record_date: recordDate,
          description: formData.description
        })
        .eq('id', formData.id)
        .select()
        .single()

    if (error) throw error

    const index = items.value.findIndex(item => item.id === formData.id)
    if (index !== -1) {
      items.value[index] = data
    }

    showEditItemModal.value = false
    editingItem.value = null
    message.success('资金条目更新成功')
  } catch (error) {
    console.error('更新资金条目失败:', error)
    message.error('资金条目更新失败')
  }
}

const handleViewItem = (item) => {
  viewingItem.value = {...item}
  showViewItemModal.value = true
}

const handleDeleteItem = (item) => {
  deletingItem.value = {...item}
  showDeleteConfirm.value = true
}

const confirmDelete = async () => {
  try {
    const {error} = await supabase
        .from('balance_items')
        .delete()
        .eq('id', deletingItem.value.id)

    if (error) throw error

    items.value = items.value.filter(item => item.id !== deletingItem.value.id)
    showDeleteConfirm.value = false
    deletingItem.value = null
    message.success('资金条目删除成功')
  } catch (error) {
    console.error('删除资金条目失败:', error)
    message.error('资金条目删除失败')
  }
}

const handlePrimaryCategoriesUpdate = async (updatedCategories) => {
  try {
    // 找出新增的分类
    const newCategories = updatedCategories.filter(c =>
        !categories.value.some(existing => existing.id === c.id)
    )

    // 找出修改的分类
    const updatedExistingCategories = updatedCategories.filter(c =>
        categories.value.some(existing => existing.id === c.id && existing.name !== c.name)
    )

    // 找出删除的分类
    const deletedCategories = categories.value.filter(c =>
        !updatedCategories.some(updated => updated.id === c.id)
    )

    // 执行新增操作
    for (const category of newCategories) {
      const {error} = await supabase
          .from('balance_categories')
          .insert({
            name: category.name,
            description: category.description
          })
          .select()
          .single()

      if (error) throw error
    }

    // 执行更新操作
    for (const category of updatedExistingCategories) {
      const {error} = await supabase
          .from('balance_categories')
          .update({
            name: category.name,
            description: category.description,
            updated_at: new Date().toISOString()
          })
          .eq('id', category.id)

      if (error) throw error
    }

    // 执行删除操作
    for (const category of deletedCategories) {
      const {error} = await supabase
          .from('balance_categories')
          .delete()
          .eq('id', category.id)

      if (error) throw error
    }

    // 重新拉取数据，避免保留前端临时ID
    await loadData()
    message.success('一级分类管理成功')
  } catch (error) {
    console.error('管理一级分类失败:', error)
    message.error('管理一级分类失败')
    // 刷新数据以恢复一致性
    loadData()
  }
}

const handleSecondaryCategoriesUpdate = async (updatedSubcategories) => {
  try {
    // 找出新增的分类
    const newSubcategories = updatedSubcategories.filter(s =>
        !subcategories.value.some(existing => existing.id === s.id)
    )

    // 找出修改的分类
    const updatedExistingSubcategories = updatedSubcategories.filter(s =>
        subcategories.value.some(existing => existing.id === s.id && (existing.name !== s.name || existing.category_id !== s.category_id))
    )

    // 找出删除的分类
    const deletedSubcategories = subcategories.value.filter(s =>
        !updatedSubcategories.some(updated => updated.id === s.id)
    )

    // 执行新增操作
    for (const subcategory of newSubcategories) {
      const {error} = await supabase
          .from('balance_subcategories')
          .insert({
            category_id: subcategory.category_id,
            name: subcategory.name,
            description: subcategory.description
          })
          .select()
          .single()

      if (error) throw error
    }

    // 执行更新操作
    for (const subcategory of updatedExistingSubcategories) {
      const {error} = await supabase
          .from('balance_subcategories')
          .update({
            category_id: subcategory.category_id,
            name: subcategory.name,
            description: subcategory.description,
            updated_at: new Date().toISOString()
          })
          .eq('id', subcategory.id)

      if (error) throw error
    }

    // 执行删除操作
    for (const subcategory of deletedSubcategories) {
      const {error} = await supabase
          .from('balance_subcategories')
          .delete()
          .eq('id', subcategory.id)

      if (error) throw error
    }

    // 重新拉取数据，避免保留前端临时ID
    await loadData()
    message.success('二级分类管理成功')
  } catch (error) {
    console.error('管理二级分类失败:', error)
    message.error('管理二级分类失败')
    // 刷新数据以恢复一致性
    loadData()
  }
}

// 生命周期
onMounted(() => {
  loadData()
})

  return {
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
  }
}
