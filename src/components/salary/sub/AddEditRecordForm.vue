<template>
  <div class="record-form">
    <n-form label-placement="top">
      <n-form-item label="金额（元）">
        <n-input v-model:value="form.amount" type="number" placeholder="请输入金额" />
      </n-form-item>
      <n-form-item label="类型">
        <n-select v-model:value="form.type" :options="typeOptions" />
      </n-form-item>
      <n-form-item label="日期">
        <n-date-picker v-model:value="form.record_date" style="width: 100%" />
      </n-form-item>
      <n-form-item label="描述">
        <n-input v-model:value="form.description" type="textarea" placeholder="选填，例如：2026 年 12 月工资" />
      </n-form-item>
      <div class="form-actions">
        <n-button @click="$emit('cancel')">取消</n-button>
        <n-button type="primary" @click="handleSubmit">提交</n-button>
      </div>
    </n-form>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps(['record'])
const emit = defineEmits(['submit', 'cancel'])

const form = ref(props.record ? { ...props.record } : {
  amount: null,
  type: 'salary',
  record_date: new Date(),
  description: ''
})

const typeOptions = [
  { label: '月薪', value: 'salary' },
  { label: '年终奖', value: 'bonus' }
]

const handleSubmit = () => {
  // 日期统一由 salaryService 用本地日期格式化
  emit('submit', { ...form.value })
}
</script>

<style scoped>
.record-form {
  max-width: 420px;
  margin: 0 auto;
  padding-top: 4px;
}

:deep(.n-form-item) {
  margin-bottom: 16px;
}

:deep(.n-form-item-label) {
  font-weight: 500;
  color: var(--color-text);
  font-size: 13px;
  padding-bottom: 6px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
}
</style>
