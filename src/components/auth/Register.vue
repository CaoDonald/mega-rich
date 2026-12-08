<template>
  <div class="auth-page">
    <div class="auth-shell">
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
          <h2>从今天开始，<br>把钱管明白。</h2>
          <p>注册一个账号，所有数据云端同步，<br>随时随地在手机和电脑上查看。</p>
          <div class="auth-points">
            <div><span class="check" aria-hidden="true">✓</span> 免费使用全部功能</div>
            <div><span class="check" aria-hidden="true">✓</span> 数据加密存储，仅自己可见</div>
            <div><span class="check" aria-hidden="true">✓</span> 支持 Excel / CSV 导入历史数据</div>
          </div>
        </div>

        <div class="auth-aside-footer">安全 · 私密 · 数据只属于你</div>
      </section>

      <section class="auth-main">
        <div class="auth-form-card">
          <h1>创建账户</h1>
          <p class="auth-subtitle">几分钟就能开始记录你的资产</p>

          <n-form
            ref="formRef"
            :model="formData"
            :rules="formRules"
            layout="vertical"
            class="auth-form"
          >
            <n-form-item label="邮箱" path="email">
              <n-input
                v-model:value="formData.email"
                type="email"
                placeholder="you@example.com"
                :disabled="loading"
                size="large"
              />
            </n-form-item>

            <n-form-item label="密码" path="password">
              <n-input
                v-model:value="formData.password"
                :type="showPassword ? 'text' : 'password'"
                :disabled="loading"
                placeholder="至少 6 个字符"
                size="large"
              >
                <template #suffix>
                  <n-button
                    text
                    type="primary"
                    :disabled="loading"
                    :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                    @click="showPassword = !showPassword"
                    size="small"
                  >
                    <template #icon>
                      <n-icon>
                        <svg v-if="showPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                        <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                          <line x1="1" y1="1" x2="23" y2="23"></line>
                        </svg>
                      </n-icon>
                    </template>
                  </n-button>
                </template>
              </n-input>
            </n-form-item>

            <n-form-item label="确认密码" path="confirmPassword">
              <n-input
                v-model:value="formData.confirmPassword"
                :type="showPassword ? 'text' : 'password'"
                :disabled="loading"
                placeholder="请再次输入密码"
                size="large"
              />
            </n-form-item>

            <n-form-item>
              <n-button
                type="primary"
                block
                size="large"
                :loading="loading"
                @click="handleRegister"
              >
                注册
              </n-button>
            </n-form-item>
          </n-form>

          <div class="auth-form-links">
            <n-button
              text
              type="primary"
              :disabled="loading"
              @click="navigateToLogin"
            >
              已有账号？去登录
            </n-button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { supabase } from '../../supabase.js'
import { useMessage } from 'naive-ui'

import { useRouter } from 'vue-router'
const router = useRouter()
const navigateTo = (name) => router.push({ name })
const message = useMessage()
const formRef = ref(null)
const loading = ref(false)
const showPassword = ref(false)

const formData = reactive({
  email: '',
  password: '',
  confirmPassword: ''
})

const formRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator(rule, value) {
        if (!value || formData.password === value) {
          return true
        }
        return new Error('两次输入的密码不一致')
      },
      trigger: 'blur'
    }
  ]
}

const handleRegister = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
    loading.value = true

    const res = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: {
        emailRedirectTo: window.location.origin + '/login'
      }
    })

    const { error } = res

    if (error) {
      throw error
    }

    message.success('注册成功！请检查邮箱确认注册')
    navigateTo('login')
  } catch (error) {
    if (error.name === 'ValidateError') {
      return
    }
    message.error(error.message || '注册失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const navigateToLogin = () => {
  navigateTo('login')
}
</script>

<style scoped>
/* 骨架样式来自公共 component.css 的 auth-* 类 */
</style>
