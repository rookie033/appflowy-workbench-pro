<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWorkbenchStore } from '../stores/workbench';
import { api } from '../api';

const route = useRoute();
const router = useRouter();
const store = useWorkbenchStore();
const toast = ref('');

const navItems = [
  { name: 'daily', icon: '☑', title: '每日清单' },
  { name: 'recurring', icon: '🔁', title: '周期任务' },
  { name: 'painpoints', icon: '🧩', title: '痛点库' },
  { name: 'learning', icon: '📚', title: '学习计划' },
  { name: 'knowledge', icon: '🧠', title: '知识库' }
];
const currentTitle = computed(() => navItems.find(n => n.name === route.name)?.title || (route.name === 'settings' ? '设置' : ''));

function showToast(msg) {
  toast.value = msg;
  setTimeout(() => { toast.value = ''; }, 2200);
}

function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function exportAll() {
  const [tasks, recurring, painpoints, learning, knowledge] = await Promise.all([
    api.tasks.list(store.dailyDate), api.recurring.list(), api.painpoints.list(),
    api.learning.list(), api.knowledge.list()
  ]);
  // 全量任务跨日期：这里导出当前日期视图 + 其他集合（简易备份）
  download(`工作台备份-${store.dailyDate}.json`, JSON.stringify({
    settings: store.settings, tasks, recurring, painpoints, learning, knowledge
  }, null, 2), 'application/json');
  showToast('备份已导出');
}

async function checkReminder() {
  try {
    const r = await store.checkReminder();
    showToast(r.results?.length ? `已检查，触发 ${r.results.length} 条提醒` : '已检查，当前无需提醒');
  } catch (e) { showToast(e.message); }
}

function logout() {
  localStorage.removeItem('wb_token');
  router.push({ name: 'login' });
}

onMounted(() => store.loadSettings());
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="workspace-badge">{{ (store.settings.workspaceName || '工').slice(0, 1) }}</div>
        <div class="workspace-meta">
          <div class="workspace-name">{{ store.settings.workspaceName }}</div>
          <div class="workspace-sub">本地私有 · 数据自主</div>
        </div>
      </div>
      <nav class="nav">
        <div class="nav-section-title">工作区</div>
        <router-link v-for="n in navItems" :key="n.name" :to="{ name: n.name }" class="nav-item" :class="{ active: route.name === n.name }">
          <span class="nav-icon">{{ n.icon }}</span><span>{{ n.title }}</span>
        </router-link>
        <div class="nav-section-title">系统</div>
        <router-link :to="{ name: 'settings' }" class="nav-item" :class="{ active: route.name === 'settings' }">
          <span class="nav-icon">⚙</span><span>设置</span>
        </router-link>
      </nav>
      <div class="sidebar-footer">
        <div class="status-dot" :class="{ online: store.connected }"></div>
        <span>{{ store.connected ? '服务已连接' : '连接中…' }}</span>
        <button class="icon-btn" style="margin-left:auto" @click="logout" title="退出登录">⇥</button>
      </div>
    </aside>

    <main class="main">
      <header class="topbar">
        <div class="breadcrumb">
          <span>{{ store.settings.workspaceName }}</span>
          <span class="crumb-sep">/</span>
          <span class="crumb-current">{{ currentTitle }}</span>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-ghost" @click="checkReminder">🔔 检查提醒</button>
          <button class="btn btn-ghost" @click="exportAll">⬇ 导出</button>
        </div>
      </header>
      <div class="view-container">
        <router-view />
      </div>
    </main>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>
