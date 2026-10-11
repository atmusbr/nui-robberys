<script setup>
/**
 * Histórico de roubos. Diferente do "ao vivo", isto vem do banco e sobrevive ao
 * restart — é a ferramenta de investigação quando alguém reclama de ter perdido o
 * loot ou quando um alvo rende demais.
 *
 * O registro nasce no início do roubo, não no fim: um roubo interrompido por queda
 * do servidor aparece aqui como incompleto, em vez de sumir.
 */
import { computed, onMounted, ref, watch } from "vue";
import fetchNui from "@utils/fetchNui";
import { theme } from "@stores/theme";
import { admin, modeTitle } from "@stores/admin";
import Container from "@components/Container.vue";
import Dropdown from "@components/Dropdown.vue";
import Empty from "@components/Empty.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Clock from "@icons/Clock.vue";
import Check from "@icons/Check.vue";
import Close from "@icons/Close.vue";
import Spinner from "@icons/Spinner.vue";
import Search from "@icons/Search.vue";
import ChevronDown from "@icons/ChevronDown.vue";

const rows = ref([]);
const loading = ref(true);
const search = ref("");
const modeFilter = ref("");
const days = ref(7);

const PERIODS = [
  { value: 1, label: "24 horas" },
  { value: 7, label: "7 dias" },
  { value: 30, label: "30 dias" },
];

async function load() {
  loading.value = true;
  try {
    const response = await fetchNui("History", { Days: days.value, ModeName: modeFilter.value });
    rows.value = Array.isArray(response) ? response : [];
  } finally {
    loading.value = false;
  }
}

// A busca por nome é local: o servidor já cortou por período e tipo, e filtrar
// texto no client evita uma ida ao banco a cada tecla.
const filtered = computed(() => {
  const query = search.value.toLowerCase().trim();

  return rows.value.filter(
    (row) => !query || row.Name.toLowerCase().includes(query) || String(row.Passport).includes(query),
  );
});

const sortedModes = computed(() =>
  [...admin.modes].sort((a, b) => modeTitle(a.Name).localeCompare(modeTitle(b.Name))),
);
const selectedModeTitle = computed(() => (modeFilter.value ? modeTitle(modeFilter.value) : "Todos os tipos"));

const totals = computed(() => {
  const done = filtered.value.filter((row) => row.Completed);

  return {
    count: filtered.value.length,
    completed: done.length,
    value: done.reduce((sum, row) => sum + (row.Value || 0), 0),
  };
});

const formatNumber = (value) => new Intl.NumberFormat("pt-BR").format(Number(value) || 0);

function when(timestamp) {
  if (!timestamp) return "-";

  const date = new Date(timestamp * 1000);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");

  return `${day}/${month} ${hour}:${minute}`;
}

function target(row) {
  if (row.PointId) {
    const point = admin.points.find((item) => item.Id === row.PointId);
    return point?.Label || `${modeTitle(row.ModeName)} #${row.PointId}`;
  }

  return `${modeTitle(row.ModeName)} (objeto)`;
}

watch([days, modeFilter], load);
onMounted(load);
</script>

