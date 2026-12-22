<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '编辑' },
  fields: { type: Array, default: () => [] }
});
const emit = defineEmits(['update:modelValue', 'save']);
const values = ref({});

watch(() => props.modelValue, open => {
  if (!open) return;
  const v = {};
  for (const f of props.fields) v[f.key] = f.value !== undefined && f.value !== null ? f.value : (f.type === 'checkbox' ? false : '');
  values.value = v;
});

function close() { emit('update:modelValue', false); }
function save() {
  emit('save', { ...values.value });
  close();
}
</script>

<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-backdrop" @click.self="close">
      <div class="modal-card">
        <div class="modal-head">
          <h3>{{ title }}</h3>
          <button class="icon-btn" @click="close">✕</button>
        </div>
        <div class="modal-body">
          <div v-for="f in fields" :key="f.key" class="form-field">
            <label v-if="f.type !== 'checkbox'">{{ f.label }}</label>
            <textarea v-if="f.type === 'textarea'" v-model="values[f.key]" :rows="f.rows || 3" :placeholder="f.placeholder"></textarea>
            <select v-else-if="f.type === 'select'" v-model="values[f.key]">
              <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
            <label v-else-if="f.type === 'checkbox'" class="checkbox-label">
              <input type="checkbox" v-model="values[f.key]"> {{ f.checkLabel || f.label }}
            </label>
            <input v-else :type="f.type || 'text'" v-model="values[f.key]" :placeholder="f.placeholder" :min="f.type === 'number' ? 0 : undefined">
            <div v-if="f.hint" class="hint">{{ f.hint }}</div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" @click="close">取消</button>
          <button class="btn btn-primary" @click="save">保存</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
