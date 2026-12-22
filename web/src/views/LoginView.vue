<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api';

const router = useRouter();
const username = ref('admin');
const password = ref('');
const error = ref('');
const loading = ref(false);

async function login() {
  error.value = '';
  loading.value = true;
  try {
    const r = await api.login(username.value, password.value);
    localStorage.setItem('wb_token', r.token);
    router.push({ name: 'daily' });
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <h1>个人工作台</h1>
      <div class="sub">Personal Workbench · 登录以继续</div>
      <form @submit.prevent="login">
        <div class="form-field">
          <label>用户名</label>
          <input v-model="username" autocomplete="username" required>
        </div>
        <div class="form-field">
          <label>密码</label>
          <input v-model="password" type="password" autocomplete="current-password" required>
        </div>
        <button class="btn btn-primary" style="width:100%;justify-content:center" :disabled="loading" type="submit">
          {{ loading ? '登录中…' : '登录' }}
        </button>
      </form>
      <div v-if="error" class="login-error">{{ error }}</div>
      <div class="hint" style="margin-top:16px;text-align:center">默认账号 admin / admin123（登录后请在设置中修改）</div>
    </div>
  </div>
</template>
