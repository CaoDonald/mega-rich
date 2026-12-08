<template>
  <div class="page-shell settings-page">
    <header class="page-header">
      <div class="page-heading">
        <h1>账户设置</h1>
        <p>管理你的个人信息与登录密码</p>
      </div>
    </header>

    <div class="settings-grid">
      <!-- 基本信息 -->
      <section class="panel">
        <div class="panel-head">
          <div class="panel-title">
            <h2>基本信息</h2>
            <span>头像、姓名与联系方式</span>
          </div>
        </div>
        <div class="panel-body">
          <n-form
            ref="formRef"
            :model="formData"
            :rules="formRules"
            layout="vertical"
            class="settings-form"
          >
            <div class="avatar-row">
              <input
                type="file"
                id="avatar-upload-input"
                accept="image/jpeg, image/png"
                style="display: none"
                @change="handleAvatarUpload"
              />
              <button type="button" class="avatar-trigger" @click="triggerAvatarUpload" aria-label="上传头像">
                <n-avatar
                  :size="64"
                  :src="avatarPreview || storedAvatarSrc"
                  fallback-src="https://www.naiveui.com/assets/naivelogo-BdDVTUmz.svg"
                  class="avatar"
                />
                <span class="avatar-hint">更换头像</span>
              </button>
              <div v-if="avatarUploading" class="avatar-upload-status">
                <n-spin size="small" />
                <span>上传中…</span>
              </div>
            </div>

            <n-form-item label="姓名" path="username">
              <n-input
                v-model:value="formData.username"
                placeholder="请输入姓名"
                :disabled="loading"
              />
            </n-form-item>

            <n-form-item label="邮箱" path="email">
              <n-input
                v-model:value="formData.email"
                type="email"
                placeholder="请输入邮箱"
                :disabled="loading"
              />
            </n-form-item>

            <n-form-item label="手机号码" path="phone">
              <n-input
                v-model:value="formData.phone"
                placeholder="请输入手机号码"
                :disabled="loading"
              />
            </n-form-item>

            <n-form-item class="form-submit">
              <n-button
                type="primary"
                :loading="loading"
                @click="handleSave"
              >
                保存设置
              </n-button>
            </n-form-item>
          </n-form>
        </div>
      </section>

      <!-- 密码设置 -->
      <section class="panel">
        <div class="panel-head">
          <div class="panel-title">
            <h2>密码设置</h2>
            <span>定期更换密码更安全</span>
          </div>
        </div>
        <div class="panel-body">
          <n-form
            ref="passwordFormRef"
            :model="passwordData"
            :rules="passwordRules"
            layout="vertical"
            class="settings-form"
          >
            <n-form-item label="当前密码" path="currentPassword">
              <n-input
                v-model:value="passwordData.currentPassword"
                type="password"
                placeholder="请输入当前密码"
                :disabled="loading"
              />
            </n-form-item>

            <n-form-item label="新密码" path="newPassword">
              <n-input
                v-model:value="passwordData.newPassword"
                type="password"
                placeholder="请输入新密码"
                :disabled="loading"
              />
            </n-form-item>

            <n-form-item label="确认新密码" path="confirmPassword">
              <n-input
                v-model:value="passwordData.confirmPassword"
                type="password"
                placeholder="请再次输入新密码"
                :disabled="loading"
              />
            </n-form-item>

            <n-form-item class="form-submit">
              <n-button
                type="primary"
                :loading="loading"
                @click="handleChangePassword"
              >
                修改密码
              </n-button>
            </n-form-item>
          </n-form>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, inject, watch } from 'vue'
import { supabase } from '../../supabase.js'
import { useMessage } from 'naive-ui'

import { useRouter } from 'vue-router'
const router = useRouter()
const navigateTo = (name) => router.push({ name })
const loadUser = inject('loadUser')
const message = useMessage()
const formRef = ref(null)
const passwordFormRef = ref(null)
const loading = ref(false)
const avatarUploading = ref(false)
const avatarPreview = ref('')
const storedAvatarSrc = ref('')

// 加载头像方法
const loadStoredAvatar = async () => {
  if (formData.avatar_url) {
    try {
      const path = formData.avatar_url.split('/avatars/')[1]
      if (path) {
        const { data, error } = await supabase.storage.from('avatars').download(path)
        if (error) throw error
        storedAvatarSrc.value = URL.createObjectURL(data)
      }
    } catch (error) {
      console.error('加载头像失败:', error)
      storedAvatarSrc.value = ''
    }
  } else {
    storedAvatarSrc.value = ''
  }
}

// 表单数据
const formData = reactive({
  username: '',
  email: '',
  phone: '',
  avatar_url: ''
})

