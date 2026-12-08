// ============================================================
// 图表统一配置（红色主题 · 现代金融 SaaS）
// 页面已用卡片标题展示图表名称，这里关闭图表内标题以留出绘图空间
// ============================================================

// 1. 基础样式常量抽离（复用性最高的基础配置）
const baseTextStyle = {
    fontSize: '12px',
    tinyFontSize: '11px',
    fontWeightNormal: '400',
    fontWeightBold: '600'
};

// 图表统一中性色
const chartInk = {
    text: '#111827',
    secondary: '#4B5563',
    muted: '#9CA3AF',
    grid: '#F1F1F3',
    axis: '#E6E6EA'
};

// 2. 坐标轴指示器公共配置
const commonAxisPointer = {
    type: 'cross',
    label: {
        backgroundColor: '#111827',
        fontSize: baseTextStyle.fontSize,
        padding: [4, 8],
        borderRadius: 4,
        zlevel: 200,
        overflow: 'none'
    },
    zlevel: 200
};

// 3. LabelLine 公共配置
const commonLabelLine = {
    lineStyle: {
        width: 0.5
    },
    length: 8,
    length2: 3,
    smooth: 0.2
};

// 4. 饼图系列公共配置
const pieSeriesCommon = {
    minAngle: 2,
    minShowLabelAngle: 3,
    center: ['50%', '58%'],
    label: {
        show: true,
        formatter: '{b}\n{d}%',
        fontSize: baseTextStyle.fontSize,
        color: chartInk.secondary
    },
    emphasis: {
        label: {
            show: true,
            fontSize: baseTextStyle.fontSize,
            fontWeight: baseTextStyle.fontWeightBold,
            color: chartInk.text
        }
    },
    labelLine: {
        ...commonLabelLine
    }
};

// 图表公共配置
const commonChartConfig = {
    color: ['#E5484D', '#F28166', '#E0A03A', '#8C7BB5', '#5C87C7', '#0E9F6E', '#C77BA0', '#6BA3A0', '#A98B6B', '#7A8797'],
    title: {
        show: false,
        text: ''
    },
    tooltip: {
        trigger: 'axis',
        axisPointer: commonAxisPointer,
        triggerOn: 'mousemove|click',
        padding: 10,
        zlevel: 200,
        confine: true,
        appendToBody: true,
        backgroundColor: 'rgba(17, 24, 39, 0.92)',
        borderWidth: 0,
        textStyle: {
            fontSize: baseTextStyle.fontSize,
            color: '#fff'
        }
    },
    legend: {
        width: '92%',
        top: 0,
        left: 'center',
        type: 'scroll',
        orient: 'horizontal',
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: {
            fontSize: baseTextStyle.tinyFontSize,
            color: chartInk.secondary
        },
        pageIconSize: 10,
        pageIconColor: chartInk.muted,
        pageIconInactiveColor: chartInk.grid,
        pageTextStyle: {
            fontSize: baseTextStyle.tinyFontSize,
            color: chartInk.muted
        },
        pageButtonGap: 5,
        zlevel: 10
    },
    grid: {
        left: 8,
        right: 12,
        bottom: 8,
        top: 44,
        containLabel: true,
        zlevel: 10
    },
    dataZoom: {
        type: 'inside',
        start: 0,
        end: 100,
        zlevel: 10
    },
    xAxis: {
        axisLabel: {
            fontSize: baseTextStyle.tinyFontSize,
            color: chartInk.muted,
            margin: 10
        },
        axisLine: {
            lineStyle: { color: chartInk.axis }
        },
        axisTick: {
            show: false,
            zlevel: 10
        },
        zlevel: 10
    },
    yAxis: {
        axisLabel: {
            fontSize: baseTextStyle.tinyFontSize,
            color: chartInk.muted,
            margin: 8,
            show: true,
            formatter: (value) => {
                const n = Number(value)
                if (!isFinite(n)) return ''
                if (n === 0) return '0'
                if (Math.abs(n) >= 10000) {
                    const w = n / 10000
                    return `${Number.isInteger(w) ? w : w.toFixed(1)}万`
                }
                return n.toLocaleString('zh-CN')
            }
        },
        splitLine: {
            lineStyle: { color: chartInk.grid, type: 'solid' }
        },
        axisLine: {
            show: false
        },
        axisTick: {
            show: false,
            zlevel: 10
        },
        zlevel: 10
    }
};

// 移动端图表配置覆盖
const mobileChartConfig = {
    grid: {
        left: 4,
        right: 8,
        bottom: 4,
        top: 40,
        containLabel: true
    },
    legend: {
        top: 0,
        orient: 'horizontal',
        textStyle: {
            fontSize: '10px'
        },
        itemWidth: 7,
        itemHeight: 7
    },
    xAxis: {
        axisLabel: {
            fontSize: '10px',
            margin: 6
        }
    }
};

// 饼图通用配置
const pieChartCommonConfig = {
    ...commonChartConfig,
    tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}元 ({d}%)',
        backgroundColor: 'rgba(17, 24, 39, 0.92)',
        borderWidth: 0,
        textStyle: {
            fontSize: baseTextStyle.fontSize,
            color: '#fff'
        },
        appendToBody: true
    },
    legend: {
        top: 'bottom',
        ...commonChartConfig.legend
    },
    series: [
        // 内层饼图
        {
            ...pieSeriesCommon,
            avoidLabelOverlap: true,
            type: 'pie',
            radius: ['0%', '35%'],
            itemStyle: {
                borderRadius: 4,
                borderColor: '#fff',
                borderWidth: 2
            },
            label: {
                ...pieSeriesCommon.label,
                position: 'inside'
            },
            labelLine: {
                ...pieSeriesCommon.labelLine,
                show: false
            }
        },
        // 外层饼图
        {
            ...pieSeriesCommon,
            radius: ['40%', '60%'],
            type: 'pie',
            labelLine: {
                ...pieSeriesCommon.labelLine,
                show: true
            }
        }
    ]
};

export {
    baseTextStyle,
    chartInk,
    commonAxisPointer,
    commonChartConfig,
    mobileChartConfig,
    pieChartCommonConfig
};
