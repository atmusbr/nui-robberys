<script setup>
/**
 * Roubo por objeto do mundo: caixas eletrônicos e parquímetros.
 *
 * Não têm ponto cadastrado — o alvo é o MODELO do prop, e qualquer instância dele
 * no mapa inteiro vale. Por isso não cabem na tela de Pontos, que é uma lista de
 * coordenadas, e ficam num dialog próprio: são cinco linhas, cada uma com dois
 * campos.
 *
 * O cooldown desses é por instância (a coordenada arredondada), então dois ATMs
 * lado a lado recarregam separado.
 */
import { computed, reactive, ref } from "vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin, modeTitle } from "@stores/admin";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import ModeSelect from "@components/ModeSelect.vue";
import Container from "@components/Container.vue";
import Empty from "@components/Empty.vue";
import Grid from "@icons/Grid.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";

defineProps({ show: { type: Boolean, default: false } });
const emit = defineEmits(["close"]);

const saving = ref(false);
const draft = reactive({ Model: "", ModeName: "", Enabled: true });

const list = computed(() => admin.models);

async function save() {
  if (!draft.Model.trim()) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe o modelo do objeto." });
    return;
  }

  if (!draft.ModeName) {
    notify({ type: "vermelho", title: "Atenção", text: "Escolha o tipo de roubo." });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveModel", JSON.parse(JSON.stringify(draft)));

    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }

    const index = admin.models.findIndex((entry) => entry.Id === response.Model.Id);
    if (index >= 0) admin.models.splice(index, 1, response.Model);
    else admin.models.push(response.Model);

    Object.assign(draft, { Model: "", ModeName: "", Enabled: true });
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function remove(entry) {
  const done = await fetchNui("DeleteModel", entry.Id);

  if (!done) {
    notify({ type: "vermelho", title: "Atenção", text: "Não foi possível remover." });
    return;
  }

  admin.models = admin.models.filter((item) => item.Id !== entry.Id);
  notify({ type: "verde", title: "Tudo certo", text: "Modelo removido." });
}

async function toggle(entry) {
  const response = await fetchNui("SaveModel", { ...entry, Enabled: !entry.Enabled });

  if (response?.Success) {
    const index = admin.models.findIndex((item) => item.Id === entry.Id);
    if (index >= 0) admin.models.splice(index, 1, response.Model);
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Objetos do mundo"
    :icon="Grid"
    confirm-text="Fechar"
    width="w-[42rem]"
    @close="emit('close')"
    @confirm="emit('close')"
  >
    <div class="space-y-4 text-left">
      <p class="text-xs text-white/40 leading-relaxed">
        Aqui o alvo é o modelo do objeto, não um ponto no mapa: <b>qualquer</b> instância dele no
        mundo inteiro passa a ser roubável. A recarga é por instância, então dois caixas lado a lado
        contam separado.
      </p>

      <Empty v-if="list.length === 0" text="Nenhum objeto cadastrado." />

      <div v-else class="space-y-1.5 max-h-64 overflow-y-auto scrollbar-hide">
        <Container v-for="entry in list" :key="entry.Id" class="flex items-center gap-3 py-2.5 px-4">
          <button
            type="button"
            v-tooltip="entry.Enabled ? 'Desativar' : 'Ativar'"
            :class="[
              'size-2 min-w-2 rounded-full transition-colors',
              entry.Enabled ? 'bg-emerald-400' : 'bg-red-500',
            ]"
            @click="toggle(entry)"
          />

          <span class="flex-1 min-w-0 truncate text-sm font-mono">{{ entry.Model }}</span>
          <span class="w-40 truncate text-xs text-white/40">{{ modeTitle(entry.ModeName) }}</span>

          <button
            type="button"
            class="size-7 min-w-7 rounded flex items-center justify-center text-red-500 bg-red-500/10 hover:bg-red-500 hover:text-white transition-colors"
            @click="remove(entry)"
          >
            <Trash class="size-3.5" />
          </button>
        </Container>
      </div>

      <Container class="p-4 space-y-3">
        <p class="text-sm font-semibold">Adicionar objeto</p>

        <div class="grid grid-cols-2 gap-3">
          <Input v-model="draft.Model" label="Modelo do prop" placeholder="prop_atm_01" :max="64" />
          <ModeSelect v-model="draft.ModeName" />
        </div>

        <button
          type="button"
          :disabled="saving"
          :class="[
            'w-full py-2.5 rounded-md text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2',
            theme.grayscale ? 'bg-white text-from hover:bg-white/90' : 'bg-main text-mainText hover:bg-mainHover',
          ]"
          @click="save"
        >
          <Plus class="size-4" />{{ saving ? "Salvando..." : "Adicionar" }}
        </button>
      </Container>
    </div>
  </Dialog>
</template>
