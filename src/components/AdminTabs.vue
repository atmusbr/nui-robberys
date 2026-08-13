<script setup>
/**
 * Navegação entre as telas do painel.
 *
 * Em crafting/garages/lscustoms esse bloco é copiado dentro de cada Screen, o que
 * funciona com duas telas. Aqui são quatro, e quatro cópias da mesma nav é onde
 * uma delas fica para trás quando se acrescenta a quinta.
 */
import { admin } from "@stores/admin";
import { theme } from "@stores/theme";
import MapPin from "@icons/MapPin.vue";
import Lock from "@icons/Lock.vue";
import Eye from "@icons/Eye.vue";
import Clock from "@icons/Clock.vue";

const TABS = [
  { key: "points", label: "Pontos", icon: MapPin },
  { key: "modes", label: "Tipos", icon: Lock },
  { key: "live", label: "Ao Vivo", icon: Eye },
  { key: "history", label: "Histórico", icon: Clock },
];
</script>

<template>
  <nav class="flex items-center gap-2 shrink-0">
    <button
      v-for="tab in TABS"
      :key="tab.key"
      type="button"
      :class="[
        'flex items-center gap-2 py-2.5 px-4 rounded-md text-sm font-bold transition-colors',
        admin.screen === tab.key
          ? theme.grayscale
            ? 'bg-white text-from'
            : 'bg-main text-mainText'
          : 'text-white/50 bg-white/5 hover:bg-white/10 hover:text-white',
      ]"
      @click="admin.screen = tab.key"
    >
      <component :is="tab.icon" class="size-4 min-w-4" />
      <span>{{ tab.label }}</span>
    </button>
  </nav>
</template>
