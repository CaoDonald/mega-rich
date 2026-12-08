import { supabase } from '../supabase.js'
import { toDateString } from '../utils/date.js'

async function requireUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('请先登录')
  return user
}

/** 不做 getUser：列表页在 auth 守卫之后，直接按 RLS 读取 */
export async function fetchHcmRecords() {
  const { data, error } = await supabase
    .from('hcm_salary_raw')
    .select('year_month, raw_data, gross_pay, net_pay, source, fetched_at')
    .order('year_month', { ascending: false })
  if (error) throw error
  return data || []
}

export async function fetchRecords() {
  const { data, error } = await supabase
    .from('salary_records')
    .select('*')
    .order('record_date', { ascending: false })
  if (error) throw error
  return data || []
}

export async function addRecord(formData) {
  const user = await requireUser()
  const { data, error } = await supabase
    .from('salary_records')
    .insert({ ...formData, user_id: user.id, record_date: toDateString(formData.record_date) })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateRecord(formData) {
  const user = await requireUser()
  const { data, error } = await supabase
    .from('salary_records')
    .update({
      amount: formData.amount,
      type: formData.type,
      record_date: toDateString(formData.record_date),
      description: formData.description
    })
    .eq('id', formData.id)
    .eq('user_id', user.id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteRecord(id) {
  const user = await requireUser()
  const { error } = await supabase
    .from('salary_records')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) throw error
}

export async function batchInsertRecords(records) {
  const user = await requireUser()
  const rows = records.map(record => ({
    ...record,
    user_id: user.id,
    record_date: toDateString(record.record_date)
  }))
  const batchSize = 50
  for (let i = 0; i < rows.length; i += batchSize) {
    const { error } = await supabase.from('salary_records').insert(rows.slice(i, i + batchSize))
    if (error) throw new Error(`插入失败: ${error.message}`)
  }
}
