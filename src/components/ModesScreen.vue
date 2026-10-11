<script setup>
/**
 * Os tipos de roubo — o que antes era o `Config` local de server/core.lua.
 *
 * O formulário tem sub-abas porque a entidade é gorda: 20 campos mais a loot
 * table. Numa coluna só, o admin rolaria três telas para achar a animação.
 */
import { computed, reactive, ref, watch } from "vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme, itemCatalog, getItemName, getItemImage, getItemDef } from "@stores/theme";
import { showTooltip, hideTooltip, updateTooltipPosition } from "@stores/tooltip";
import { admin, upsertMode, removeModeLocal, pushDialog, popDialog } from "@stores/admin";
import Container from "@components/Container.vue";
import SearchInput from "@components/SearchInput.vue";
import Input from "@components/Input.vue";
import ItemSelect from "@components/ItemSelect.vue";
import Checkbox from "@components/Checkbox.vue";
import ActionButton from "@components/ActionButton.vue";
import Dialog from "@components/Dialog.vue";
import LootDialog from "@components/LootDialog.vue";
import Empty from "@components/Empty.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Lock from "@icons/Lock.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Warning from "@icons/Warning.vue";
import Box from "@icons/Box.vue";
import Corner from "@icons/Corner.vue";

const newForm = () => ({
  Id: null,
  Name: "",
  Title: "",
  Timer: 30,
  Delay: 3600,
  Wanted: 60,
  Percentage: null,
  Police: null,
  Explosion: false,
  Residual: "Resquício de Línter",
  CooldownScope: "Point",
  NeedItem: "",
  NeedAmount: 1,
  NeedConsume: true,
  MoneyItem: "dirtydollar",
  MoneyMin: 0,
  MoneyMax: 0,
  MultiplierMin: 1,
  MultiplierMax: 1,
  AnimDict: "",
  AnimName: "",
  Enabled: true,
  Loot: [],
});

const editing = ref(false);
const selectedName = ref();
const search = ref("");
const form = reactive(newForm());
const tab = ref("config");
const saving = ref(false);
const deleting = ref(false);
const showDelete = ref(false);
const formKey = ref(0);

const showLootDialog = ref(false);
const editingLootIndex = ref(null);
const editingLoot = computed(() =>
  editingLootIndex.value === null ? null : form.Loot[editingLootIndex.value],
);

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showLootDialog, (value) => (value ? pushDialog() : popDialog()));

const filtered = computed(() => {
  const query = search.value.toLowerCase().trim();

  return admin.modes.filter(
    (mode) =>
      !query || (mode.Title || "").toLowerCase().includes(query) || mode.Name.toLowerCase().includes(query),
  );
});

const tabs = computed(() => [
  { key: "config", label: "Configuração" },
  { key: "payment", label: "Pagamento" },
  { key: "loot", label: "Loot", count: form.Loot.length },
  { key: "anim", label: "Animação" },
]);

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    // Clone profundo: a lista do store não pode ser mutada pelo formulário.
    Loot: (value?.Loot || []).map((entry) => ({ ...entry })),
  });

  selectedName.value = value?.Name ?? undefined;
  editing.value = true;
  tab.value = "config";
  formKey.value++;
}

function cancel() {
  editing.value = false;
  selectedName.value = undefined;
  Object.assign(form, newForm());
}

function openNewLoot() {
  editingLootIndex.value = null;
  showLootDialog.value = true;
}
function openEditLoot(index) {
  editingLootIndex.value = index;
  showLootDialog.value = true;
}
function closeLootDialog() {
  showLootDialog.value = false;
  editingLootIndex.value = null;
}
function saveLoot(loot) {
  if (editingLootIndex.value === null) form.Loot.push(loot);
  else form.Loot.splice(editingLootIndex.value, 1, loot);
  closeLootDialog();
}
function removeLoot(index) {
  form.Loot.splice(index, 1);
}
function onImageError(e) {
  e.target.style.display = "none";
}

