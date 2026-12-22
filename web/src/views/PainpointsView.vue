<script setup>
import { computed, onMounted, ref } from 'vue';
import { api } from '../api';
import Modal from '../components/Modal.vue';

const items = ref([]);
const painModal = ref(false);
const solModal = ref(false);
const editingPain = ref(null);
const editingSol = ref(null);
const currentPainId = ref(null);

const painFields = computed(() => editingPain.value ? [
  { key: 'title', label: '痛点标题', value: editingPain.value.title },
  { key: 'scene', label: '现象 / 背景', type: 'textarea', value: editingPain.value.scene },
  { key: 'landing', label: '落地情况', type: 'textarea', value: editingPain.value.landing }
] : []);
const solFields = computed(() => editingSol.value ? [
  { key: 'content', label: '方案内容', type: 'textarea', rows: 5, value: editingSol.value.content },
  { key: 'status', label: '状态', value: editingSol.value.status, placeholder: '如：验证中 / 已落地' },
  { key: 'is_current', label: '', type: 'checkbox', value: editingSol.value.is_current, checkLabel: '设为"当前采用"方案' }
] : []);

async function load() { items.value = await api.painpoints.list(); }
onMounted(load);

function openAddPain() { editingPain.value = { title: '', scene: '', landing: '' }; painModal.value = true; }
function openEditPain(p) { editingPain.value = { ...p }; painModal.value = true; }
async function savePain(v) {
  if (editingPain.value.id) await api.painpoints.update(editingPain.value.id, v);
  else await api.painpoints.create({ ...v, solutions: [] });
  await load();
}
async function removePain(p) {
  if (confirm(`删除痛点「${p.title}」及其所有方案？`)) { await api.painpoints.remove(p.id); await load(); }
}

function openAddSol(p) { currentPainId.value = p.id; editingSol.value = { content: '', status: '', is_current: false }; solModal.value = true; }
function openEditSol(p, s) { currentPainId.value = p.id; editingSol.value = { ...s }; solModal.value = true; }
async function saveSol(v) {
  if (editingSol.value.id) await api.painpoints.updateSolution(currentPainId.value, editingSol.value.id, v);
  else await api.painpoints.addSolution(currentPainId.value, v);
  await load();
}
async function removeSol(p, s) {
  if (confirm('删除这条解决方案？')) { await api.painpoints.removeSolution(p.id, s.id); await load(); }
}
</script>

<template>
  <div>
    <div class="view-head">
      <div>
        <div class="view-title">工作痛点库</div>
        <div class="view-desc">遇到的工作痛点持续记录，每个痛点下可追加多条解决方案与落地情况。</div>
      </div>
      <div class="view-actions"><button class="btn btn-primary" @click="openAddPain">＋ 新增痛点</button></div>
    </div>

    <div v-if="items.length" class="pain-list">
      <div v-for="p in items" :key="p.id" class="card pain-card">
        <div class="pain-head">
          <span class="pain-title">{{ p.title }}</span>
          <button class="icon-btn" @click="openEditPain(p)">✎</button>
          <button class="icon-btn" @click="removePain(p)">🗑</button>
        </div>
        <div v-if="p.scene" class="pain-scene">现象/背景：{{ p.scene }}</div>
        <div v-for="s in p.solutions" :key="s.id" class="sol-block">
          <div class="sol-head">
            <span>方案</span>
            <span v-if="s.is_current" class="sol-current">当前采用</span>
            <span>{{ s.status }}</span>
            <button class="icon-btn" @click="openEditSol(p, s)">✎</button>
            <button class="icon-btn" @click="removeSol(p, s)">🗑</button>
          </div>
          <div class="sol-content">{{ s.content }}</div>
        </div>
        <div v-if="!p.solutions.length" class="hint">暂无解决方案，点下方添加</div>
        <div style="margin-top:10px"><button class="btn btn-ghost" @click="openAddSol(p)">＋ 添加解决方案</button></div>
        <div v-if="p.landing" class="landing-block"><div class="landing-label">落地情况</div>{{ p.landing }}</div>
      </div>
    </div>
    <div v-else class="empty"><div class="empty-icon">🧩</div><div style="font-size:15px;color:var(--text)">还没有痛点记录</div><div style="margin-top:6px">点右上角新增，把工作中反复遇到的问题沉淀下来</div></div>

    <Modal v-model="painModal" :title="editingPain?.id ? '编辑痛点' : '新增痛点'" :fields="painFields" @save="savePain" />
    <Modal v-model="solModal" :title="editingSol?.id ? '编辑解决方案' : '添加解决方案'" :fields="solFields" @save="saveSol" />
  </div>
</template>
