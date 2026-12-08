<template>
  <div class="home-page">
    <!-- Hero -->
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">个人资产管理</span>
        <h1>每一笔钱，<br>都<span class="accent">清清楚楚</span>。</h1>
        <p class="hero-desc">
          结余追踪、月薪记录、收益洞察。<br>
          一个安静清晰的地方，看清财富的每一次变化。
        </p>
        <div class="hero-actions">
          <n-button type="primary" size="large" @click="navigateTo(user ? 'balance' : 'login')">
            {{ user ? '进入结余看板' : '开始使用' }}
          </n-button>
          <n-button size="large" quaternary class="ghost-btn" @click="navigateTo('salary')">
            查看月薪记录
          </n-button>
        </div>
        <p class="hero-footnote">
          <span class="footnote-dot" aria-hidden="true"></span>
          云端安全存储 · 数据只属于你
        </p>
      </div>

      <div class="hero-preview">
        <div class="preview-card">
          <div class="preview-top">
            <div>
              <span class="preview-title">本月概览</span>
              <span class="preview-month">{{ previewMonth }}</span>
            </div>
            <span v-if="preview?.hasCurrent && preview.mom !== null" class="preview-chip" :class="preview.mom >= 0 ? 'is-up' : 'is-down'">
              {{ preview.mom >= 0 ? '↑' : '↓' }} {{ Math.abs(preview.mom).toFixed(1) }}%
            </span>
          </div>

          <div v-if="!user" class="preview-empty">
            <span class="empty-title">登录后查看你的真实数据</span>
            <span class="empty-desc">数据实时汇总，不做演示</span>
            <n-button size="small" type="primary" @click="navigateTo('login')">去登录</n-button>
          </div>
          <div v-else-if="previewError" class="preview-empty">
            <span class="empty-title">数据加载失败</span>
            <span class="empty-desc">请稍后刷新重试</span>
          </div>
          <div v-else-if="!preview" class="preview-empty">
            <span class="empty-title">正在加载…</span>
          </div>
          <template v-else>
            <div class="preview-amount">
              <span class="amount-label">广义金额</span>
              <span class="amount-value">
                <small>¥</small>{{ money(preview.current) }}
              </span>
              <span class="amount-sub">{{ preview.hasCurrent ? '本月已记录' : '本月暂无记录' }}</span>
            </div>

            <div class="preview-chart" role="img" :aria-label="`近 7 个月广义金额：${preview.bars.map(b => `${b.label} ${money(b.amount)} 元`).join('，')}`">
              <span
                  v-for="(bar, i) in preview.bars"
                  :key="i"
                  class="bar"
                  :class="bar.positive ? 'bar-asset' : 'bar-expense'"
                  :style="{ height: bar.height + '%' }"
                  :title="`${bar.label}：${money(bar.amount)} 元`"
              ></span>
            </div>
            <div class="preview-legend">
              <span><i class="dot brand"></i>资产</span>
              <span><i class="dot muted"></i>支出</span>
              <span class="preview-legend-hint">近 7 个月</span>
            </div>
          </template>
        </div>
      </div>
    </section>

    <!-- Features -->
    <section class="features">
      <div class="section-heading">
        <h2>你需要的能力，都在这里</h2>
        <p>从记录到洞察，一步步把财务理清楚</p>
      </div>
      <div class="feature-grid">
        <router-link to="/balance" class="feature-card">
          <div class="feature-icon"><CashOutline /></div>
          <h3>结余追踪</h3>
          <p>三级分类管理每一笔收支，按月份、分类快速筛选回看。</p>
          <span class="feature-link">打开看板 <span aria-hidden="true">→</span></span>
        </router-link>
        <router-link to="/balance" class="feature-card">
          <div class="feature-icon"><BarChartOutline /></div>
          <h3>数据洞察</h3>
          <p>资产趋势、分类占比、环比同比，异常波动自动提醒。</p>
          <span class="feature-link">查看分析 <span aria-hidden="true">→</span></span>
        </router-link>
        <router-link to="/salary" class="feature-card">
          <div class="feature-icon"><WalletOutline /></div>
          <h3>月薪管理</h3>
          <p>月薪、年终奖与 HCM 工资条，自动算累计与增长曲线。</p>
          <span class="feature-link">去记录 <span aria-hidden="true">→</span></span>
        </router-link>
        <router-link to="/balance" class="feature-card">
          <div class="feature-icon"><TrendingUpOutline /></div>
          <h3>批量导入</h3>
          <p>Excel / CSV 一键导入，自动查重并提示错误行。</p>
          <span class="feature-link">开始导入 <span aria-hidden="true">→</span></span>
        </router-link>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { CashOutline, BarChartOutline, WalletOutline, TrendingUpOutline } from '@vicons/ionicons5'
