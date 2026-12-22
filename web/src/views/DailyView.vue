<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useWorkbenchStore } from '../stores/workbench';
import { api } from '../api';
import Modal from '../components/Modal.vue';

const store = useWorkbenchStore();
const tasks = ref([]);
const quickTitle = ref('');
const quickPriority = ref('mid');
const quickCategory = ref('运维');
const modalOpen = ref(false);
const editing = ref(null);
let dragId = null;

const STATUS_COLS = [
  { key: 'todo', label: '待办' }, { key: 'doing', label: '进行中' },
  { key: 'verify', label: '待验证' }, { key: 'done', label: '已完成' }
];
const PRIORITIES = [{ value: 'high', label: '高' }, { value: 'mid', label: '中' }, { value: 'low', label: '低' }];
const CATEGORIES = ['绩效系统', 'QAD导入', '运维', '学习', '其他'];

const doneCount = computed(() => tasks.value.filter(t => t.done).length);
const pendingCount = computed(() => tasks.value.length - doneCount.value);
const editFields = computed(() => editing.value ? [
  { key: 'title', label: '任务内容', value: editing.value.title },
  { key: 'date', label: '日期', type: 'date', value: editing.value.task_date },
  { key: 'status', label: '状态', type: 'select', value: editing.value.status, options: STATUS_COLS.map(c => ({ value: c.key, label: c.label })) },
  { key: 'priority', label: '优先级', type: 'select', value: editing.value.priority, options: PRIORITIES },
  { key: 'category', label: '分类', type: 'select', value: editing.value.category, options: CATEGORIES },
  { key: 'note', label: '备注', type: 'textarea', value: editing.value.note }
] : []);

async function load() { tasks.value = await api.tasks.list(store.dailyDate); }
onMounted(load);
watch(() => store.dailyDate, load);

async function add(targetDate) {
  const title = quickTitle.value.trim();
  if (!title) return;
  await api.tasks.create({ title, date: targetDate || store.dailyDate, priority: quickPriority.value, category: quickCategory.value, status: 'todo', done: false });
  quickTitle.value = '';
  await load();
}

async function toggle(t) {
  const done = !t.done;
  await api.tasks.update(t.id, { done, status: done ? 'done' : 'todo' });
  await load();
}

function openEdit(t) { editing.value = { ...t, date: t.task_date }; modalOpen.value = true; }
async function saveEdit(v) {
  await api.tasks.update(editing.value.id, { ...v, date: v.date, done: v.status === 'done' });
  await load();
}
async function remove(t) {
  if (confirm(`删除任务「${t.title}」？`)) { await api.tasks.remove(t.id); await load(); }
}

function onDragStart(e, t) { dragId = t.id; e.dataTransfer.effectAllowed = 'move'; }
async function onDrop(e, colKey) {
  e.preventDefault();
  if (!dragId) return;
  const patch = { status: colKey, done: colKey === 'done' };
  await api.tasks.update(dragId, patch);
  dragId = null;
  await load();
}
function shiftDate(days) {
  const d = new Date(store.dailyDate + 'T00:00:00');
  d.setDate(d.getDate() + days);
  store.dailyDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function today() {
  store.dailyDate = new Date().toLocaleDateString('sv-SE');
}
</script>

<template>
  <div>
    <div class="view-head">
      <div>
        <div class="view-title">每日清单</div>
        <div class="view-desc">前一天晚上或当天早上写下任务，完成后勾选。17:30 自动提醒未完成项。</div>
      </div>
    </div>

    <div class="toolbar">
      <div class="date-nav">
        <button class="btn btn-ghost" @click="shiftDate(-1)">◀</button>
        <input type="date" v-model="store.dailyDate">
        <button class="btn btn-ghost" @click="shiftDate(1)">▶</button>
        <button class="btn btn-ghost" @click="today">今天</button>
      </div>
      <div class="stats">
        <span class="stat-pill">今日 <b>{{ tasks.length }}</b></span>
        <span class="stat-pill">已完成 <b>{{ doneCount }}</b></span>
        <span class="stat-pill">未完成 <b>{{ pendingCount }}</b></span>
      </div>
    </div>

    <div class="quick-add">
      <input type="text" v-model="quickTitle" placeholder="输入任务，回车添加…" @keyup.enter="add()">
      <select v-model="quickPriority"><option v-for="p in PRIORITIES" :key="p.value" :value="p.value">优先级:{{ p.label }}</option></select>
      <select v-model="quickCategory"><option v-for="c in CATEGORIES" :key="c">{{ c }}</option></select>
      <button class="btn btn-primary" @click="add()">＋ 添加</button>
      <button class="btn" @click="add(new Date(new Date(store.dailyDate).getTime() + 86400000).toLocaleDateString('sv-SE'))">＋ 明天</button>
    </div>

    <div class="kanban">
      <div v-for="col in STATUS_COLS" :key="col.key" class="kanban-col" :class="col.key"
           @dragover.prevent @drop="onDrop($event, col.key)">
        <div class="kanban-col-head">
          <span class="kanban-col-title">{{ col.label }}</span>
          <span class="kanban-col-count">{{ tasks.filter(t => (t.status || 'todo') === col.key).length }}</span>
        </div>
        <div v-for="t in tasks.filter(t => (t.status || 'todo') === col.key)" :key="t.id"
             class="task-card" :class="{ done: t.done }" draggable="true"
             @dragstart="onDragStart($event, t)" @dragend="dragId = null">
          <div class="task-row">
            <div class="task-check" :class="{ checked: t.done }" @click="toggle(t)">✓</div>
            <div class="task-title">{{ t.title }}</div>
            <div class="task-actions">
              <button class="icon-btn" @click="openEdit(t)" title="编辑">✎</button>
              <button class="icon-btn" @click="remove(t)" title="删除">🗑</button>
            </div>
          </div>
          <div class="task-meta">
            <span class="tag" :class="t.priority">{{ ({ high: '高', mid: '中', low: '低' })[t.priority] || '中' }}</span>
            <span v-if="t.category" class="tag">{{ t.category }}</span>
            <span v-if="t.note" class="tag" :title="t.note">📝</span>
          </div>
        </div>
        <div v-if="!tasks.some(t => (t.status || 'todo') === col.key)" style="color:var(--text-faint);font-size:12px;text-align:center;padding:16px 0">拖拽任务到此</div>
      </div>
    </div>

    <Modal v-model="modalOpen" title="编辑任务" :fields="editFields" @save="saveEdit" />
  </div>
</template>
