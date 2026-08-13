<script setup>
/**
 * Os pontos fixos de roubo. São 230, então a sidebar é agrupada por tipo e a busca
 * filtra por tipo, rótulo e id — numa lista plana, 107 "Register" seguidos são
 * indistinguíveis.
 *
 * O id é chave de negócio: além de identificar a linha, ele nomeia a zona do
 * ox_target e compõe a chave do baú de loot. Por isso aparece na tela e por isso
 * o formulário não deixa editá-lo.
 */
import { computed, reactive, ref, watch } from "vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import {
  admin,
  upsertPoint,
  removePointLocal,
  modeTitle,
  pointsByMode,
  pushDialog,
  popDialog,
} from "@stores/admin";
import Container from "@components/Container.vue";
import SearchInput from "@components/SearchInput.vue";
import Input from "@components/Input.vue";
import ModeSelect from "@components/ModeSelect.vue";
import Dialog from "@components/Dialog.vue";
import Empty from "@components/Empty.vue";
import ActionButton from "@components/ActionButton.vue";
import AdminTabs from "@components/AdminTabs.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import ModelsDialog from "@components/ModelsDialog.vue";
import MapPin from "@icons/MapPin.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Settings from "@icons/Settings.vue";
import Grid from "@icons/Grid.vue";
import Logout from "@icons/Logout.vue";
import Warning from "@icons/Warning.vue";

const newForm = () => ({
  Id: null,
  ModeName: "",
  Label: "",
  Coords: null,
  SafeProp: "",
  SafeHeading: 0,
  Enabled: true,
});

const editing = ref(false);
const selectedId = ref();
const search = ref("");
const form = reactive(newForm());
const saving = ref(false);
const deleting = ref(false);
const showDelete = ref(false);
const showSettings = ref(false);
const showModels = ref(false);
const formKey = ref(0);

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));
watch(showModels, (value) => (value ? pushDialog() : popDialog()));

const filtered = computed(() => {
  const query = search.value.toLowerCase().trim();

  if (!query) return pointsByMode.value;

  return pointsByMode.value
    .map((group) => ({
      ...group,
      points: group.points.filter(
        (point) =>
          group.title.toLowerCase().includes(query) ||
          group.name.toLowerCase().includes(query) ||
          String(point.Id).includes(query) ||
          (point.Label || "").toLowerCase().includes(query),
      ),
    }))
    .filter((group) => group.points.length > 0);
});

const total = computed(() => admin.points.length);

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    Coords: value?.Coords ? { ...value.Coords } : null,
  });

  selectedId.value = value?.Id ?? undefined;
  editing.value = true;
  formKey.value++;
}

function cancel() {
  editing.value = false;
  selectedId.value = undefined;
  Object.assign(form, newForm());
}