import { useRouter } from 'vue-router'
import { supabase } from '../supabase.js'
import { toDateString, parseDateString } from '../utils/date.js'

const router = useRouter()
const user = inject('user')
const preview = ref(null)
const previewError = ref(false)
const navigateTo = (name) => router.push({ name })

const previewMonth = computed(() => {
  const d = new Date()
  return `${d.getFullYear()} · ${String(d.getMonth() + 1).padStart(2, '0')}`
})

const money = (v) =>
  new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v || 0)

const loadPreview = async (uid) => {
  previewError.value = false
  if (!uid) {
    preview.value = null
    return
  }
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() - 6, 1)
  const { data, error } = await supabase
    .from('balance_items')
    .select('amount, record_date')
    .eq('user_id', uid)
    .gte('record_date', toDateString(start))
    .order('record_date', { ascending: true })

  if (error || !data) {
    previewError.value = true
    preview.value = null
    return
  }

  // 按月份汇总广义金额（与结余看板口径一致）
  const sums = new Map()
  for (const item of data) {
    const d = parseDateString(item.record_date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    sums.set(key, (sums.get(key) || 0) + Number(item.amount || 0))
  }

  const months = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    months.push({ label: `${d.getMonth() + 1}月`, amount: sums.get(key) || 0 })
  }

  const current = months[months.length - 1].amount
  const previous = months[months.length - 2].amount
  const mom = previous !== 0 ? ((current - previous) / Math.abs(previous)) * 100 : null
  const max = Math.max(...months.map((m) => Math.abs(m.amount)), 1)

  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  preview.value = {
    current,
    mom,
    hasCurrent: sums.has(currentKey),
    bars: months.map((m) => ({
      label: m.label,
      amount: m.amount,
      positive: m.amount >= 0,
      height: Math.max(6, Math.round((Math.abs(m.amount) / max) * 100))
    }))
  }
}

watch(user, (u) => loadPreview(u?.id), { immediate: true, deep: true })
</script>

<style scoped>
.home-page {
  position: relative;
  max-width: 1424px;
  margin: 0 auto;
  padding: 0 32px 96px;
  overflow-x: clip;
}

/* 极淡的品牌光晕，增加纵深但不喧宾夺主 */
.home-page::before {
  content: '';
  position: absolute;
  top: -120px;
  left: 50%;
  transform: translateX(-50%);
  width: min(900px, 100%);
  height: 520px;
  background: radial-gradient(closest-side, rgba(229, 72, 77, 0.07), transparent 72%);
  pointer-events: none;
  z-index: 0;
}

.home-page > * {
  position: relative;
  z-index: 1;
}

/* ---------- Hero ---------- */

.hero {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 56px;
  align-items: center;
  padding: 56px;
  margin-bottom: 16px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 20px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: var(--color-brand);
}

.eyebrow::before {
  content: '';
  width: 18px;
  height: 2px;
  border-radius: 2px;
  background: var(--color-brand);
}

.hero h1 {
  font-size: clamp(34px, 3.6vw, 48px);
  line-height: 1.18;
  letter-spacing: 0;
  color: var(--color-text);
  margin: 22px 0 22px;
  font-weight: 680;
}

