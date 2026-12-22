<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { api } from '../api';
import Modal from '../components/Modal.vue';

const items = ref([]);
const keyword = ref('');
const modalOpen = ref(false);
const editing = ref(null);
let timer = null;

const editFields = computed(() => editing.value ? [
  { key: 'title', label: '问题 / 标题', value: editing.value.title, placeholder: '如：QAD 导入中文乱码怎么处理' },
  { key: 'category', label: '分类', value: editing.value.category },
  { key: 'tags', label: '标签（逗号分隔）', value: (editing.value.tags || []).join(',') },
  { key: 'content', label: '内容 / 解决方案', type: 'textarea', rows: 7, value: editing.value.content }
] : []);

async function load() { items.value = await api.knowledge.list(keyword.value); }
onMounted(load);
watch(keyword, () => { clearTimeout(timer); timer = setTimeout(load, 250); });

function openAdd() { editing.value = { title: '', category: '运维', tags: [], content: '' }; modalOpen.value = true; }
function openEdit(k) { editing.value = { ...k }; modalOpen.value = true; }
async function save(v) {
  const payload = { title: v.title.trim(), category: v.category, tags: v.tags.split(',').map(t => t.trim()).filter(Boolean), content: v.content };
  if (editing.value.id) await api.knowledge.update(editing.value.id, payload);
  else await api.knowledge.create(payload);
  await load();
}
async function remove(k) {
  if (confirm(`删除知识条目「${k.title}」？`)) { await api.knowledge.remove(k.id); await load(); }
}

function exportKB() {
  const text = items.value.map((k, i) =>
    `### ${i + 1}. ${k.title}\n\n分类：${k.category || ''}\n标签：${(k.tags || []).join('、')}\n\n${k.content}\n`
  ).join('\n---\n\n');
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '知识库语料.md';
  a.click();
  URL.revokeObjectURL(a.href);
}
</script>

<template>
  <div>
    <div class="view-head">
      <div>
        <div class="view-title">运维知识库</div>
        <div class="view-desc">沉淀运维小问题与解决方案。后续可导出接入 MaxKB 训练智能体、嵌入飞书问答。</div>
      </div>
      <div class="view-actions">
        <button class="btn" @click="exportKB">⬇ 导出训练语料</button>
        <button class="btn btn-primary" @click="openAdd">＋ 新增条目</button>
      </div>
    </div>

    <div class="toolbar">
      <input v-model="keyword" class="form-input" style="flex:1;max-width:420px" placeholder="🔍 搜索标题/分类/标签/内容…">
      <span class="stat-pill">共 <b>{{ items.length }}</b> 条</span>
    </div>

    <div v-if="items.length" class="pain-list">
      <div v-for="k in items" :key="k.id" class="card pain-card">
        <div class="pain-head">
          <span class="pain-title">{{ k.title }}</span>
          <span v-if="k.category" class="tag">{{ k.category }}</span>
          <button class="icon-btn" @click="openEdit(k)">✎</button>
          <button class="icon-btn" @click="remove(k)">🗑</button>
        </div>
        <div class="pain-scene">{{ k.content }}</div>
        <div class="task-meta">
          <span v-for="t in k.tags" :key="t" class="tag low">#{{ t }}</span>
          <span v-if="k.updated_at" class="tag">更新 {{ new Date(k.updated_at).toLocaleDateString() }}</span>
        </div>
      </div>
    </div>
    <div v-else class="empty"><div class="empty-icon">🧠</div><div style="font-size:15px;color:var(--text)">{{ keyword ? '没有匹配的条目' : '知识库是空的' }}</div><div style="margin-top:6px">{{ keyword ? '换个关键词试试' : '把遇到过的运维问题和解决办法记下来' }}</div></div>

    <Modal v-model="modalOpen" :title="editing?.id ? '编辑知识条目' : '新增知识条目'" :fields="editFields" @save="save" />
  </div>
</template>
