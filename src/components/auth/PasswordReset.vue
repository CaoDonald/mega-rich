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
          <h2>设置新密码，<br>继续你的记录。</h2>
          <p>重置后请使用新密码登录，<br>历史资产与工资数据不受影响。</p>
          <div class="auth-points">
            <div><span class="check" aria-hidden="true">✓</span> 建议使用 8 位以上密码</div>
            <div><span class="check" aria-hidden="true">✓</span> 不要与其他网站共用密码</div>
          </div>
        </div>

        <div class="auth-aside-footer">安全 · 私密 · 数据只属于你</div>
      </section>

      <section class="auth-main">
        <div class="auth-form-card">
          <h1>重置密码</h1>
          <p class="auth-subtitle">为你的账户设置一个新密码</p>

          <!-- 验证会话 -->
          <div v-if="validatingSession" class="reset-status">
            <n-spin size="small" />
            <span>正在验证重置链接…</span>
          </div>

          <!-- 会话无效 -->
          <div v-else-if="!sessionValid" class="reset-status reset-invalid">
            <n-result
              status="error"
              title="重置链接无效或已过期"
              description="请重新请求密码重置链接"
            >
              <template #footer>
                <n-button type="primary" @click="navigateToForgotPassword">
                  重新请求
                </n-button>
              </template>
            </n-result>
          </div>

          <!-- 重置密码表单 -->
          <n-form
            v-else
            ref="formRef"
            :model="formData"
            :rules="formRules"
            layout="vertical"
            class="auth-form"
          >
            <n-form-item label="新密码" path="newPassword">
              <n-input
                v-model:value="formData.newPassword"
                :type="showPassword ? 'text' : 'password'"
                placeholder="至少 6 个字符"
                :disabled="loading"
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

            <n-form-item label="确认新密码" path="confirmPassword">
              <n-input
                v-model:value="formData.confirmPassword"
                :type="showPassword ? 'text' : 'password'"
                placeholder="请再次输入新密码"
                :disabled="loading"
                size="large"
              />
            </n-form-item>

            <n-form-item>
              <n-button
                type="primary"
                block
                size="large"
                :loading="loading"
                @click="handleResetPassword"
              >
                重置密码
              </n-button>
            </n-form-item>
          </n-form>

          <div v-if="!validatingSession && sessionValid" class="auth-form-links">
            <n-button
              text
              type="primary"
              :disabled="loading"
              @click="navigateToLogin"
            >
              返回登录
            </n-button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { supabase } from '../../supabase.js'
import { useMessage } from 'naive-ui'

import { useRouter } from 'vue-router'
const router = useRouter()
const navigateTo = (name) => router.push({ name })
const message = useMessage()
const formRef = ref(null)
const loading = ref(false)
const showPassword = ref(false)
const validatingSession = ref(true)
const sessionValid = ref(false)

// 表单数据
const formData = reactive({
  newPassword: '',
  confirmPassword: ''
})

// 确认密码验证
const validateConfirmPassword = (rule, value) => {
  if (value !== formData.newPassword) {
    return false
  }
  return true
}

// 表单验证规则
const formRules = {
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码长度不能少于 6 个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, message: '两次输入的密码不一致', trigger: 'blur' }
  ]
}

// 检查URL中的错误参数
const checkUrlErrors = () => {
  const urlParams = new URLSearchParams(window.location.search)
  return urlParams.has('error')
}

// 验证会话
const validateSession = async () => {
  try {
    if (checkUrlErrors()) {
      sessionValid.value = false
      return
    }

    const { data, error } = await supabase.auth.getSession()
    if (error) throw error

    sessionValid.value = !!data.session
  } catch (error) {
    console.error('验证会话失败:', error)
    sessionValid.value = false
  } finally {
    validatingSession.value = false
  }
}

// 处理密码重置
const handleResetPassword = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
    loading.value = true

    // 设置请求超时
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('请求超时')), 10000)
    })

    const res = await Promise.race([
      supabase.auth.updateUser({
        password: formData.newPassword
      }),
      timeoutPromise
    ])
    const { error } = res

    if (error) throw error

    message.success('密码重置成功，请使用新密码登录')
    loading.value = false
    navigateTo('login')
  } catch (error) {
    console.error('密码重置失败:', error)
    message.error(error.message || '密码重置失败，请稍后重试')
    loading.value = false
  }
}

const navigateToForgotPassword = () => {
  navigateTo('forgot-password')
}

const navigateToLogin = () => {
  navigateTo('login')
}

onMounted(() => {
  validateSession()
})
</script>

<style scoped>
.reset-status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 48px 0;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.reset-invalid {
  display: block;
  padding: 8px 0;
}
</style>
