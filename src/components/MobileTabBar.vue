<template>
  <nav class="mobile-tab-bar" v-if="isMobile" aria-label="底部导航">
    <router-link
      v-for="tab in tabs"
      :key="tab.key"
      :to="{ name: tab.key }"
      class="tab-item"
      :class="{ active: isActive(tab.key) }"
      :aria-current="isActive(tab.key) ? 'page' : undefined"
    >
      <span class="tab-icon" aria-hidden="true">
        <n-icon :size="22">
          <component :is="tab.icon" />
        </n-icon>
      </span>
      <span class="tab-label">{{ tab.label }}</span>
    </router-link>
  </nav>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { NIcon } from 'naive-ui'
import { isMobile } from '../utils/device.js'
import {
  HomeOutline,
  WalletOutline,
  TrendingUpOutline,
  SettingsOutline
} from '@vicons/ionicons5'

const route = useRoute()

const tabs = [
  { key: 'home', label: '首页', icon: HomeOutline },
  { key: 'salary', label: '月薪', icon: WalletOutline },
  { key: 'balance', label: '结余', icon: TrendingUpOutline },
  { key: 'user-settings', label: '设置', icon: SettingsOutline }
]

const isActive = (key) => {
  return route.name === key
}

</script>

<style scoped>
.mobile-tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  justify-content: space-around;
  align-items: center;
  height: var(--tab-bar-height, 58px);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: saturate(180%) blur(14px);
  -webkit-backdrop-filter: saturate(180%) blur(14px);
  border-top: 1px solid var(--color-border);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  flex: 1;
  height: 100%;
  position: relative;
  color: var(--color-text-muted);
  text-decoration: none;
  transition: color 0.15s ease;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

.tab-item.active {
  color: var(--color-brand);
}

.tab-item.active::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 2px;
  border-radius: 0 0 2px 2px;
  background: var(--color-brand);
}

.tab-item:active {
  opacity: 0.7;
}

.tab-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 22px;
}

.tab-label {
  font-size: 10px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}
</style>