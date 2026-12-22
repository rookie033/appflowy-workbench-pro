<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useWorkbenchStore } from '../stores/workbench';
import { api } from '../api';

const store = useWorkbenchStore();
const router = useRouter();
const form = ref({ workspaceName: '', reminderTime: '17:30', timezoneOffset: 8, feishuWebhook: '', feishuSecret: '' });
const pwd = ref({ oldPassword: '', newPassword: '' });
const msg = ref('');

function flash(m) { msg.value = m; setTimeout(() => { msg.value = ''; }, 2200); }

async function save() {
  await store.saveSettings({ ...form.value });
  flash('设置已保存');
}
async function changePwd() {
  if (pwd.value.newPassword.length < 6) return flash('新密码至少 6 位');
  try {
    await api.changePassword(pwd.value.oldPassword, pwd.value.newPassword);
    pwd.value = { oldPassword: '', newPassword: '' };
    flash('密码已修改');
  } catch (e) { flash(e.message); }
}
async function checkNow() {
  const r = await store.checkReminder();
  flash(r.results?.length ? `触发 ${r.results.length} 条提醒` : '当前无需提醒');
}

onMounted(async () => {
  await store.loadSettings();
  await store.loadLogs();
  form.value = { ...store.settings };
});
</script>

<template>
  <div>
    <div class="view-head">
      <div><div class="view-title">设置</div><div class="view-desc">工作台名称、提醒时间、飞书推送与账号安全。</div></div>
    </div>

    <div v-if="msg" class="toast" style="position:static;transform:none;display:inline-block;margin-top:12px">{{ msg }}</div>

    <div class="settings-section">
      <div class="card settings-card">
        <h3>基础设置</h3>
        <div class="desc">修改后点保存立即生效。</div>
        <div class="form-field"><label>工作台名称</label><input v-model="form.workspaceName"></div>
        <div class="form-row">
          <div class="form-field"><label>每日收尾提醒时间</label><input type="time" v-model="form.reminderTime"><div class="hint">到点扫描当天未完成项并推送</div></div>
          <div class="form-field"><label>时区偏移（小时）</label><input type="number" v-model.number="form.timezoneOffset"><div class="hint">中国为 8</div></div>
        </div>
        <div class="form-field"><label>飞书群机器人 Webhook</label><input v-model="form.feishuWebhook" placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/...">
          <div class="hint">群设置 → 群机器人 → 添加自定义机器人，复制地址。留空则只记日志。</div></div>
        <div class="form-field"><label>加签密钥（可选）</label><input v-model="form.feishuSecret" placeholder="若机器人开启签名校验">
          <div class="hint">开启签名校验的机器人需填 Secret。</div></div>
        <button class="btn btn-primary" @click="save">保存设置</button>
        <button class="btn" style="margin-left:8px" @click="checkNow">🔔 立即检查提醒</button>
      </div>

      <div class="card settings-card">
        <h3>账号安全</h3>
        <div class="desc">修改登录密码。</div>
        <div class="form-row">
          <div class="form-field"><label>原密码</label><input type="password" v-model="pwd.oldPassword"></div>
          <div class="form-field"><label>新密码（至少 6 位）</label><input type="password" v-model="pwd.newPassword"></div>
        </div>
        <button class="btn btn-primary" @click="changePwd">修改密码</button>
      </div>

      <div class="card settings-card">
        <h3>功能与数据</h3>
        <div class="desc">基于 AppFlowy 产品形态定制，覆盖 5 项需求。数据存 SQLite，登录鉴权，支持多端访问。</div>
        <div class="feature-grid">
          <div class="feature-item"><div class="fi-title">☑ 每日清单</div><div class="fi-desc">看板四列 + 拖拽 + 勾选 + 17:30 提醒</div></div>
          <div class="feature-item"><div class="fi-title">🔁 周期任务</div><div class="fi-desc">月/半月/周/日规则 + 到期提醒</div></div>
          <div class="feature-item"><div class="fi-title">🧩 痛点库</div><div class="fi-desc">痛点 → 多方案 → 落地情况</div></div>
          <div class="feature-item"><div class="fi-title">📚 学习计划</div><div class="fi-desc">看板状态 + 进度条 + 资料链接</div></div>
          <div class="feature-item"><div class="fi-title">🧠 知识库</div><div class="fi-desc">搜索 + 导出训练语料（接 MaxKB）</div></div>
          <div class="feature-item"><div class="fi-title">🔐 鉴权</div><div class="fi-desc">JWT 登录 + 用户数据隔离</div></div>
        </div>
      </div>

      <div class="card settings-card">
        <h3>提醒日志（最近 200 条）</h3>
        <div class="desc">记录每日收尾与周期任务的触发情况。</div>
        <div>
          <div v-for="(l, i) in store.logs" :key="i" class="log-line">
            <span :class="'lvl-' + l.level">[{{ l.level }}]</span> {{ l.ts }} · {{ l.msg }}
          </div>
          <div v-if="!store.logs.length" class="hint">暂无日志</div>
        </div>
      </div>
    </div>
  </div>
</template>
