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
import { theme, itemCatalog, getItemName } from "@stores/theme";
import { admin, upsertMode, removeModeLocal, pushDialog, popDialog } from "@stores/admin";
import Container from "@components/Container.vue";
import SearchInput from "@components/SearchInput.vue";
import Input from "@components/Input.vue";
import ItemSelect from "@components/ItemSelect.vue";
import Dialog from "@components/Dialog.vue";
import Empty from "@components/Empty.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Lock from "@icons/Lock.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Warning from "@icons/Warning.vue";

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

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));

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

function addLoot() {
  form.Loot.push({ Item: "", Chance: 100, Min: 1, Max: 1 });
  tab.value = "loot";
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
      <div class="flex items-center gap-3">
        <div
          :class="[
            'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
            theme.grayscale ? 'bg-white/10 text-white ring-white/20' : 'bg-main/10 text-main ring-main/20',
          ]"
        >
          <Lock class="size-5" />
        </div>
        <div>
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
              'w-full flex items-center gap-3 py-2.5 px-3 rounded-md ring-1 text-left transition-colors',
              selectedName === mode.Name
                ? theme.grayscale
                  ? 'bg-white/10 ring-white/20'
                  : 'bg-main/10 ring-main/25'
                : 'bg-white/5 ring-white/5 hover:bg-white/10',
            ]"
            @click="setForm(mode)"
          >
            <div class="flex-1 min-w-0">
              <p class="text-sm truncate">{{ mode.Title || mode.Name }}</p>
              <p class="text-xs text-white/30">
                {{ mode.Points }} ponto(s) ·
                {{ mode.CooldownScope === "Global" ? "recarga global" : "por ponto" }}
              </p>
            </div>
            <span v-if="!mode.Enabled" v-tooltip="'Desativado'" class="size-2 min-w-2 rounded-full bg-red-500" />
          </button>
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
        <Plus class="size-4" />Adicionar tipo
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="editing" class="min-w-0">
          <p class="text-xs uppercase tracking-widest font-bold text-white/40">
            {{ form.Id ? "TIPO DE ROUBO" : "NOVO TIPO" }}
          </p>
          <h2 class="text-xl font-bold truncate">{{ form.Title || form.Name || "Sem nome" }}</h2>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="editing" :key="formKey" class="flex-1 flex flex-col gap-4 overflow-hidden">
          <nav class="flex-none flex gap-6 border-b border-white/5 shrink-0">
            <button
              v-for="entry in tabs"
              :key="entry.key"
              type="button"
              :class="[
                'relative pb-2 text-sm font-semibold transition-colors flex items-center gap-2',
                tab === entry.key ? 'text-white' : 'text-white/40 hover:text-white/70',
              ]"
              @click="tab = entry.key"
            >
              {{ entry.label }}
              <span v-if="entry.count" class="text-xs py-0.5 px-1.5 rounded bg-white/10">{{ entry.count }}</span>
              <span
                v-if="tab === entry.key"
                :class="[
                  'absolute left-0 right-0 -bottom-px h-0.5',
                  theme.grayscale ? 'bg-white' : 'bg-main',
                ]"
              />
            </button>
          </nav>

          <div class="flex-1 overflow-y-auto scrollbar-hide space-y-4 pr-1">
            <!-- CONFIGURAÇÃO -->
            <template v-if="tab === 'config'">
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

                <div class="grid grid-cols-2 gap-3">
                  <Input v-model="form.NeedAmount" label="Quantidade" number step="1" :disabled="!form.NeedItem" />
                  <label class="flex items-center gap-3 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5 cursor-pointer">
                    <input v-model="form.NeedConsume" type="checkbox" class="size-4" :disabled="!form.NeedItem" />
                    <span class="text-sm">Consumir</span>
                  </label>
                </div>
              </Container>

              <div class="grid grid-cols-2 gap-3">
                <label class="flex items-center gap-3 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5 cursor-pointer">
                  <input v-model="form.Enabled" type="checkbox" class="size-4" />
                  <span class="text-sm">Tipo ativo</span>
                </label>
                <label class="flex items-center gap-3 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5 cursor-pointer">
                  <input v-model="form.Explosion" type="checkbox" class="size-4" />
                  <span class="text-sm">Explosivo</span>
                </label>
              </div>

              <small class="block text-white/40 text-xs px-1">
                Explosivo troca o baú por dinheiro no chão e dispara a explosão para todos os
                jogadores próximos.
              </small>
            </template>

            <!-- PAGAMENTO -->
            <template v-else-if="tab === 'payment'">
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
            </template>

            <!-- LOOT -->
            <template v-else-if="tab === 'loot'">
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm text-white/50">
                  Itens sorteados além do dinheiro. A chance é por item, de 1 a 100.
                </p>
                <button
                  type="button"
                  class="py-2 px-4 rounded-md text-xs font-bold text-white/60 bg-white/5 ring-1 ring-white/10 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-2 shrink-0"
                  @click="addLoot"
                >
                  <Plus class="size-3.5" />Adicionar item
                </button>
              </div>

              <Empty v-if="form.Loot.length === 0" text="Nenhum item de loot. Só o dinheiro é pago." />

              <div v-else class="space-y-2">
                <Container v-for="(entry, index) in form.Loot" :key="index" class="p-3 space-y-3">
                  <div class="flex items-center gap-3">
                    <div class="flex-1 min-w-0">
                      <ItemSelect v-model="entry.Item" :catalog="itemCatalog" compact />
                    </div>
                    <button
                      type="button"
                      class="size-8 min-w-8 rounded flex items-center justify-center text-red-500 bg-red-500/10 hover:bg-red-500 hover:text-white transition-colors"
                      @click="form.Loot.splice(index, 1)"
                    >
                      <Trash class="size-3.5" />
                    </button>
                  </div>

                  <div class="grid grid-cols-3 gap-2">
                    <Input v-model="entry.Chance" label="Chance %" number step="1" compact />
                    <Input v-model="entry.Min" label="Mín." number step="1" compact />
                    <Input v-model="entry.Max" label="Máx." number step="1" compact />
                  </div>
                </Container>
              </div>
            </template>

            <!-- ANIMAÇÃO -->
            <template v-else>
              <div class="grid grid-cols-2 gap-3">
                <Input v-model="form.AnimDict" label="Dicionário" placeholder="mini@safe_cracking" :max="64" />
                <Input v-model="form.AnimName" label="Animação" placeholder="dial_turn_anti_fast_1" :max="64" />
              </div>

              <small class="block text-white/40 text-xs px-1">
                Deixe os dois vazios para o roubo não ter animação. Um sem o outro não toca nada.
              </small>
            </template>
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
          <Empty text="Selecione um tipo na lista ou crie um novo." />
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
  </div>
</template>
