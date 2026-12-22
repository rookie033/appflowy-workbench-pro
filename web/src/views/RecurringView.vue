<script setup>
import { computed, onMounted, ref } from 'vue';
import { api } from '../api';
import Modal from '../components/Modal.vue';

const items = ref([]);
const modalOpen = ref(false);
const editing = ref(null);
const today = new Date().toLocaleDateString('sv-SE');

const typeLabel = { monthly: '每月', biweekly: '每半月', weekly: '每周', daily: '每天' };
const weekCN = ['日', '一', '二', '三', '四', '五', '六'];

function ruleDetail(r) {
  if (!r) return '-';
  if (r.type === 'monthly') return `每月 ${r.dayOfMonth} 日`;
  if (r.type === 'biweekly') return `每半月（基准 ${r.anchorDate || '-'}）`;
  if (r.type === 'weekly') return `每周 ${(r.weekdays || []).map(d => weekCN[d]).join('、')}`;
  if (r.type === 'daily') return '每天';
  return '-';
}

const editFields = computed(() => editing.value ? [
  { key: 'title', label: '任务名称', value: editing.value.title, placeholder: '如：月中提交审批单' },
  { key: 'type', label: '重复类型', type: 'select', value: editing.value.rule?.type || 'monthly', options: [
    { value: 'monthly', label: '每月' }, { value: 'biweekly', label: '每半月（每14天）' },
    { value: 'weekly', label: '每周' }, { value: 'daily', label: '每天' }] },
  { key: 'dayOfMonth', label: '每月几日（仅"每月"）', type: 'number', value: editing.value.rule?.dayOfMonth || 15 },
  { key: 'anchorDate', label: '基准日期（仅"每半月"）', type: 'date', value: editing.value.rule?.anchorDate || today },
  { key: 'weekdays', label: '每周几（仅"每周"，逗号分隔，0=周日）', value: (editing.value.rule?.weekdays || [1]).join(','), placeholder: '如 1,3,5' },
  { key: 'time', label: '提醒时间', type: 'time', value: editing.value.time || '09:00' },
  { key: 'enabled', label: '', type: 'checkbox', value: editing.value.enabled !== false, checkLabel: '启用' },
  { key: 'note', label: '备注', type: 'textarea', value: editing.value.note }
] : []);

async function load() { items.value = await api.recurring.list(); }
onMounted(load);

function openAdd() { editing.value = { title: '', rule: { type: 'monthly', dayOfMonth: 15 }, time: '09:00', enabled: true }; modalOpen.value = true; }
function openEdit(r) { editing.value = { ...r }; modalOpen.value = true; }
async function save(v) {
  const rule = { type: v.type };
  if (v.type === 'monthly') rule.dayOfMonth = Number(v.dayOfMonth) || 15;
  if (v.type === 'biweekly') rule.anchorDate = v.anchorDate || today;
  if (v.type === 'weekly') rule.weekdays = v.weekdays.split(',').map(x => Number(x.trim())).filter(x => !isNaN(x) && x >= 0 && x <= 6);
  const payload = { title: v.title.trim(), rule, time: v.time, enabled: v.enabled, note: v.note };
  if (editing.value.id) await api.recurring.update(editing.value.id, payload);
  else await api.recurring.create(payload);
  await load();
}
async function remove(r) {
  if (confirm(`删除周期任务「${r.title}」？`)) { await api.recurring.remove(r.id); await load(); }
}
</script>

<template>
  <div>
    <div class="view-head">
      <div>
        <div class="view-title">周期任务</div>
        <div class="view-desc">固定周期事项（月中审批单、半月服务器重启等），到期自动通过飞书提醒你。</div>
      </div>
      <div class="view-actions"><button class="btn btn-primary" @click="openAdd">＋ 新增周期任务</button></div>
    </div>

    <table v-if="items.length" class="data-table">
      <thead><tr><th>任务</th><th>类型</th><th>规则</th><th>提醒时间</th><th>状态</th><th>上次触发</th><th></th></tr></thead>
      <tbody>
        <tr v-for="r in items" :key="r.id">
          <td><b>{{ r.title }}</b><div v-if="r.note" class="hint">{{ r.note }}</div></td>
          <td><span class="tag">{{ typeLabel[r.rule?.type] || '-' }}</span></td>
          <td>{{ ruleDetail(r.rule) }}</td>
          <td>{{ r.time }}</td>
          <td><span v-if="r.enabled" class="tag low">启用中</span><span v-else class="tag">已停用</span></td>
          <td>{{ r.last_fired || '未触发' }}</td>
          <td>
            <button class="icon-btn" @click="openEdit(r)">✎</button>
            <button class="icon-btn" @click="remove(r)">🗑</button>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-else class="empty"><div class="empty-icon">🔁</div><div style="font-size:15px;color:var(--text)">还没有周期任务</div><div style="margin-top:6px">点右上角新增一个，如"每月15日提交审批单"</div></div>

    <Modal v-model="modalOpen" :title="editing?.id ? '编辑周期任务' : '新增周期任务'" :fields="editFields" @save="save" />
  </div>
</template>
