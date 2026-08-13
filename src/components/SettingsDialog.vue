<script setup>
/**
 * Configurações globais do resource. Poucas e todas geométricas — as regras de
 * cada roubo vivem no tipo, não aqui.
 */
import { reactive, ref, watch } from "vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { admin } from "@stores/admin";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Settings from "@icons/Settings.vue";

const props = defineProps({ show: { type: Boolean, default: false } });
const emit = defineEmits(["close"]);

const saving = ref(false);

const form = reactive({
  SafeModel: "p_v_43_safe_s",
  SafeDistance: 100,
  ZoneRadius: 0.5,
  InteractionDistance: 1.25,
  HistoryDays: 30,
});

watch(
  () => props.show,
  (open) => {
    if (open) Object.assign(form, admin.settings || {});
  },
);

async function save() {
  saving.value = true;
  try {
    const response = await fetchNui("SaveSettings", JSON.parse(JSON.stringify(form)));

    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }

    admin.settings = response.Settings || admin.settings;
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
    emit("close");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Configurações"
    :icon="Settings"
    confirm-text="Salvar"
    :loading="saving"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-3 text-left">
      <Input v-model="form.SafeModel" label="Prop padrão do cofre" :max="64" />

      <div class="grid grid-cols-2 gap-3">
        <Input v-model="form.ZoneRadius" label="Raio da esfera" number step="0.05" />
        <Input v-model="form.InteractionDistance" label="Distância de interação" number step="0.05" />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <Input v-model="form.SafeDistance" label="Distância dos cofres" number step="1" />
        <Input v-model="form.HistoryDays" label="Histórico (dias)" number step="1" />
      </div>

      <small class="block text-white/40 text-xs px-1">
        Mudar o raio ou a distância reaplica as 230 zonas em todos os jogadores conectados na hora —
        sem isso a mudança só valeria para quem entrasse depois.
      </small>
    </div>
  </Dialog>
</template>