async function save() {
  if (!form.ModeName) {
    notify({ type: "vermelho", title: "Atenção", text: "Escolha o tipo de roubo." });
    return;
  }

  if (!form.Coords) {
    notify({ type: "vermelho", title: "Atenção", text: "Posicione o ponto no mundo." });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SavePoint", JSON.parse(JSON.stringify(form)));

    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }

    upsertPoint(response.Point);
    setForm(response.Point);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function confirmDelete() {
  deleting.value = true;
  try {
    const done = await fetchNui("DeletePoint", form.Id);

    if (!done) {
      notify({ type: "vermelho", title: "Atenção", text: "Não foi possível excluir." });
      return;
    }

    removePointLocal(form.Id);
    showDelete.value = false;
    cancel();
    notify({ type: "verde", title: "Tudo certo", text: "Ponto excluído." });
  } finally {
    deleting.value = false;
  }
}

/** Sai da NUI para posicionar o cofre fantasma; o client devolve o form com as coordenadas. */
function selectPoint() {
  fetchNui("SelectPoint", JSON.parse(JSON.stringify(form)));
}

function goTo() {
  fetchNui("GoToPoint", { Id: form.Id });
}

// O rascunho que voltou do mundo entra direto no formulário.
watch(
  () => admin.pendingPointForm,
  (value) => {
    if (value) setForm(value);
  },
  { immediate: true },
);
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <div
          :class="[
            'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
            theme.grayscale ? 'bg-white/10 text-white ring-white/20' : 'bg-main/10 text-main ring-main/20',
          ]"
        >
          <MapPin class="size-5" />
        </div>
        <div class="flex-1 min-w-0">
          <h1 class="text-lg font-bold leading-4">ROUBOS</h1>
          <span class="text-xs text-white/40 font-bold leading-4">PAINEL ADMINISTRATIVO</span>
        </div>
        <ActionButton type="primary" :icon="Grid" tooltip="Objetos do mundo (ATMs, parquímetros)" @click="showModels = true" />
        <ActionButton type="primary" :icon="Settings" tooltip="Configurações" @click="showSettings = true" />
      </div>

      <SearchInput v-model="search" placeholder="Buscar por tipo, rótulo ou id..." />

      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty v-if="filtered.length === 0" text="Nenhum ponto encontrado." />

        <div v-else class="space-y-4">
          <div v-for="group in filtered" :key="group.name" class="space-y-1.5">
            <p class="text-xs uppercase tracking-widest font-bold text-white/30 px-1 flex items-center justify-between">
              <span class="truncate">{{ group.title }}</span>
              <span class="text-white/20">{{ group.points.length }}</span>
            </p>

            <button
              v-for="point in group.points"
              :key="point.Id"
              type="button"
              :disabled="selectedId === point.Id"
              :class="[
                'w-full flex items-center gap-3 py-2 px-3 rounded-md ring-1 text-left transition-colors',
                selectedId === point.Id
                  ? theme.grayscale
                    ? 'bg-white/10 ring-white/20'
                    : 'bg-main/10 ring-main/25'
                  : 'bg-white/5 ring-white/5 hover:bg-white/10',
              ]"
              @click="setForm(point)"
            >
              <span class="w-10 shrink-0 text-xs font-bold text-white/30">#{{ point.Id }}</span>
              <span class="flex-1 min-w-0 truncate text-sm">
                {{ point.Label || group.title }}
              </span>
              <span
                v-if="!point.Enabled"
                v-tooltip="'Desativado'"
                class="size-2 min-w-2 rounded-full bg-red-500"
              />
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        :class="[
          'w-full py-3 rounded-md text-sm font-bold transition-colors flex items-center justify-center gap-2',
          theme.grayscale ? 'bg-white text-from hover:bg-white/90' : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="setForm()"
      >
        <Plus class="size-4" />Adicionar ponto
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="editing" class="min-w-0">
          <p class="text-xs uppercase tracking-widest font-bold text-white/40">
            {{ form.Id ? `PONTO #${form.Id}` : "NOVO PONTO" }}
          </p>
          <h2 class="text-xl font-bold truncate">{{ form.Label || modeTitle(form.ModeName) || "Sem tipo" }}</h2>
          <p class="text-xs text-white/40 mt-0.5">{{ total }} pontos cadastrados no total.</p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="editing" :key="formKey" class="flex-1 flex flex-col gap-4 overflow-hidden">
          <div class="flex-1 overflow-y-auto scrollbar-hide space-y-4 pr-1">
            <div class="grid grid-cols-2 gap-3">
              <ModeSelect v-model="form.ModeName" />
              <Input v-model="form.Label" label="Rótulo (opcional)" :max="100" />
            </div>

            <Container class="p-4 space-y-3">
              <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-semibold">Localização</p>
                  <p class="text-xs text-white/40 mt-0.5">
                    <span v-if="form.Coords">
                      {{ Number(form.Coords.x).toFixed(2) }}, {{ Number(form.Coords.y).toFixed(2) }},
                      {{ Number(form.Coords.z).toFixed(2) }}
                    </span>
                    <span v-else class="text-white/30">Ponto não posicionado.</span>
                  </p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <ActionButton
                    v-if="form.Id"
                    type="tertiary"
                    :icon="Logout"
                    tooltip="Ir até o local"
                    @click="goTo"
                  />
                  <button
                    type="button"
                    class="py-2 px-4 rounded-md text-xs font-bold text-white/60 bg-white/5 ring-1 ring-white/10 hover:bg-white/10 hover:text-white transition-colors"
                    @click="selectPoint"
                  >
                    {{ form.Coords ? "Reposicionar" : "Posicionar" }}
                  </button>
                </div>
              </div>
            </Container>

            <Container class="p-4 space-y-3">
              <p class="text-sm font-semibold">Cofre decorativo</p>
              <p class="text-xs text-white/40">
                Prop estático que aparece no ponto. Deixe vazio nos alvos que não têm cofre — é o caso
                de registradoras, containers e caixas eletrônicos.
              </p>

              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.SafeProp" label="Modelo do prop" placeholder="p_v_43_safe_s" :max="64" />
                <Input
                  v-model="form.SafeHeading"
                  label="Orientação"
                  number
                  step="0.01"
                  :disabled="!form.SafeProp"
                />
              </div>
            </Container>

            <label class="flex items-center gap-3 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5 cursor-pointer">
              <input v-model="form.Enabled" type="checkbox" class="size-4 accent-current" />
              <span class="text-sm">Ponto ativo</span>
              <span class="text-xs text-white/40 ml-auto">Desativado, o alvo some do mundo mas o cofre fica.</span>
            </label>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <button
              v-if="form.Id"
              type="button"
              class="py-2.5 px-5 rounded-md text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors flex items-center gap-2"
              @click="showDelete = true"
            >
              <Trash class="size-4" />Excluir
            </button>
            <div v-else />

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-2.5 px-5 rounded-md text-sm font-bold text-white/60 bg-white/5 ring-1 ring-white/10 hover:bg-white/10 transition-colors"
                @click="cancel"
              >
                Cancelar
              </button>
              <button
                type="button"
                :disabled="saving"
                :class="[
                  'py-2.5 px-8 rounded-md text-sm font-bold transition-colors disabled:opacity-50',
                  theme.grayscale ? 'bg-white text-from hover:bg-white/90' : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                @click="save"
              >
                {{ saving ? "Salvando..." : "Salvar" }}
              </button>
            </div>
          </div>
        </div>

        <div v-else class="flex-1">
          <Empty text="Selecione um ponto na lista ou crie um novo." />
        </div>
      </Transition>
    </section>

    <Dialog
      :show="showDelete"
      title="Excluir ponto"
      :icon="Warning"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="confirmDelete"
    >
      <div class="space-y-3 text-left">
        <p class="text-sm text-white/60 text-center">
          Excluir o ponto <b>#{{ form.Id }}</b>? A esfera some do mundo na hora, para todo mundo.
        </p>
        <p class="text-xs text-white/40 text-center">
          O id não é reaproveitado, então cooldowns e baús pendentes de outros pontos continuam
          válidos.
        </p>
      </div>
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
    <ModelsDialog :show="showModels" @close="showModels = false" />
  </div>
</template>
