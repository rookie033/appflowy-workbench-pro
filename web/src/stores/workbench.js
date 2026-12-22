import { defineStore } from 'pinia';
import { api } from '../api';

export const useWorkbenchStore = defineStore('workbench', {
  state: () => ({
    settings: { workspaceName: '我的工作台', reminderTime: '17:30', timezoneOffset: 8, feishuWebhook: '' },
    dailyDate: new Date().toLocaleDateString('sv-SE'),
    logs: [],
    connected: false
  }),
  actions: {
    async loadSettings() {
      try {
        this.settings = await api.settings.get();
        this.connected = true;
      } catch (_) { this.connected = false; }
    },
    async saveSettings(d) {
      this.settings = await api.settings.update(d);
    },
    async checkReminder() {
      const r = await api.system.checkReminder();
      await this.loadLogs();
      return r;
    },
    async loadLogs() {
      this.logs = await api.system.logs();
    }
  }
});
