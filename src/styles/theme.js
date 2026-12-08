import { palette } from './tokens.js'

/** 由同一色板生成 Naive UI 主题覆盖，避免 CSS 与组件库主题两套颜色 */
export const themeOverrides = {
  common: {
    primaryColor: palette.brand,
    primaryColorHover: palette.brandHover,
    primaryColorPressed: palette.brandPressed,
    primaryColorSuppl: palette.brandHover,
    successColor: palette.down,
    errorColor: palette.error,
    warningColor: palette.warning,
    textColorBase: palette.text,
    textColor1: palette.text,
    textColor2: palette.textSecondary,
    textColor3: palette.textMuted,
    borderColor: palette.border,
    dividerColor: palette.border,
    borderRadius: palette.radius,
    borderRadiusSmall: palette.radiusSmall,
    boxShadow1: palette.shadow,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
  },
  Button: {
    borderRadiusMedium: palette.radius,
    borderRadiusSmall: palette.radiusSmall,
    colorPrimary: palette.brand,
    colorHoverPrimary: palette.brandHover,
    colorPressedPrimary: palette.brandPressed
  },
  Card: {
    borderRadius: palette.radiusLarge,
    color: palette.bgCard,
    borderColor: palette.border
  },
  DataTable: {
    borderColor: palette.border,
    thColor: palette.bgSoft,
    tdColorHover: palette.bgSoft,
    thTextColor: palette.textSecondary
  },
  Modal: {
    borderRadius: palette.radiusLarge
  },
  Input: {
    border: `1px solid ${palette.border}`,
    borderHover: `1px solid ${palette.brandHover}`,
    borderFocus: `1px solid ${palette.brand}`
  },
  Select: {
    border: `1px solid ${palette.border}`,
    borderHover: `1px solid ${palette.brandHover}`,
    borderFocus: `1px solid ${palette.brand}`
  },
  Tabs: {
    tabTextColorActiveLine: palette.brand,
    tabTextColorHoverLine: palette.brandHover
  },
  Statistic: {
    labelTextColor: palette.textSecondary
  }
}