.hero h1 .accent {
  color: var(--color-brand);
}

.hero-desc {
  font-size: 15px;
  line-height: 1.9;
  color: var(--color-text-secondary);
  margin: 0 0 34px;
}

.hero-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.ghost-btn {
  color: var(--color-text-secondary);
}

.ghost-btn:hover {
  color: var(--color-text);
}

.hero-footnote {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 26px 0 0;
  font-size: 12px;
  color: var(--color-text-muted);
}

.footnote-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-down);
}

/* ---------- Hero 预览卡 ---------- */

.hero-preview {
  position: relative;
}

.preview-card {
  background: #F8F8F9;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  padding: 24px 26px;
}

.preview-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 22px;
}

.preview-title {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}

.preview-month {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.preview-chip {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 20px;
  font-variant-numeric: tabular-nums;
}

.preview-chip.is-up {
  color: var(--color-up);
  background: color-mix(in srgb, var(--color-up) 9%, transparent);
}

.preview-chip.is-down {
  color: var(--color-down);
  background: color-mix(in srgb, var(--color-down) 9%, transparent);
}

.preview-amount {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.amount-label {
  font-size: 11px;
  color: var(--color-text-muted);
}

.amount-value {
  font-size: 30px;
  font-weight: 680;
  letter-spacing: -0.03em;
  line-height: 1.15;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.amount-value small {
  font-size: 18px;
  font-weight: 500;
  color: var(--color-text-muted);
  margin-right: 4px;
}

.amount-sub {
  font-size: 11px;
  color: var(--color-text-muted);
}

.preview-chart {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 116px;
  margin: 26px 0 14px;
  padding-bottom: 1px;
  border-bottom: 1px solid var(--color-border);
}

.preview-chart .bar {
  flex: 1;
  border-radius: 5px 5px 2px 2px;
  transition: opacity 0.15s ease;
}

.preview-chart .bar:hover {
  opacity: 0.75;
}

.preview-chart .bar-asset {
  background: linear-gradient(180deg, var(--color-brand) 0%, color-mix(in srgb, var(--color-brand) 72%, #fff) 100%);
}

.preview-chart .bar-expense {
  background: #E3E3E8;
}

.preview-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 224px;
  text-align: center;
}

.empty-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.empty-desc {
  font-size: 12px;
  color: var(--color-text-muted);
  margin-bottom: 10px;
}

.preview-legend {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 11px;
  color: var(--color-text-secondary);
}

.preview-legend-hint {
  margin-left: auto;
  color: var(--color-text-muted);
}

.preview-legend .dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 5px;
}

.dot.brand { background: var(--color-brand); }
.dot.muted { background: #E4E4E8; }

/* ---------- 功能区 ---------- */

.features {
  padding-top: 8px;
}

.section-heading {
  margin-bottom: 32px;
}

.section-heading h2 {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: 0;
  color: var(--color-text);
  margin: 0 0 6px;
}

.section-heading p {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}

.feature-card {
  display: flex;
  flex-direction: column;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 22px;
  color: inherit;
  text-decoration: none;
  transition: border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
}

.feature-card:hover {
  border-color: var(--color-brand-border);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px -10px rgba(16, 24, 40, 0.12);
}

.feature-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--color-brand-soft);
  color: var(--color-brand);
  font-size: 19px;
  margin-bottom: 16px;
}

.feature-card h3 {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 6px;
}

.feature-card p {
  font-size: 13px;
  line-height: 1.7;
  color: var(--color-text-secondary);
  margin: 0 0 18px;
  flex: 1;
}

.feature-link {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-brand);
}

@media (max-width: 960px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 40px;
    padding: 32px 28px;
  }

  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 580px) {
  .home-page {
    padding: 0 16px 56px;
  }

  .hero-actions {
    flex-direction: column;
  }

  .hero-actions .n-button {
    width: 100%;
  }

  .feature-grid {
    grid-template-columns: 1fr;
  }

  .section-heading h2 {
    font-size: 22px;
  }
}
</style>
