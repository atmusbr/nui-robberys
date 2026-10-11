<script setup>
/**
 * Tela "Pontos" do painel admin: lista + formulário. Estrutura idêntica à de
 * StationsScreen.vue (crafting) — ModeName é um Dropdown fechado sobre os tipos
 * já cadastrados (sem criar-livre), mesma forma de lista, mesmo layout de botões.
 *
 * O id é chave de negócio: além de identificar a linha, ele nomeia a zona do
 * ox_target e compõe a chave do baú de loot. Por isso aparece na tela e por isso
 * o formulário não deixa editá-lo.
 *
 * São 230 pontos — a lista não agrupa por cabeçalho (isso fugiria do padrão de
 * lista simples do projeto), mas fica ordenada por tipo e depois por id, então
 * os pontos do mesmo tipo aparecem juntos e a busca resolve o resto.
 */
import { computed, reactive, ref, watch } from "vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin, upsertPoint, removePointLocal, modeTitle, pushDialog, popDialog } from "@stores/admin";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import Checkbox from "@components/Checkbox.vue";
import SearchInput from "@components/SearchInput.vue";
import ModeSelect from "@components/ModeSelect.vue";
import Dialog from "@components/Dialog.vue";
import Container from "@components/Container.vue";
import ActionButton from "@components/ActionButton.vue";
import AdminTabs from "@components/AdminTabs.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import ModelsDialog from "@components/ModelsDialog.vue";
import MapPin from "@icons/MapPin.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Settings from "@icons/Settings.vue";
import Grid from "@icons/Grid.vue";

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

const sortedPoints = computed(() =>
  [...admin.points].sort((a, b) => modeTitle(a.ModeName).localeCompare(modeTitle(b.ModeName)) || a.Id - b.Id),
);

const filtered = computed(() => {
  const q = search.value.toLowerCase().trim();

  return sortedPoints.value.filter(
    (point) =>
      !q ||
      modeTitle(point.ModeName).toLowerCase().includes(q) ||
      point.ModeName.toLowerCase().includes(q) ||
      String(point.Id).includes(q) ||
      (point.Label || "").toLowerCase().includes(q),
  );
});

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    Coords: value?.Coords ? { ...value.Coords } : null,
  });
  selectedId.value = value?.Id ?? undefined;
  editing.value = true;
  formKey.value++;
}

function cancel() {
  Object.assign(form, newForm());
  selectedId.value = undefined;
  editing.value = false;
}

