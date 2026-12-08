<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="header-shell">
        <router-link to="/" class="brand" aria-label="Mega Rich 首页">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
              <path d="M4 18V7l8 6 8-6v11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
          <span class="brand-name">Mega Rich</span>
        </router-link>

        <nav class="primary-nav" aria-label="主导航">
          <router-link
            v-for="item in navItems"
            :key="item.name"
            :to="{ name: item.name }"
            class="nav-link"
            :class="{ active: isActive(item.name) }"
          >
            {{ item.label }}
          </router-link>
        </nav>

        <div class="user-info">
          <n-dropdown
            v-if="session"
            trigger="click"
            placement="bottom-end"
            :options="dropdownOptions"
            @select="handleDropdownSelect"
          >
            <button type="button" class="avatar-trigger" aria-label="账户菜单">
              <n-avatar :size="34" :src="avatarSrc" fallback-src="" class="avatar" />
            </button>
          </n-dropdown>
          <template v-else>
            <router-link to="/login" class="text-link">登录</router-link>
            <n-button type="primary" @click="goRegister">免费注册</n-button>
          </template>
        </div>
      </div>
    </header>

    <main class="app-main" :class="{ 'mobile-content-wrapper': isMobile }">
      <slot />
    </main>

    <footer v-if="!isMobile" class="app-footer">
      <div class="footer-content">
        <span class="footer-brand">Mega Rich</span>
        <span class="footer-dot" aria-hidden="true">·</span>
        <span>© {{ currentYear }} 个人资产管理</span>
        <span class="footer-sep" aria-hidden="true"></span>
        <span class="footer-note">数据仅属于你</span>
      </div>
    </footer>

    <MobileTabBar v-if="isMobile" />
  </div>
</template>

<script setup>
import { ref, onMounted, inject, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { supabase } from '../supabase.js'
import { isMobile } from '../utils/device.js'
import MobileTabBar from './MobileTabBar.vue'

const router = useRouter()
const route = useRoute()
const currentYear = new Date().getFullYear()

const navItems = [
  { name: 'home', label: '首页' },
  { name: 'balance', label: '结余管理' },
  { name: 'salary', label: '月薪管理' }
]
const isActive = (name) => route.name === name
const user = inject('user')
const session = inject('session')
const avatarSrc = ref('')

/** 下拉菜单选项 */
const dropdownOptions = [
  { label: '账户设置', key: 'settings' },
  { label: '退出登录', key: 'logout' }
]

const loadAvatar = async () => {
  if (user.value?.avatar_url) {
    try {
      const path = user.value.avatar_url.split('/avatars/')[1]
      if (path) {
        const { data, error } = await supabase.storage.from('avatars').download(path)
        if (error) throw error
        avatarSrc.value = URL.createObjectURL(data)
      }
    } catch (error) {
      console.error('加载头像失败:', error)
    }
  } else {
    avatarSrc.value = ''
  }
}

// 监听用户信息变化
watch(user, (newUser) => {
  if (newUser) {
    loadAvatar()
  } else {
    avatarSrc.value = ''
  }
}, { immediate: true, deep: true })

const goRegister = () => router.push('/register')

const handleDropdownSelect = (key) => {
  if (key === 'settings') {
    router.push('/user-settings')
  } else if (key === 'logout') {
    handleLogout()
  }
}

const handleLogout = async () => {
  await supabase.auth.signOut()
  avatarSrc.value = ''
  router.push('/')
}

onMounted(() => {
  loadAvatar()
})
</script>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--color-bg-page);
}

/* ---------- 顶部导航：悬浮胶囊 ---------- */

.app-header {
  position: relative;
  padding: 14px 40px;
}

.header-shell {
  position: relative;
  display: flex;
  align-items: center;
  gap: 24px;
  height: 60px;
  max-width: 1360px;
  margin: 0 auto;
  padding: 0 14px 0 16px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border: 1px solid rgba(236, 236, 240, 0.9);
  border-radius: 16px;
  box-shadow:
    0 1px 2px rgba(16, 24, 40, 0.04),
    0 14px 36px -18px rgba(16, 24, 40, 0.22);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  color: var(--color-text);
  text-decoration: none;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--color-brand);
  color: #fff;
  box-shadow: 0 3px 10px rgba(229, 72, 77, 0.3);
}

.brand-name {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.primary-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 9px;
  color: var(--color-text-secondary);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;
}

.nav-link:hover {
  color: var(--color-text);
  background: var(--color-bg-soft);
}

.nav-link.active {
  color: var(--color-brand);
  background: var(--color-brand-soft);
  font-weight: 600;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  margin-left: 8px;
}

.avatar-trigger {
  display: inline-flex;
  padding: 0;
  border: 2px solid #fff;
  border-radius: 50%;
  background: none;
  cursor: pointer;
  box-shadow: 0 0 0 1px var(--color-border);
  overflow: hidden;
}

.avatar-trigger:hover {
  box-shadow: 0 0 0 1px var(--color-brand-border);
}

.avatar-trigger:focus-visible {
  outline: 2px solid var(--color-brand);
  outline-offset: 2px;
}

.text-link {
  color: var(--color-text-secondary);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  padding: 6px 4px;
}

.text-link:hover {
  color: var(--color-text);
}

.app-main {
  flex: 1;
  min-width: 0;
}

/* ---------- 页脚 ---------- */

.app-footer {
  border-top: 1px solid var(--color-border);
  background: transparent;
}

.footer-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  max-width: 1360px;
  margin: 0 auto;
  padding: 22px 40px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.footer-brand {
  font-weight: 600;
  color: var(--color-text-secondary);
}

.footer-dot {
  color: var(--color-border-strong);
}

.footer-sep {
  width: 1px;
  height: 10px;
  background: var(--color-border-strong);
  margin: 0 4px;
}

.footer-note {
  color: var(--color-text-muted);
}

.mobile-content-wrapper {
  padding-bottom: calc(var(--tab-bar-height, 58px) + env(safe-area-inset-bottom, 0px) + 12px);
}

@media (max-width: 900px) {
  .app-header {
    padding: 10px 12px;
  }

  .header-shell {
    gap: 12px;
    height: 56px;
    padding: 0 10px 0 14px;
    border-radius: 14px;
  }

  .primary-nav {
    display: none;
  }

  .brand-name {
    font-size: 15px;
  }

  .footer-content {
    padding: 18px 16px;
  }
}

@media (max-width: 480px) {
  .brand-mark {
    width: 30px;
    height: 30px;
  }
}
</style>
