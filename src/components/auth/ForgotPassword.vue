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
          <h2>忘记密码<br>不是问题。</h2>
          <p>输入注册邮箱，我们会发送一封<br>重置密码的邮件给你。</p>
          <div class="auth-points">
            <div><span class="check" aria-hidden="true">✓</span> 重置链接 24 小时内有效</div>
            <div><span class="check" aria-hidden="true">✓</span> 不会影响你已有的数据</div>
          </div>
        </div>

        <div class="auth-aside-footer">安全 · 私密 · 数据只属于你</div>
      </section>

      <section class="auth-main">
        <div class="auth-form-card">
          <h1>找回密码</h1>
          <p class="auth-subtitle">填写注册邮箱，接收重置链接</p>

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
                placeholder="请输入注册邮箱"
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
                @click="handleSendResetLink"
              >
                发送重置链接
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
              返回登录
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

const formData = reactive({
  email: ''
})

const formRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
  ]
}

const handleSendResetLink = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
    loading.value = true

    const { error } = await supabase.auth.resetPasswordForEmail(formData.email)

    if (error) {
      throw error
    }

    message.success('重置链接已发送，请检查邮箱')
    navigateTo('login')
  } catch (error) {
    if (error.name === 'ValidateError') {
      return
    }
    message.error(error.message || '发送失败，请稍后重试')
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