<template>
  <div class="size-full flex flex-col gap-5">
    <div class="flex items-start justify-between gap-4 shrink-0">
      <div class="flex items-center gap-3 min-w-0">
        <div
          :class="[
            'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
            theme.grayscale ? 'bg-white/10 text-white ring-white/20' : 'bg-main/10 text-main ring-main/20',
          ]"
        >
          <Clock class="size-5" />
        </div>
        <div class="min-w-0">
          <h1 class="text-lg font-bold leading-4">HISTÓRICO</h1>
          <span class="text-xs text-white/40 font-bold leading-4">
            {{ totals.count }} REGISTROS · {{ totals.completed }} CONCLUÍDOS · R$
            {{ formatNumber(totals.value) }}
          </span>
        </div>
      </div>

      <AdminTabs />
    </div>

    <div class="flex items-center gap-4 shrink-0">
      <div class="relative flex-1">
        <Search class="absolute top-1/2 right-4 -translate-y-1/2 size-4 text-white/50 pointer-events-none" />
        <input
          v-model="search"
          type="text"
          placeholder="Buscar por nome ou passaporte..."
          :class="[
            'relative z-10 w-full bg-white/[0.025] ring-1 ring-white/5 rounded-md py-2 pl-4 pr-12 transition',
            theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
          ]"
        />
      </div>

      <div class="w-56 shrink-0">
        <Dropdown>
          <template #trigger="{ isOpen }">
            <Container
              :class="[
                'w-56 flex items-center transition py-2 px-4',
                isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
              ]"
            >
              <p class="flex-1 truncate">{{ selectedModeTitle }}</p>
              <ChevronDown class="text-white/50 size-4 min-w-4" />
            </Container>
          </template>
          <template #content="{ close }">
            <div
              class="bg-from ring-1 p-2 ring-white/5 after:absolute after:top-0 after:left-0 after:w-full after:h-full after:bg-white/[0.025] after:z-0 space-y-0.5 rounded-lg mt-1 max-h-64 overflow-hidden overflow-y-auto scrollbar-hide"
            >
              <button
                type="button"
                :class="[
                  'relative z-10 w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition',
                  !modeFilter
                    ? theme.grayscale
                      ? 'bg-white text-from ring-white'
                      : 'bg-main text-mainText ring-main'
                    : theme.grayscale
                      ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                      : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
                ]"
                @click="
                  close();
                  modeFilter = '';
                "
              >
                Todos os tipos
              </button>
              <button
                v-for="mode in sortedModes"
                :key="mode.Name"
                type="button"
                :class="[
                  'relative z-10 w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 truncate transition',
                  modeFilter === mode.Name
                    ? theme.grayscale
                      ? 'bg-white text-from ring-white'
                      : 'bg-main text-mainText ring-main'
                    : theme.grayscale
                      ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                      : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
                ]"
                @click="
                  close();
                  modeFilter = mode.Name;
                "
              >
                {{ modeTitle(mode.Name) }}
              </button>
            </div>
          </template>
        </Dropdown>
      </div>

      <div class="flex items-center gap-1 p-1 rounded-md bg-white/5 ring-1 ring-white/5 shrink-0">
        <button
          v-for="period in PERIODS"
          :key="period.value"
          type="button"
          :class="[
            'py-2 px-3 rounded text-xs font-bold transition-colors',
            days === period.value
              ? theme.grayscale
                ? 'bg-white text-from'
                : 'bg-main text-mainText'
              : 'text-white/50 hover:text-white',
          ]"
          @click="days = period.value"
        >
          {{ period.label }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="flex-1 flex items-center justify-center">
      <Spinner class="size-6 text-white/30 animate-spin" />
    </div>

    <div v-else class="flex-1 overflow-y-auto scrollbar-hide">
      <Empty v-if="filtered.length === 0" text="Nenhum roubo no período." />

      <div v-else class="space-y-1.5">
        <Container v-for="row in filtered" :key="row.Id" class="flex items-center gap-4 py-2.5 px-4">
          <span
            v-tooltip="row.Completed ? 'Concluído' : 'Interrompido'"
            :class="[
              'size-6 min-w-6 rounded flex items-center justify-center',
              row.Completed ? 'bg-emerald-400/10 text-emerald-400' : 'bg-red-500/10 text-red-400',
            ]"
          >
            <component :is="row.Completed ? Check : Close" class="size-3.5" />
          </span>

          <div class="w-48 shrink-0 min-w-0">
            <p class="text-sm font-semibold truncate">{{ row.Name }}</p>
            <p class="text-xs text-white/30">#{{ row.Passport }}</p>
          </div>

          <p class="flex-1 min-w-0 truncate text-sm text-white/60">{{ target(row) }}</p>

          <span class="w-24 text-right text-sm text-white/50">
            {{ row.Completed ? `R$ ${formatNumber(row.Value)}` : "-" }}
          </span>

          <span class="w-24 text-right text-xs text-white/30">{{ when(row.StartedAt) }}</span>
        </Container>
      </div>
    </div>
  </div>
</template>
