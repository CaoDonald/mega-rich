/**
 * 单一设计源：Naive UI 主题（theme.js）与全局 CSS 变量都从这里派生。
 * 改色只改这里，不要在组件里硬编码颜色。
 *
 * 主题：红色（A 股语义 —— 红涨绿跌）。品牌红同时承担「上涨」语义。
 */
export const palette = {
  // 品牌红（= 上涨红）
  brand: '#E5484D',
  brandHover: '#D93B41',
  brandPressed: '#C22E34',
  brandSoft: '#FEF2F2',
  brandBorder: '#F6C9CB',

  // 中性色
  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9CA3AF',
  border: '#ECECF0',
  borderStrong: '#DFDFE5',
  bgPage: '#F6F6F7',
  bgCard: '#FFFFFF',
  bgSoft: '#F4F4F5',

  // 语义色：红涨绿跌
  up: '#E5484D',
  down: '#0E9F6E',
  warning: '#D97706',
  error: '#DC2626',
  info: '#2563EB',

  // 形状
  radius: '12px',
  radiusSmall: '8px',
  radiusLarge: '16px',
  shadow: '0 1px 2px rgba(16, 24, 40, 0.04), 0 4px 12px rgba(16, 24, 40, 0.04)'
}

/** 注入到 :root 的 CSS 变量 */
export const cssVariables = {
  '--color-brand': palette.brand,
  '--color-brand-hover': palette.brandHover,
  '--color-brand-pressed': palette.brandPressed,
  '--color-brand-soft': palette.brandSoft,
  '--color-brand-border': palette.brandBorder,
  '--color-text': palette.text,
  '--color-text-secondary': palette.textSecondary,
  '--color-text-muted': palette.textMuted,
  '--color-border': palette.border,
  '--color-border-strong': palette.borderStrong,
  '--color-bg-page': palette.bgPage,
  '--color-bg-card': palette.bgCard,
  '--color-bg-soft': palette.bgSoft,
  '--color-up': palette.up,
  '--color-down': palette.down,
  '--color-warning': palette.warning,
  '--color-error': palette.error,
  '--color-info': palette.info,
  '--radius': palette.radius,
  '--radius-small': palette.radiusSmall,
  '--radius-large': palette.radiusLarge,
  '--shadow': palette.shadow,

  // 兼容仍在引用旧别名的组件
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
