<script setup>
import { computed, onMounted, ref } from 'vue';
import { api } from '../api';
import Modal from '../components/Modal.vue';

const items = ref([]);
const modalOpen = ref(false);
const editing = ref(null);

const COLS = [
  { key: 'want', label: '想学' }, { key: 'learning', label: '学习中' },
  { key: 'mastered', label: '已掌握' }, { key: 'paused', label: '搁置' }
];
const editFields = computed(() => editing.value ? [
  { key: 'title', label: '学习主题', value: editing.value.title, placeholder: '如：Ollama / Qwen3 / Dify' },
  { key: 'status', label: '状态', type: 'select', value: editing.value.status, options: COLS.map(c => ({ value: c.key, label: c.label })) },
  { key: 'progress', label: '进度 (%)', type: 'number', value: editing.value.progress },
  { key: 'category', label: '分类', value: editing.value.category },
  { key: 'source', label: '资料链接', value: editing.value.source, placeholder: 'https://...' },
  { key: 'targetDate', label: '目标日期', type: 'date', value: editing.value.target_date },
  { key: 'note', label: '笔记', type: 'textarea', value: editing.value.note }
] : []);

async function load() { items.value = await api.learning.list(); }
onMounted(load);

function openAdd() { editing.value = { title: '', status: 'want', progress: 0, category: 'AI' }; modalOpen.value = true; }
function openEdit(x) { editing.value = { ...x, targetDate: x.target_date }; modalOpen.value = true; }
async function save(v) {
  const payload = { ...v, progress: Math.max(0, Math.min(100, Number(v.progress) || 0)) };
  if (editing.value.id) await api.learning.update(editing.value.id, payload);
  else await api.learning.create(payload);
  await load();
}
async function remove(x) {
  if (confirm(`删除学习项「${x.title}」？`)) { await api.learning.remove(x.id); await load(); }
}
</script>

<template>
  <div>
    <div class="view-head">
      <div>
        <div class="view-title">学习计划</div>
        <div class="view-desc">列举要学习的内容（如国外 AI 软件、模型），用看板追踪状态与进度。</div>
      </div>
      <div class="view-actions"><button class="btn btn-primary" @click="openAdd">＋ 新增学习项</button></div>
    </div>

    <div class="toolbar"><div class="stats">
      <span class="stat-pill">想学 <b>{{ items.filter(x => x.status === 'want').length }}</b></span>
      <span class="stat-pill">学习中 <b>{{ items.filter(x => x.status === 'learning').length }}</b></span>
      <span class="stat-pill">已掌握 <b>{{ items.filter(x => x.status === 'mastered').length }}</b></span>
    </div></div>

    <div class="kanban">
      <div v-for="col in COLS" :key="col.key" class="kanban-col" :class="col.key">
        <div class="kanban-col-head">
          <span class="kanban-col-title">{{ col.label }}</span>
          <span class="kanban-col-count">{{ items.filter(x => x.status === col.key).length }}</span>
        </div>
        <div v-for="x in items.filter(x => x.status === col.key)" :key="x.id" class="task-card">
          <div class="task-row">
            <div class="task-title"><b>{{ x.title }}</b></div>
            <div class="task-actions">
              <button class="icon-btn" @click="openEdit(x)">✎</button>
              <button class="icon-btn" @click="remove(x)">🗑</button>
            </div>
          </div>
          <div class="progress-wrap" style="margin-top:10px">
            <div class="progress-bar"><div class="progress-fill" :style="{ width: x.progress + '%' }"></div></div>
            <span class="progress-num">{{ x.progress }}%</span>
          </div>
          <div class="task-meta">
            <span v-if="x.category" class="tag">{{ x.category }}</span>
            <span v-if="x.target_date" class="tag">目标 {{ x.target_date }}</span>
            <a v-if="x.source" class="tag" :href="x.source" target="_blank" rel="noopener">资料↗</a>
          </div>
          <div v-if="x.note" class="hint" style="margin-top:6px">{{ x.note }}</div>
        </div>
        <div v-if="!items.some(x => x.status === col.key)" style="color:var(--text-faint);font-size:12px;text-align:center;padding:16px 0">暂无</div>
      </div>
    </div>

    <Modal v-model="modalOpen" :title="editing?.id ? '编辑学习项' : '新增学习项'" :fields="editFields" @save="save" />
  </div>
</template>
