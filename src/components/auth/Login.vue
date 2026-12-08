<template>
  <div class="auth-layout">
    <!-- 左侧品牌区 -->
    <section class="auth-brand">
      <div class="brand-top">
        <div class="brand-mark">M</div>
        <span>Mega Rich</span>
      </div>
      <div class="brand-body">
        <h2>把钱的去向，<br>看得一清二楚。</h2>
        <p>结余追踪、月薪记录、数据洞察。<br>一个安静清晰的地方，管好你的每一笔钱。</p>
        <div class="brand-points">
          <div><span class="check">✓</span> 三级分类结余管理</div>
          <div><span class="check">✓</span> 月薪与年终奖记录</div>
          <div><span class="check">✓</span> 数据洞察与异常提醒</div>
        </div>
      </div>
      <div class="brand-footer">安全 · 私密 · 数据只属于你</div>
    </section>

    <!-- 右侧表单区 -->
    <section class="auth-form">
      <div class="form-card">
        <h1>欢迎回来</h1>
        <p class="form-subtitle">登录账户，继续管理你的资产</p>

        <n-form
            ref="formRef"
            :model="formData"
            :rules="formRules"
            layout="vertical"
            class="login-form"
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
                placeholder="请输入密码"
                size="large"
            >
              <template #suffix>
                <n-button text type="primary" :disabled="loading" @click="showPassword = !showPassword" size="small">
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
            <n-button type="primary" block size="large" :loading="loading" @click="handleLogin">
              登录
            </n-button>
          </n-form-item>
        </n-form>

        <div class="form-links">
          <n-button text type="primary" :disabled="loading" @click="navigateToForgotPassword">忘记密码</n-button>
          <span class="link-divider"></span>
          <n-button text type="primary" :disabled="loading" @click="navigateToRegister">注册账号</n-button>
        </div>
      </div>
    </section>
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
.auth-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: calc(100vh - 160px);
}

/* 左侧品牌区 */
.auth-brand {
  display: flex;
  flex-direction: column;
  padding: 56px 64px;
  background: linear-gradient(160deg, var(--color-brand-soft) 0%, var(--color-bg-card) 70%);
  border-right: 1px solid var(--color-border);
}

.brand-top {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--color-brand);
  color: #fff;
  font-size: 18px;
  font-weight: 700;
}

.brand-body {
  margin: auto 0;
}

.brand-body h2 {
  font-size: clamp(32px, 3.4vw, 46px);
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: var(--color-text);
  margin: 0 0 20px;
  font-weight: 700;
}

.brand-body > p {
  font-size: 15px;
  line-height: 1.8;
  color: var(--color-text-secondary);
  margin: 0 0 40px;
}

.brand-points {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.brand-points div {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: var(--color-text-secondary);
}

.check {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-brand) 12%, transparent);
  color: var(--color-brand);
  font-size: 12px;
  font-weight: 700;
}

.brand-footer {
  font-size: 12px;
  color: var(--color-text-muted);
}

/* 右侧表单区 */
.auth-form {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 32px;
  background: var(--color-bg-page);
}

.form-card {
  width: 100%;
  max-width: 380px;
}

.form-card h1 {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text);
  margin: 0 0 8px;
}

.form-subtitle {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0 0 32px;
}

.login-form :deep(.n-form-item-label) {
  color: var(--color-text);
  font-weight: 500;
}

.form-links {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 24px;
}

.link-divider {
  width: 1px;
  height: 14px;
  background: var(--color-border);
}

@media (max-width: 860px) {
  .auth-layout {
    grid-template-columns: 1fr;
    min-height: calc(100vh - 120px);
  }
  .auth-brand { display: none; }
  .auth-form { padding: 40px 20px; }
}
</style>
