<script setup>
import { ref, provide, onMounted, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import Layout from './components/Layout.vue'
import { supabase } from './supabase'
import { useDeviceDetect, isMobile } from './utils/device.js'
import { applyCssVariables } from './styles/tokens.js'
import { themeOverrides } from './styles/theme.js'

const router = useRouter()

// 设备检测
useDeviceDetect()

// 注入统一色板（Naive UI 主题由 theme.js 提供，两者同源）
applyCssVariables()

// 全局用户状态管理
const user = ref(null)
const session = ref(null)

// 需要登录才能访问的页面
const authRequiredPages = ['salary', 'balance', 'user-settings']

// 更新用户信息
const loadUser = async () => {
  const { data: { session: currentSession } } = await supabase.auth.getSession()
  if (currentSession) {
    session.value = currentSession
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', currentSession.user.id)
      .single()
    user.value = profile
      ? { ...currentSession.user, ...profile }
      : currentSession.user
  }
}

// 检查页面是否需要登录
const checkAuth = () => {
  const routeName = router.currentRoute.value?.name
  if (authRequiredPages.includes(routeName) && !session.value) {
    router.push('/login')
  }
}

// 路由守卫：每次路由变化检查登录状态
router.beforeEach(async (to) => {
  if (authRequiredPages.includes(to.name) && !session.value) {
    const { data: { session: currentSession } } = await supabase.auth.getSession()
    if (!currentSession) {
      return '/login'
    }
    session.value = currentSession
  }
  return true
})

// 提供全局状态给所有子组件
provide('user', user)
provide('session', session)
provide('loadUser', loadUser)

// 应用加载时检查登录状态
onMounted(async () => {
  await loadUser()

  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      session.value = null
      user.value = null
      checkAuth()
      return
    }

    if (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY') {
      // 该回调是在 Supabase 的 auth 锁内部执行的，回调里直接调用 supabase
      // （getSession / 查表）会再次申请同一把 lock:sb-*-auth-token，
      // 造成自锁：锁永不释放，后续所有请求排队，表现为导入一直卡"解析中"。
      // 用 setTimeout 跳出锁作用域后再执行。
      setTimeout(async () => {
        await loadUser()
        if (event === 'PASSWORD_RECOVERY') router.push('/password-reset')
      }, 0)
    }
  })
})
</script>

<template>
  <n-config-provider :theme-overrides="themeOverrides">
    <n-message-provider>
      <Layout>
        <router-view />
      </Layout>
    </n-message-provider>
  </n-config-provider>
</template>

<style>
/* 全局基础样式见 src/style.css；这里只保留布局辅助类 */
.mobile-fullscreen-modal {
  border-radius: 0 !important;
}

.mobile-fullscreen-modal .n-modal-content {
  border-radius: 0 !important;
  min-height: 100vh;
}

@media (max-width: 768px) {
  .mobile-content-wrapper {
    padding-bottom: calc(var(--tab-bar-height) + env(safe-area-inset-bottom, 0px) + 12px);
  }
}
</style>
