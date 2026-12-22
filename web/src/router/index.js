import { createRouter, createWebHistory } from 'vue-router';
import AppLayout from '../views/AppLayout.vue';

const routes = [
  { path: '/login', name: 'login', component: () => import('../views/LoginView.vue') },
  {
    path: '/',
    component: AppLayout,
    redirect: '/daily',
    children: [
      { path: 'daily', name: 'daily', component: () => import('../views/DailyView.vue'), meta: { title: '每日清单', icon: '☑' } },
      { path: 'recurring', name: 'recurring', component: () => import('../views/RecurringView.vue'), meta: { title: '周期任务', icon: '🔁' } },
      { path: 'painpoints', name: 'painpoints', component: () => import('../views/PainpointsView.vue'), meta: { title: '痛点库', icon: '🧩' } },
      { path: 'learning', name: 'learning', component: () => import('../views/LearningView.vue'), meta: { title: '学习计划', icon: '📚' } },
      { path: 'knowledge', name: 'knowledge', component: () => import('../views/KnowledgeView.vue'), meta: { title: '知识库', icon: '🧠' } },
      { path: 'settings', name: 'settings', component: () => import('../views/SettingsView.vue'), meta: { title: '设置', icon: '⚙' } }
    ]
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('wb_token');
  if (to.name !== 'login' && !token) return next({ name: 'login' });
  if (to.name === 'login' && token) return next({ name: 'daily' });
  next();
});

export default router;
