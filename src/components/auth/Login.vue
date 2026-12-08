<template>
  <div class="auth-page">
    <div class="auth-shell">
      <!-- 左侧品牌区 -->
      <section class="auth-aside">
        <div class="auth-aside-brand">
          <span class="auth-aside-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
              <path d="M4 18V7l8 6 8-6v11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
          <span>Mega Rich</span>
        </div>

        <div class="auth-aside-body">
          <h2>把钱的去向，<br>看得一清二楚。</h2>
          <p>结余追踪、月薪记录、收益洞察。<br>一个安静清晰的地方，管好你的每一笔钱。</p>
          <div class="auth-points">
            <div><span class="check" aria-hidden="true">✓</span> 三级分类结余管理</div>
            <div><span class="check" aria-hidden="true">✓</span> 月薪与 HCM 工资条</div>
            <div><span class="check" aria-hidden="true">✓</span> 收益趋势与异常提醒</div>
          </div>
        </div>

        <div class="auth-aside-footer">安全 · 私密 · 数据只属于你</div>
      </section>

      <!-- 右侧表单区 -->
      <section class="auth-main">
        <div class="auth-form-card">
          <h1>欢迎回来</h1>
          <p class="auth-subtitle">登录账户，继续管理你的资产</p>

          <n-form
              ref="formRef"
              :model="formData"
              :rules="formRules"
              layout="vertical"
              class="auth-form"
              @submit.prevent="handleLogin"
          >
            <n-form-item label="邮箱" path="email">
              <n-input
                  v-model:value="formData.email"
                  type="email"
                  name="email"
                  autocomplete="email"
                  :spellcheck="false"
                  placeholder="you@example.com"
                  :disabled="loading"
                  size="large"
              />
            </n-form-item>

            <n-form-item label="密码" path="password">
              <n-input
                  v-model:value="formData.password"
                  :type="showPassword ? 'text' : 'password'"
                  name="password"
                  autocomplete="current-password"
                  :spellcheck="false"
                  :disabled="loading"
                  placeholder="请输入密码"
                  size="large"
              >
                <template #suffix>
                  <n-button text type="primary" :disabled="loading" :aria-label="showPassword ? '隐藏密码' : '显示密码'" @click="showPassword = !showPassword" size="small">
                    <template #icon>
                      <n-icon>
                        <svg v-if="showPassword" width="16" height="16" viewBox="0 0 24 24" fill="none"
                             stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                        <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                             stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                          <line x1="1" y1="1" x2="23" y2="23"></line>
                        </svg>
                      </n-icon>
                    </template>
                  </n-button>
                </template>
              </n-input>
            </n-form-item>

            <n-form-item>
              <n-button attr-type="submit" type="primary" block size="large" :loading="loading">
                登录
              </n-button>
            </n-form-item>
          </n-form>

          <div class="auth-form-links">
            <n-button text type="primary" :disabled="loading" @click="navigateToForgotPassword">忘记密码</n-button>
            <span class="auth-link-divider"></span>
            <n-button text type="primary" :disabled="loading" @click="navigateToRegister">注册账号</n-button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import {ref, reactive, onMounted} from 'vue'
import {supabase} from '../../supabase.js'
import {useMessage} from 'naive-ui'
import {useRouter} from 'vue-router'

const router = useRouter()
const navigateTo = (name) => router.push({name})
const message = useMessage()
const formRef = ref(null)
const loading = ref(false)
const showPassword = ref(false)

const formData = reactive({
  email: '',
  password: ''
})

const formRules = {
  email: [
    {required: true, message: '请输入邮箱', trigger: 'blur'},
    {type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur'}
  ],
  password: [
    {required: true, message: '请输入密码', trigger: 'blur'},
    {min: 6, message: '密码长度不能少于6个字符', trigger: 'blur'}
  ]
}

const handleLogin = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
    loading.value = true

    const {error} = await supabase.auth.signInWithPassword({
      email: formData.email,
      password: formData.password
    })

    if (error) throw error

    message.success('登录成功')
    navigateTo('home')
  } catch (error) {
    if (error.name === 'ValidateError') return
    message.error(error.message || '登录失败，请检查邮箱和密码')
  } finally {
    loading.value = false
  }
}

const navigateToForgotPassword = () => navigateTo('forgot-password')
const navigateToRegister = () => navigateTo('register')

// 页面加载时检查是否有密码重置会话
onMounted(async () => {
  const {data} = await supabase.auth.getSession()
  if (data.session && data.session.provider_token) {
    navigateTo('password-reset')
  }
})
</script>

<style scoped>
/* 骨架样式来自公共 component.css 的 auth-* 类 */
</style>
