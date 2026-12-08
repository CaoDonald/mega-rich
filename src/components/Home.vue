<template>
  <div class="home-page">
    <!-- Hero -->
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">MEGA RICH · 个人资产管理</span>
        <h1>把钱的去向，<br><em>看得一清二楚。</em></h1>
        <p class="hero-desc">结余追踪、月薪记录、数据洞察。<br>一个安静清晰的地方，管好你的每一笔钱。</p>
        <div class="hero-actions">
          <n-button type="primary" size="large" @click="navigateTo('balance')">进入结余看板</n-button>
          <n-button size="large" @click="navigateTo('salary')">查看月薪记录</n-button>
        </div>
        <p class="hero-footnote">云端安全存储 · 数据只属于你</p>
      </div>

      <div class="hero-preview">
        <div class="preview-card">
          <div class="preview-top">
            <span class="preview-title">本月概览</span>
            <span class="preview-badge">{{ previewMonth }}</span>
          </div>

          <div v-if="!user" class="preview-empty">
            <span>登录后查看你的真实数据</span>
            <n-button size="small" type="primary" @click="navigateTo('login')">去登录</n-button>
          </div>
          <div v-else-if="previewError" class="preview-empty"><span>数据加载失败，请稍后刷新重试</span></div>
          <div v-else-if="!preview" class="preview-empty"><span>正在加载数据…</span></div>
          <template v-else>
            <div class="preview-metric">
              <span>广义金额（元）</span>
              <strong>{{ preview.hasCurrent ? money(preview.current) : '本月暂无记录' }}</strong>
            </div>
            <div class="preview-chart">
              <span
                  v-for="(bar, i) in preview.bars"
                  :key="i"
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
        <div v-if="user && preview && preview.hasCurrent && preview.mom !== null" class="preview-float">
          <span class="float-icon" :class="preview.mom >= 0 ? 'up' : 'down'">
            {{ preview.mom >= 0 ? '↑' : '↓' }}
          </span>
          <div>
            <small>较上月</small>
            <strong :class="preview.mom >= 0 ? 'up' : 'down'">{{ signed(preview.mom) }}%</strong>
          </div>
        </div>
      </div>
    </section>

    <!-- Features -->
    <section class="features">
      <div class="section-heading">
        <h2>你需要的功能，都在这里</h2>
        <p>从记录到洞察，一步步把财务理清楚</p>
      </div>
      <div class="feature-grid">
        <div class="feature-card" @click="navigateTo('balance')">
          <div class="feature-icon blue"><CashOutline /></div>
          <h3>结余追踪</h3>
          <p>三级分类管理每一笔收支，按月份、分类快速筛选回看。</p>
          <span class="feature-link">打开看板 →</span>
        </div>
        <div class="feature-card" @click="navigateTo('balance')">
          <div class="feature-icon violet"><BarChartOutline /></div>
          <h3>数据洞察</h3>
          <p>资产趋势、分类占比、环比同比，异常波动自动提醒。</p>
          <span class="feature-link">查看分析 →</span>
        </div>
        <div class="feature-card" @click="navigateTo('salary')">
          <div class="feature-icon green"><WalletOutline /></div>
          <h3>月薪管理</h3>
          <p>记录月薪与年终奖，自动算累计、同比和增长曲线。</p>
          <span class="feature-link">去记录 →</span>
        </div>
        <div class="feature-card" @click="navigateTo('balance')">
          <div class="feature-icon amber"><TrendingUpOutline /></div>
          <h3>批量导入</h3>
          <p>Excel / CSV 一键导入，自动查重并提示错误行。</p>
          <span class="feature-link">开始导入 →</span>
        </div>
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
const signed = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`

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
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 24px 80px;
}

/* Hero */
.hero {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 64px;
  align-items: center;
  padding: 88px 0 96px;
}

.eyebrow {
  display: inline-block;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--color-brand);
  background: var(--color-brand-soft);
  border: 1px solid var(--color-brand-border);
  padding: 6px 12px;
  border-radius: 999px;
}

.hero h1 {
  font-size: clamp(36px, 4.2vw, 54px);
  line-height: 1.18;
  letter-spacing: -0.02em;
  color: var(--color-text);
  margin: 24px 0 20px;
  font-weight: 700;
}

.hero h1 em {
  font-style: normal;
  color: var(--color-brand);
}

.hero-desc {
  font-size: 16px;
  line-height: 1.8;
  color: var(--color-text-secondary);
  margin: 0 0 32px;
}

.hero-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.hero-footnote {
  margin: 24px 0 0;
  font-size: 13px;
  color: var(--color-text-muted);
}

/* Hero preview */
.hero-preview {
  position: relative;
}

.preview-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.1), 0 2px 8px rgba(15, 23, 42, 0.04);
  padding: 24px;
}

.preview-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.preview-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.preview-badge {
  font-size: 11px;
  color: var(--color-text-muted);
  background: var(--color-bg-soft);
  padding: 4px 10px;
  border-radius: 999px;
}

.preview-metric span {
  display: block;
  font-size: 12px;
  color: var(--color-text-muted);
  margin-bottom: 6px;
}

.preview-metric strong {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text);
}

.preview-chart {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 120px;
  margin: 28px 0 16px;
  padding-bottom: 1px;
  border-bottom: 1px solid var(--color-border);
}

.preview-chart span {
  flex: 1;
  border-radius: 4px 4px 0 0;
}

.preview-chart .bar-asset {
  background: linear-gradient(180deg, var(--color-brand) 0%, var(--color-brand-border) 100%);
  opacity: 0.85;
}

.preview-chart .bar-expense {
  background: linear-gradient(180deg, var(--color-text-muted) 0%, var(--color-bg-soft) 100%);
}

.preview-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  height: 240px;
  color: var(--color-text-muted);
  font-size: 14px;
}

.preview-legend {
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.preview-legend-hint {
  margin-left: auto;
  color: var(--color-text-muted);
}

.preview-legend .dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
}

.dot.brand { background: var(--color-brand); }
.dot.muted { background: var(--color-text-muted); }

.preview-float {
  position: absolute;
  right: -20px;
  bottom: -24px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  box-shadow: var(--shadow);
  padding: 12px 16px;
}

.float-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  font-weight: 700;
}

.float-icon.up {
  background: color-mix(in srgb, var(--color-down) 12%, transparent);
  color: var(--color-down);
}

.float-icon.down {
  background: color-mix(in srgb, var(--color-up) 12%, transparent);
  color: var(--color-up);
}

.preview-float small {
  display: block;
  font-size: 11px;
  color: var(--color-text-muted);
}

.preview-float strong {
  font-size: 16px;
}

.preview-float strong.up { color: var(--color-down); }
.preview-float strong.down { color: var(--color-up); }

/* Features */
.features {
  border-top: 1px solid var(--color-border);
  padding-top: 72px;
}

.section-heading {
  margin-bottom: 36px;
}

.section-heading h2 {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text);
  margin: 0 0 8px;
}

.section-heading p {
  font-size: 15px;
  color: var(--color-text-secondary);
  margin: 0;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.feature-card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-large);
  padding: 24px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.feature-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1);
  border-color: var(--color-brand-border);
}

.feature-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  font-size: 22px;
}

.feature-icon.blue { background: color-mix(in srgb, var(--color-brand) 10%, transparent); color: var(--color-brand); }
.feature-icon.violet { background: rgba(139, 92, 246, 0.1); color: #7c3aed; }
.feature-icon.green { background: color-mix(in srgb, var(--color-down) 12%, transparent); color: var(--color-down); }
.feature-icon.amber { background: color-mix(in srgb, var(--color-warning) 12%, transparent); color: var(--color-warning); }

.feature-card h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  margin: 18px 0 8px;
}

.feature-card p {
  font-size: 13px;
  line-height: 1.7;
  color: var(--color-text-secondary);
  margin: 0 0 16px;
}

.feature-link {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-brand);
}

@media (max-width: 900px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 48px;
    padding: 56px 0 64px;
  }
  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 560px) {
  .home-page { padding: 0 16px 48px; }
  .hero-actions { flex-direction: column; }
  .hero-actions .n-button { width: 100%; }
  .preview-float { right: 8px; }
  .feature-grid { grid-template-columns: 1fr; }
}
</style>