/** Anel/ícone de raridade no hover da imagem, mesmo tratamento visual de crafting/ModesScreen.vue. */
const lootRingClass = (item) => {
  switch (getItemDef(item)?.Rarity) {
    case "common":
      return "ring-common/25 bg-common/10";
    case "rare":
      return "ring-rare/25 bg-rare/10";
    case "epic":
      return "ring-epic/25 bg-epic/10";
    case "legendary":
      return "ring-legendary/25 bg-legendary/10";
    default:
      return "ring-white/10";
  }
};
const lootIconClass = (item) => {
  switch (getItemDef(item)?.Rarity) {
    case "common":
      return "text-common";
    case "rare":
      return "text-rare";
    case "epic":
      return "text-epic";
    case "legendary":
      return "text-legendary";
    default:
      return "text-transparent";
  }
};

function onLootImageEnter(e, loot) {
  showTooltip(e, { key: loot.Item, Amount: loot.Max });
}

async function save() {
  if (!form.Name.trim()) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe o identificador do tipo." });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveMode", JSON.parse(JSON.stringify(form)));

    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }

    upsertMode(response.Mode);
    setForm(response.Mode);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function confirmDelete() {
  deleting.value = true;
  try {
    const response = await fetchNui("DeleteMode", form.Name);

    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível excluir." });
      showDelete.value = false;
      return;
    }

    removeModeLocal(form.Name);
    showDelete.value = false;
    cancel();
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <div
          :class="[
            'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
            theme.grayscale ? 'bg-white/10 text-white ring-white/20' : 'bg-main/10 text-main ring-main/20',
          ]"
        >
          <Lock class="size-5" />
        </div>
        <div class="min-w-0">
          <h1 class="text-lg font-bold leading-4">TIPOS</h1>
          <span class="text-xs text-white/40 font-bold leading-4">REGRAS DE CADA ROUBO</span>
        </div>
      </div>

      <SearchInput v-model="search" placeholder="Buscar tipo..." />

      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty v-if="filtered.length === 0" text="Nenhum tipo encontrado." />

        <div v-else class="space-y-2">
          <button
            v-for="mode in filtered"
            :key="mode.Name"
            type="button"
            :disabled="selectedName === mode.Name"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedName === mode.Name
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            @click="setForm(mode)"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-0.5">
              <span class="truncate">{{ mode.Title || mode.Name }}</span>
              <span class="text-xs opacity-50">
                {{ mode.Points }} ponto(s) ·
                {{ mode.CooldownScope === "Global" ? "recarga global" : "por ponto" }}
              </span>
            </span>
            <span v-if="!mode.Enabled" v-tooltip="'Desativado'" class="size-2 min-w-2 rounded-full bg-red-500 shrink-0" />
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
            {{ form.Id ? "TIPO DE ROUBO" : "NOVO TIPO" }}
          </span>
          <h2 class="text-2xl font-semibold truncate">{{ form.Title || form.Name || "Editar tipo" }}</h2>
          <p class="text-white/40 text-sm">Regras de pagamento, recarga e requisitos deste tipo.</p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="editing" :key="formKey" class="flex-1 flex flex-col gap-4 overflow-hidden">
          <nav class="flex-none flex gap-6 border-b border-white/5">
            <button
              v-for="entry in tabs"
              :key="entry.key"
              type="button"
              :class="[
                'relative flex items-center gap-2 py-3 text-sm font-bold transition-colors',
                tab === entry.key ? 'text-white' : 'text-white/40 hover:text-white/70',
              ]"
              @click="tab = entry.key"
            >
              {{ entry.label }}
              <b
                v-if="entry.count !== undefined"
                class="min-w-5 px-1.5 py-0.5 rounded-full bg-white/5 text-xs text-white/50"
              >
                {{ entry.count }}
              </b>
              <span
                v-if="tab === entry.key"
                :class="[
                  'absolute left-0 right-0 -bottom-px h-0.5',
                  theme.grayscale ? 'bg-white' : 'bg-main',
                ]"
              />
            </button>
          </nav>

          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
            <div v-if="tab === 'config'" class="space-y-6">
              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.Name" label="Identificador" :disabled="!!form.Id" :max="60" />
                <Input v-model="form.Title" label="Nome exibido" :max="100" />
              </div>

              <small v-if="!form.Id" class="block text-white/40 text-xs px-1">
                O identificador é a chave que os pontos referenciam e não pode mudar depois de criado.
              </small>

              <div class="grid grid-cols-3 gap-3">
                <Input v-model="form.Timer" label="Duração (s)" number step="1" />
                <Input v-model="form.Delay" label="Recarga (s)" number step="1" />
                <Input v-model="form.Wanted" label="Procurado (s)" number step="1" />
              </div>

              <Container class="p-4 space-y-3">
                <p class="text-sm font-semibold">Alcance da recarga</p>

                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="scope in [
                      { key: 'Point', label: 'Por ponto', hint: 'Cada alvo recarrega sozinho.' },
                      { key: 'Global', label: 'Tipo inteiro', hint: 'Roubar um tranca todos.' },
                    ]"
                    :key="scope.key"
                    type="button"
                    :class="[
                      'py-2.5 px-4 rounded-md text-left ring-1 transition-colors',
                      form.CooldownScope === scope.key
                        ? theme.grayscale
                          ? 'bg-white/15 ring-white/30'
                          : 'bg-main/15 ring-main/30'
                        : 'bg-white/5 ring-white/5 hover:bg-white/10',
                    ]"
                    @click="form.CooldownScope = scope.key"
                  >
                    <p class="text-sm font-semibold">{{ scope.label }}</p>
                    <p class="text-xs text-white/40 mt-0.5">{{ scope.hint }}</p>
                  </button>
                </div>
              </Container>

              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.Percentage" label="Chance de NÃO alertar (0-1000)" number step="1" />
                <Input v-model="form.Police" label="Policiais mínimos" number step="1" />
              </div>

              <small class="block text-white/40 text-xs px-1">
                A chance é invertida por herança do vRP: 750 significa 75% de chance de a polícia
                <b>não</b> ser avisada. Deixe vazio para alertar sempre.
              </small>

              <Container class="p-4 space-y-3">
                <p class="text-sm font-semibold">Item exigido</p>
                <ItemSelect v-model="form.NeedItem" :catalog="itemCatalog" label="Item" />

                <div class="grid grid-cols-2 gap-3 items-center">
                  <Input v-model="form.NeedAmount" label="Quantidade" number step="1" :disabled="!form.NeedItem" />
                  <Checkbox v-model="form.NeedConsume" label="Consumir ao usar" :disabled="!form.NeedItem" />
                </div>
              </Container>

              <div class="grid grid-cols-2 gap-3 pt-1">
                <div class="space-y-1.5">
                  <Checkbox v-model="form.Enabled" label="Tipo ativo" />
                  <p class="text-xs text-white/40 pl-8 leading-relaxed">
                    Desativado, os pontos deste tipo somem do mundo — sem perder a configuração.
                  </p>
                </div>
                <div class="space-y-1.5">
                  <Checkbox v-model="form.Explosion" label="Explosivo" />
                  <p class="text-xs text-white/40 pl-8 leading-relaxed">
                    Troca o baú por dinheiro no chão e dispara a explosão para todos os jogadores
                    próximos.
                  </p>
                </div>
              </div>
            </div>

            <!-- PAGAMENTO -->
            <div v-else-if="tab === 'payment'" class="space-y-6">
              <ItemSelect v-model="form.MoneyItem" :catalog="itemCatalog" label="Item de pagamento" />

              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.MoneyMin" label="Valor mínimo" number step="1" />
                <Input v-model="form.MoneyMax" label="Valor máximo" number step="1" />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.MultiplierMin" label="Itens de loot (mín.)" number step="1" />
                <Input v-model="form.MultiplierMax" label="Itens de loot (máx.)" number step="1" />
              </div>

              <small class="block text-white/40 text-xs px-1">
                O valor é sorteado na faixa e recebe os bônus de grupo, party e Dexterity — a
                quantidade de itens de loot não recebe bônus nenhum.
              </small>

              <Input v-model="form.Residual" label="Vestígio deixado" :max="64" />
            </div>

            <!-- LOOT -->
            <div v-else-if="tab === 'loot'" class="flex flex-col gap-4 min-h-full">
              <div class="w-full flex items-center justify-between gap-3 shrink-0">
                <p class="text-sm text-white/50">
                  Itens sorteados além do dinheiro. A chance é por item, de 1 a 100.
                </p>
                <ActionButton type="primary" size="md" :icon="Plus" tooltip="Adicionar item" @click="openNewLoot" />
              </div>

              <Empty v-if="form.Loot.length === 0" class="flex-1" text="Nenhum item de loot. Só o dinheiro é pago." />

              <div v-else class="grid grid-cols-3 auto-rows-min gap-2">
                <div
                  v-for="(entry, index) in form.Loot"
                  :key="`${entry.Item}-${index}`"
                  class="flex items-center gap-2 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <span
                    :class="[
                      'relative size-12 min-w-12 rounded-md ring-1 flex items-center justify-center overflow-hidden cursor-pointer transition',
                      lootRingClass(entry.Item),
                    ]"
                    @mouseenter="(e) => onLootImageEnter(e, entry)"
                    @mouseleave="hideTooltip()"
                    @mousemove="(e) => updateTooltipPosition(e)"
                  >
                    <img
                      v-if="getItemImage(entry.Item)"
                      :src="getItemImage(entry.Item)"
                      class="size-full object-contain p-1"
                      @error="onImageError"
                    />
                    <Box v-else :class="theme.grayscale ? 'text-white size-5' : 'text-main size-5'" />
                    <Corner :class="['absolute bottom-0 right-0 z-0 size-3 opacity-60', lootIconClass(entry.Item)]" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-semibold truncate">{{ getItemName(entry.Item) }}</p>
                    <p class="text-xs text-white/40">{{ entry.Min }}-{{ entry.Max }} · {{ entry.Chance }}%</p>
                  </div>
                  <ActionButton type="edit" tooltip="Editar item" @click="openEditLoot(index)" />
                  <ActionButton type="destroy" tooltip="Remover item" @click="removeLoot(index)" />
                </div>
              </div>
            </div>

            <!-- ANIMAÇÃO -->
            <div v-else class="space-y-6">
              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.AnimDict" label="Dicionário" placeholder="mini@safe_cracking" :max="64" />
                <Input v-model="form.AnimName" label="Animação" placeholder="dial_turn_anti_fast_1" :max="64" />
              </div>

              <small class="block text-white/40 text-xs px-1">
                Deixe os dois vazios para o roubo não ter animação. Um sem o outro não toca nada.
              </small>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <button
              v-if="form.Id"
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
              @click="showDelete = true"
            >
              <Trash class="size-4 min-w-4" />
              <span>Excluir</span>
            </button>
            <div v-else />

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
                :disabled="saving"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition disabled:opacity-50',
                  theme.grayscale ? 'bg-white text-from hover:bg-neutral-300' : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                @click="save"
              >
                {{ saving ? "Salvando" : "Salvar" }}
              </button>
            </div>
          </div>
        </div>

        <div v-else class="flex-1">
          <Empty text="Selecione um tipo na lista para editar ou crie um novo.">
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
      title="Excluir tipo"
      :icon="Warning"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="confirmDelete"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir <b>{{ form.Title || form.Name }}</b> e toda a loot table dele? Só é possível se
        nenhum ponto estiver usando este tipo.
      </p>
    </Dialog>

    <LootDialog :show="showLootDialog" :loot="editingLoot" @close="closeLootDialog" @save="saveLoot" />
  </div>
</template>
