import { palette } from './tokens.js'

const fontFamily = "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', sans-serif"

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
    infoColor: palette.info,
    textColorBase: palette.text,
    textColor1: palette.text,
    textColor2: palette.textSecondary,
    textColor3: palette.textMuted,
    textColorDisabled: palette.textMuted,
    borderColor: palette.border,
    dividerColor: palette.border,
    borderRadius: palette.radiusSmall,
    borderRadiusSmall: '6px',
    boxShadow1: palette.shadow,
    boxShadow2: '0 8px 28px rgba(16, 24, 40, 0.10)',
    fontFamily,
    fontSize: '13px',
    fontSizeMedium: '13px',
    heightMedium: '34px',
    heightLarge: '40px',
    lineHeight: '1.6'
  },
  Button: {
    borderRadiusTiny: '6px',
    borderRadiusSmall: '7px',
    borderRadiusMedium: '8px',
    borderRadiusLarge: '9px',
    fontWeight: '500',
    colorPrimary: palette.brand,
    colorHoverPrimary: palette.brandHover,
    colorPressedPrimary: palette.brandPressed,
    colorFocusPrimary: palette.brandHover,
    borderPrimary: `1px solid ${palette.brand}`,
    borderHoverPrimary: `1px solid ${palette.brandHover}`,
    borderPressedPrimary: `1px solid ${palette.brandPressed}`,
    borderFocusPrimary: `1px solid ${palette.brandHover}`,
    textColorGhostPrimary: palette.brand,
    colorQuaternary: 'transparent',
    colorHoverQuaternary: palette.bgSoft,
    colorPressedQuaternary: palette.border,
    textColorQuaternary: palette.textSecondary
  },
  Card: {
    borderRadius: palette.radius,
    color: palette.bgCard,
    borderColor: palette.border,
    paddingSmall: '0'
  },
  DataTable: {
    borderColor: palette.border,
    borderRadius: palette.radius,
    thColor: palette.bgCard,
    thColorHover: palette.bgCard,
    tdColor: palette.bgCard,
    tdColorHover: palette.bgSoft,
    thTextColor: palette.textMuted,
    thFontWeight: '500',
    thPaddingSmall: '10px 14px',
    tdPaddingSmall: '11px 14px'
  },
  Modal: {
    borderRadius: palette.radiusLarge
  },
  Input: {
    border: `1px solid ${palette.borderStrong}`,
    borderHover: `1px solid ${palette.brandBorder}`,
    borderFocus: `1px solid ${palette.brand}`,
    boxShadowFocus: `0 0 0 2px ${palette.brandSoft}`,
    color: palette.bgCard,
    placeholderColor: palette.textMuted,
    borderRadius: palette.radiusSmall
  },
  InputNumber: {
    border: `1px solid ${palette.borderStrong}`,
    borderHover: `1px solid ${palette.brandBorder}`,
    borderFocus: `1px solid ${palette.brand}`
  },
  Select: {
    peers: {
      InternalSelection: {
        border: `1px solid ${palette.borderStrong}`,
        borderHover: `1px solid ${palette.brandBorder}`,
        borderFocus: `1px solid ${palette.brand}`,
        borderActive: `1px solid ${palette.brand}`,
        boxShadowFocus: `0 0 0 2px ${palette.brandSoft}`,
        boxShadowActive: `0 0 0 2px ${palette.brandSoft}`,
        borderRadius: palette.radiusSmall
      },
      InternalSelectMenu: {
        borderRadius: palette.radius,
        optionTextColorActive: palette.brand,
        optionCheckColor: palette.brand,
        optionColorPending: palette.bgSoft,
        optionHeightMedium: '34px'
      }
    }
  },
  DatePicker: {
    peers: {
      Input: {
        border: `1px solid ${palette.borderStrong}`,
        borderHover: `1px solid ${palette.brandBorder}`,
        borderFocus: `1px solid ${palette.brand}`,
        boxShadowFocus: `0 0 0 2px ${palette.brandSoft}`,
        borderRadius: palette.radiusSmall
      }
    }
  },
  Tabs: {
    tabTextColorActiveLine: palette.text,
    tabTextColorHoverLine: palette.text,
    tabTextColorLine: palette.textMuted,
    tabFontWeightActive: '600',
    barColor: palette.brand,
    tabBorderColor: palette.border
  },
  Statistic: {
    labelTextColor: palette.textMuted,
    valueTextColor: palette.text,
    labelFontSize: '12px',
    valueFontSize: '22px'
  },
  Tag: {
    borderRadius: '6px',
    colorBordered: palette.bgCard
  },
  Dropdown: {
    borderRadius: palette.radius,
    optionHeightMedium: '36px',
    optionTextColorHover: palette.text,
    colorHover: palette.bgSoft
  },
  Alert: {
    borderRadius: palette.radiusSmall,
    titleFontSize: '13px',
    contentTextColor: palette.textSecondary
  },
  Message: {
    borderRadius: palette.radiusSmall
  },
  Popover: {
    borderRadius: palette.radius,
    color: palette.bgCard
  },
  Pagination: {
    itemBorderRadius: '6px',
    itemTextColorActive: palette.brand,
    itemColorActive: palette.brandSoft,
    itemTextColorHover: palette.text
  },
  Switch: {
    railColorActive: palette.brand
  },
  Checkbox: {
    colorChecked: palette.brand,
    borderChecked: `1px solid ${palette.brand}`,
    borderFocus: `1px solid ${palette.brand}`,
    boxShadowFocus: `0 0 0 2px ${palette.brandSoft}`
  },
  Radio: {
    colorChecked: palette.brand,
    boxShadowFocus: `0 0 0 2px ${palette.brandSoft}`
  },
  Empty: {
    textColor: palette.textMuted
  },
  Spin: {
    color: palette.brand
  }
}