// 监听头像URL变化，重新加载头像
watch(() => formData.avatar_url, (newUrl) => {
  if (newUrl) {
    loadStoredAvatar()
  } else {
    storedAvatarSrc.value = ''
  }
})

// 密码表单数据
const passwordData = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 表单验证规则
const formRules = {
  username: [
    { required: true, message: '请输入姓名', trigger: 'blur' },
    { min: 2, max: 20, message: '姓名长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
  ],
  phone: [
    { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号码', trigger: 'blur' }
  ]
}

// 确认密码验证
const validateConfirmPassword = (rule, value) => {
  if (value !== passwordData.newPassword) {
    return false
  }
  return true
}

// 密码强度验证
const validatePasswordStrength = () => {
  return true
}

// 密码表单验证规则
const passwordRules = {
  currentPassword: [
    { required: true, message: '请输入当前密码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { validator: validatePasswordStrength, message: '密码强度不符合要求', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, message: '两次输入的密码不一致', trigger: 'blur' }
  ]
}

// 加载用户信息
const loadUserInfo = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      navigateTo('login')
      return
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) throw error

    formData.username = profile.username || ''
    formData.email = user.email || ''
    formData.phone = profile.phone || ''
    formData.avatar_url = profile.avatar_url || ''
  } catch (error) {
    console.error('加载用户信息失败:', error)
    message.error('加载用户信息失败')
  }
}

// 保存用户设置
const handleSave = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
    loading.value = true

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('用户未登录')
    }

    if (formData.email !== user.email) {
      const { error: emailError } = await supabase.auth.updateUser({
        email: formData.email
      })

      if (emailError) throw emailError

      message.info('邮箱修改请求已发送，请检查邮箱确认修改，注意需要同时确认新旧邮箱')
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        username: formData.username,
        phone: formData.phone,
        avatar_url: formData.avatar_url,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)

    if (error) throw error

    if (formData.email === user.email) {
      message.success('设置保存成功')
    }
  } catch (error) {
    console.error('保存设置失败:', error)
    message.error(error.message || '保存设置失败')
  } finally {
    loading.value = false
  }
}

// 修改密码
const handleChangePassword = async () => {
  if (!passwordFormRef.value) return

  try {
    await passwordFormRef.value.validate()
    loading.value = true

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('用户未登录')
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: passwordData.currentPassword
    })

    if (signInError) {
      throw new Error('原密码输入错误')
    }

    const { error } = await supabase.auth.updateUser({
      password: passwordData.newPassword
    })

    if (error) throw error

    message.success('密码修改成功')

    passwordData.currentPassword = ''
    passwordData.newPassword = ''
    passwordData.confirmPassword = ''
  } catch (error) {
    console.error('修改密码失败:', error)
    message.error(error.message || '修改密码失败')
  } finally {
    loading.value = false
  }
}

// 触发头像上传
const triggerAvatarUpload = () => {
  document.getElementById('avatar-upload-input').click()
}

// 处理头像上传
const handleAvatarUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  if (file.size > 5 * 1024 * 1024) {
    message.error('头像文件大小不能超过5MB')
    return
  }

  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    message.error('只支持JPG和PNG格式的图片')
    return
  }

  try {
    avatarUploading.value = true

    const reader = new FileReader()
    reader.onload = (e) => {
      avatarPreview.value = e.target.result
    }
    reader.readAsDataURL(file)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('用户未登录')
    }

    const fileName = `${user.id}/${Date.now()}-${file.name}`

    const { error: uploadError } = await supabase
      .storage
      .from('avatars')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true
      })

    if (uploadError) throw uploadError

    const { data: { publicUrl } } = supabase
      .storage
      .from('avatars')
      .getPublicUrl(fileName)

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        avatar_url: publicUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)

    if (updateError) throw updateError

    formData.avatar_url = publicUrl
    await loadUser()
    message.success('头像上传成功')
  } catch (error) {
    console.error('头像上传失败:', error)
    message.error('头像上传失败')
    avatarPreview.value = ''
  } finally {
    avatarUploading.value = false
    event.target.value = ''
  }
}

onMounted(() => {
  loadUserInfo()
})
</script>

<style scoped>
.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-items: stretch;
}

.settings-grid .panel {
  display: flex;
  flex-direction: column;
}

.settings-grid .panel-body {
  flex: 1;
}

.settings-form {
  padding-top: 16px;
}

.avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--color-border);
}

.avatar-trigger {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  border-radius: 50%;
}

.avatar {
  border: 1px solid var(--color-border);
}

.avatar-hint {
  font-size: 13px;
  color: var(--color-brand);
  font-weight: 500;
}

.avatar-upload-status {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-muted);
  font-size: 12px;
}

.form-submit {
  margin-top: 8px;
  margin-bottom: 0;
}

@media (max-width: 900px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>
