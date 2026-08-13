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
import SearchInput from "@components/SearchInput.vue";
import ModeSelect from "@components/ModeSelect.vue";
import Empty from "@components/Empty.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Clock from "@icons/Clock.vue";
import Check from "@icons/Check.vue";
import Close from "@icons/Close.vue";
import Spinner from "@icons/Spinner.vue";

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
      <div class="flex items-center gap-3">
        <div
          :class="[
            'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
            theme.grayscale ? 'bg-white/10 text-white ring-white/20' : 'bg-main/10 text-main ring-main/20',
          ]"
        >
          <Clock class="size-5" />
        </div>
        <div>
          <h1 class="text-lg font-bold leading-4">HISTÓRICO</h1>
          <span class="text-xs text-white/40 font-bold leading-4">
            {{ totals.count }} REGISTROS · {{ totals.completed }} CONCLUÍDOS · R$
            {{ formatNumber(totals.value) }}
          </span>
        </div>
      </div>

      <AdminTabs />
    </div>

    <div class="flex items-center gap-3 shrink-0">
      <SearchInput v-model="search" placeholder="Buscar por nome ou passaporte..." class="flex-1" />

      <div class="w-56">
        <ModeSelect v-model="modeFilter" label="Tipo" placeholder="Todos os tipos" compact />
      </div>

      <div class="flex items-center gap-1 p-1 rounded-md bg-white/5 ring-1 ring-white/5">
        <button
          v-for="period in PERIODS"
          :key="period.value"
          type="button"
          :class="[
            'py-1.5 px-3 rounded text-xs font-bold transition-colors',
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
