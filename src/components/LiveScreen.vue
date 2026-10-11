<script setup>
/**
 * O que está acontecendo agora: roubos em andamento e alvos em recarga.
 *
 * Nenhum dos painéis-modelo do projeto tem tela ao vivo — eles só sincronizam
 * entre admins por push. Aqui o estado muda sozinho a cada segundo (o roubo
 * corre, o cooldown escoa), então há polling. O intervalo é de 5s: o servidor
 * responde com um snapshot da memória, sem tocar no banco.
 *
 * O cooldown NÃO sobrevive ao restart do resource, por decisão de projeto — o que
 * esta tela mostra é o estado desta execução.
 */
import { computed, onMounted, onUnmounted, ref } from "vue";
import fetchNui from "@utils/fetchNui";
import { theme } from "@stores/theme";
import { admin, modeTitle } from "@stores/admin";
import Container from "@components/Container.vue";
import Empty from "@components/Empty.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Eye from "@icons/Eye.vue";
import Clock from "@icons/Clock.vue";
import Spinner from "@icons/Spinner.vue";

const live = ref(null);
const loading = ref(true);

let timer = null;

async function load() {
  const response = await fetchNui("Live", {});
  if (response) live.value = response;
  loading.value = false;
}

/** Segundos → "1h 05min" / "45min" / "38s". */
function duration(seconds) {
  const total = Math.max(Math.floor(Number(seconds) || 0), 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);

  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}min`;
  if (minutes > 0) return `${minutes}min`;
  return `${total}s`;
}

const active = computed(() => live.value?.Active || []);
const cooldowns = computed(() => live.value?.Cooldowns || []);
const modeCooldowns = computed(() => live.value?.ModeCooldowns || []);

/** Rótulo do alvo: ponto tem id e tipo; roubo de prop só tem a chave da instância. */
function target(entry) {
  if (entry.PointId) {
    const point = admin.points.find((item) => item.Id === entry.PointId);
    return point?.Label || `${modeTitle(entry.ModeName)} #${entry.PointId}`;
  }

  return `${modeTitle(entry.ModeName)} (objeto no mundo)`;
}

onMounted(() => {
  load();
  timer = setInterval(() => {
    if (admin.isOpen && admin.screen === "live") load();
  }, 5000);
});

onUnmounted(() => clearInterval(timer));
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
          <Eye class="size-5" />
        </div>
        <div class="min-w-0">
          <h1 class="text-lg font-bold leading-4">AO VIVO</h1>
          <span class="text-xs text-white/40 font-bold leading-4">ATUALIZA A CADA 5 SEGUNDOS</span>
        </div>
      </div>

      <AdminTabs />
    </div>

    <div v-if="loading" class="flex-1 flex items-center justify-center">
      <Spinner class="size-6 text-white/30 animate-spin" />
    </div>

    <div v-else class="flex-1 flex gap-6 overflow-hidden">
      <div class="flex-1 flex flex-col gap-2 overflow-hidden">
        <p class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0">
          Roubos em andamento
        </p>

        <div class="flex-1 overflow-y-auto scrollbar-hide">
          <Empty v-if="active.length === 0" text="Ninguém roubando agora." />

          <div v-else class="space-y-2">
            <Container v-for="entry in active" :key="entry.Passport" class="flex items-center gap-4 py-3 px-4">
              <span
                :class="[
                  'size-2 min-w-2 rounded-full animate-pulse',
                  theme.grayscale ? 'bg-white' : 'bg-main',
                ]"
              />

              <div class="w-48 shrink-0 min-w-0">
                <p class="text-sm font-semibold truncate">{{ entry.Name }}</p>
                <p class="text-xs text-white/30">#{{ entry.Passport }}</p>
              </div>

              <p class="flex-1 min-w-0 truncate text-sm text-white/60">{{ target(entry) }}</p>

              <span class="flex items-center gap-1.5 text-sm text-white/50 shrink-0">
                <Clock class="size-3.5" />{{ duration(entry.Remaining) }}
              </span>
            </Container>
          </div>
        </div>
      </div>

      <div class="w-96 shrink-0 flex flex-col gap-2 overflow-hidden">
        <p class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0">
          Em recarga
        </p>

        <div class="flex-1 overflow-y-auto scrollbar-hide space-y-3">
          <!-- Escopo Global vem primeiro: um tipo trancado bloqueia TODOS os pontos dele, o que é
               bem mais grave que um ponto isolado em recarga. -->
          <div v-if="modeCooldowns.length > 0" class="space-y-1.5">
            <p class="text-xs text-white/30 px-1">Tipos inteiros bloqueados</p>

            <div
              v-for="entry in modeCooldowns"
              :key="entry.ModeName"
              class="flex items-center gap-3 py-2 px-3 rounded-md bg-amber-400/10 ring-1 ring-amber-400/20 text-xs"
            >
              <span class="flex-1 truncate text-amber-400 font-semibold">
                {{ modeTitle(entry.ModeName) }}
              </span>
              <span class="text-white/40">por #{{ entry.PointId }}</span>
              <span class="text-white/60">{{ duration(entry.Remaining) }}</span>
            </div>
          </div>

          <div v-if="cooldowns.length > 0" class="space-y-1.5">
            <p class="text-xs text-white/30 px-1">Pontos individuais</p>

            <div
              v-for="entry in cooldowns"
              :key="entry.PointId"
              class="flex items-center gap-3 py-2 px-3 rounded-md bg-white/5 ring-1 ring-white/5 text-xs"
            >
              <span class="w-10 shrink-0 text-white/30 font-bold">#{{ entry.PointId }}</span>
              <span class="flex-1 truncate text-white/50">
                {{ modeTitle(admin.points.find((p) => p.Id === entry.PointId)?.ModeName) }}
              </span>
              <span class="text-white/60">{{ duration(entry.Remaining) }}</span>
            </div>
          </div>

          <p v-if="live?.Instances > 0" class="text-xs text-white/30 px-1">
            Mais {{ live.Instances }} objeto(s) no mundo em recarga — caixas eletrônicos e
            parquímetros não têm ponto cadastrado, então só o total é conhecido.
          </p>

          <Empty
            v-if="cooldowns.length === 0 && modeCooldowns.length === 0 && !live?.Instances"
            text="Nenhum alvo em recarga."
          />
        </div>
      </div>
    </div>
  </div>
</template>
