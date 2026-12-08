/**
 * 单一色板源：Naive UI 主题（theme.js）与全局 CSS 变量都从这里派生。
 * 改色只改这里，不要在组件里硬编码颜色。
 */
export const palette = {
  brand: '#2563eb',
  brandHover: '#3b82f6',
  brandPressed: '#1d4ed8',
  brandSoft: '#eff6ff',
  brandBorder: '#bfdbfe',

  text: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  border: '#e2e8f0',
  bgPage: '#f8fafc',
  bgCard: '#ffffff',
  bgSoft: '#f1f5f9',

  // 涨跌语义沿用 A 股习惯（红涨绿跌），色值保持原有
  up: '#f53f3f',
  down: '#18a058',
  warning: '#d97706',
  error: '#dc2626',

  radius: '10px',
  radiusSmall: '6px',
  radiusLarge: '14px',
  shadow: '0 1px 3px rgba(15, 23, 42, 0.06), 0 8px 24px rgba(15, 23, 42, 0.04)'
}

/** 注入到 :root 的 CSS 变量，包含兼容旧组件的 --custom-* 别名 */
export const cssVariables = {
  '--color-brand': palette.brand,
  '--color-brand-hover': palette.brandHover,
  '--color-brand-soft': palette.brandSoft,
  '--color-brand-border': palette.brandBorder,
  '--color-text': palette.text,
  '--color-text-secondary': palette.textSecondary,
  '--color-text-muted': palette.textMuted,
  '--color-border': palette.border,
  '--color-bg-page': palette.bgPage,
  '--color-bg-card': palette.bgCard,
  '--color-bg-soft': palette.bgSoft,
  '--color-up': palette.up,
  '--color-down': palette.down,
  '--color-warning': palette.warning,
  '--color-error': palette.error,
  '--radius': palette.radius,
  '--radius-small': palette.radiusSmall,
  '--radius-large': palette.radiusLarge,
  '--shadow': palette.shadow,

  // 旧别名：历史组件仍引用这些变量，逐步迁移后可移除
  '--custom-color-brand': palette.brand,
  '--custom-color-brand-hover': palette.brandHover,
  '--custom-color': palette.text,
  '--custom-color-secondary': palette.textSecondary,
  '--custom-border': `1px solid ${palette.border}`,
  '--custom-border-radius': palette.radius,
  '--custom-box-shadow': palette.shadow
}

/** 把色板写入 document.documentElement，供 CSS var() 使用 */
export function applyCssVariables() {
  const root = document.documentElement
  Object.entries(cssVariables).forEach(([key, value]) => {
    root.style.setProperty(key, value)
  })
}