/** Fecha a NUI, entra em modo de posicionamento no mundo; client.lua reabre via AdminOpen{ Form }. */
async function selectPoint() {
  await fetchNui("SelectPoint", JSON.parse(JSON.stringify(form)));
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
  if (!form.Id) return;
  deleting.value = true;
  try {
    const done = await fetchNui("DeletePoint", form.Id);
    if (!done) {
      notify({ type: "vermelho", title: "Atenção", text: "Não foi possível excluir o ponto." });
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

async function goToPoint() {
  if (!form.Id) return;
  const ok = await fetchNui("GoToPoint", { Id: form.Id });
  if (!ok) notify({ type: "vermelho", title: "Atenção", text: "Não foi possível localizar o ponto." });
}

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));
watch(showModels, (value) => (value ? pushDialog() : popDialog()));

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
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            :class="[
              'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
              theme.grayscale ? 'bg-white/10 text-white ring-white/20' : 'bg-main/10 text-main ring-main/20',
            ]"
          >
            <MapPin class="size-5" />
          </div>
          <div class="min-w-0">
            <h1 class="text-lg font-bold leading-4">ROUBOS</h1>
            <span class="text-xs text-white/40 font-bold leading-4">PAINEL ADMINISTRATIVO</span>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <ActionButton
            type="primary"
            size="md"
            :icon="Grid"
            tooltip="Objetos do mundo (ATMs, parquímetros)"
            @click="showModels = true"
          />
          <ActionButton type="primary" size="md" :icon="Settings" tooltip="Configurações" @click="showSettings = true" />
        </div>
      </div>

      <SearchInput v-model="search" placeholder="Buscar..." />
      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty v-if="filtered.length === 0" text="Nenhum ponto encontrado." />
        <div v-else class="space-y-2">
          <button
            v-for="point in filtered"
            :key="point.Id"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedId === point.Id
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="selectedId === point.Id"
            @click="setForm(point)"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-0.5">
              <p class="truncate">{{ point.Label || modeTitle(point.ModeName) }}</p>
              <p class="text-xs opacity-50">
                #{{ String(point.Id).padStart(3, "0") }} · {{ point.ModeName }}
              </p>
            </span>
            <span v-if="!point.Enabled" v-tooltip="'Desativado'" class="size-2 min-w-2 rounded-full bg-red-500 shrink-0" />
          </button>
        </div>
      </div>
      <button
        type="button"
        :class="[
          'w-full rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold p-3',
          theme.grayscale ? 'bg-white text-from hover:bg-neutral-300' : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="setForm()"
      >
        <Plus class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="editing" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{ form.Id ? `PONTO #${String(form.Id).padStart(3, "0")}` : "NOVO PONTO" }}
          </span>
          <h2 class="text-2xl font-semibold">
            {{ form.Id ? form.Label || modeTitle(form.ModeName) || "Editar ponto" : "Criar ponto" }}
          </h2>
          <p class="text-white/40 text-sm">Defina o tipo, a localização e o cofre decorativo.</p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="editing" :key="formKey" class="flex-1 flex flex-col gap-4 overflow-hidden">
          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-6">
            <div class="relative">
              <ModeSelect v-model="form.ModeName" label="Tipo de roubo" />
            </div>

            <Input v-model="form.Label" label="Rótulo (opcional)" :max="100" placeholder="Ex.: Banco Central" />

            <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
              <p class="text-lg font-semibold text-white/50">Localização</p>
              <button
                type="button"
                :class="[
                  'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="selectPoint"
              >
                <MapPin class="size-4 min-w-4" />
                <span>{{ form.Coords ? "Reposicionar no mapa" : "Selecionar no mapa" }}</span>
              </button>
            </div>
            <div class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5">
              <span class="text-sm text-white/70">
                <template v-if="form.Coords">
                  {{ Number(form.Coords.x).toFixed(2) }}, {{ Number(form.Coords.y).toFixed(2) }},
                  {{ Number(form.Coords.z).toFixed(2) }}
                </template>
                <template v-else>
                  <span class="text-white/40">Ponto não posicionado.</span>
                </template>
              </span>
            </div>

            <div class="space-y-2">
              <p class="text-lg font-semibold text-white/50 border-b border-white/10 pb-2">Cofre decorativo</p>
              <p class="text-xs text-white/40">
                Prop estático que aparece no ponto. Deixe vazio nos alvos que não têm cofre — é o caso
                de registradoras, containers e caixas eletrônicas.
              </p>
              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.SafeProp" label="Modelo do prop" placeholder="p_v_43_safe_s" :max="64" />
                <Input v-model="form.SafeHeading" label="Orientação" number step="0.01" :disabled="!form.SafeProp" />
              </div>
            </div>

            <div class="space-y-1.5">
              <Checkbox v-model="form.Enabled" label="Ponto ativo" />
              <p class="text-xs text-white/40 pl-8 leading-relaxed">
                Desativado, o alvo some do mundo mas o cofre fica.
              </p>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2">
              <button
                v-if="form.Id"
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
                @click="showDelete = true"
              >
                <Trash class="size-4 min-w-4" />
                <span>Excluir</span>
              </button>
              <button
                v-if="form.Id"
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="goToPoint"
              >
                <MapPin class="size-4 min-w-4" />
                <span>Ir até o local</span>
              </button>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="cancel"
              >
                Cancelar
              </button>
              <button
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition disabled:opacity-50',
                  theme.grayscale ? 'bg-white text-from hover:bg-neutral-300' : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                :disabled="saving"
                @click="save"
              >
                {{ saving ? "Salvando" : "Salvar" }}
              </button>
            </div>
          </div>
        </div>

        <div v-else class="flex-1">
          <Empty text="Selecione um ponto na lista para editar ou crie um novo.">
            <button
              :class="[
                'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4',
                theme.grayscale ? 'bg-white text-from hover:bg-neutral-300' : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="setForm()"
            >
              <Plus class="size-4 min-w-4" />
              <span>Adicionar</span>
            </button>
          </Empty>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="showDelete"
      title="Excluir ponto"
      :icon="Trash"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="confirmDelete"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir o ponto #{{ String(form.Id).padStart(3, "0") }}? A esfera some do mundo na hora, para
        todos os jogadores. O id não é reaproveitado, então cooldowns e baús pendentes de outros
        pontos continuam válidos.
      </p>
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
    <ModelsDialog :show="showModels" @close="showModels = false" />
  </div>
</template>
