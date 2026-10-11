<script setup>
/**
 * Casca do painel: registra os eventos NUI, desenha o fundo decorativo e faz o
 * switch de tela. Não desenha conteúdo — cada Screen ocupa o card inteiro e
 * desenha o próprio cabeçalho, como em crafting/garages/lscustoms.
 */
import fetchNui from "@utils/fetchNui";
import { theme } from "@stores/theme";
import {
  admin,
  setData,
  setModels,
  setSettings,
  upsertPoint,
  removePointLocal,
} from "@stores/admin";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import Creative from "@icons/Creative.vue";
import PointsScreen from "@components/PointsScreen.vue";
import ModesScreen from "@components/ModesScreen.vue";
import LiveScreen from "@components/LiveScreen.vue";
import HistoryScreen from "@components/HistoryScreen.vue";

useNuiEvent("AdminOpen", (payload) => {
  setData(payload);

  // O rascunho volta preenchido quando o admin acabou de posicionar um ponto no
  // mundo; nesse caso a tela precisa abrir direto no formulário dele.
  admin.pendingPointForm = payload?.Form || null;
  if (payload?.Form) admin.screen = "points";

  admin.isOpen = true;
});

useNuiEvent("AdminClose", () => {
  admin.isOpen = false;
});

// Sincronia entre admins: quem estiver com o painel aberto vê a mudança de quem
// salvou, sem recarregar.
useNuiEvent("PointUpdated", (point) => upsertPoint(point, true));
useNuiEvent("PointRemoved", (id) => removePointLocal(id));
useNuiEvent("ModelsUpdated", (models) => setModels(models));
useNuiEvent("SettingsUpdated", (settings) => setSettings(settings));

function close() {
  admin.isOpen = false;
  fetchNui("AdminClose", {});
}

useKeyboard("Escape", () => {
  // Não fecha o painel por cima de um dialog local.
  if (admin.isOpen && admin.openDialogs === 0) close();
});
</script>

<template>
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      admin.isOpen ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="admin.isOpen"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Creative
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle',
            ]"
          />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div
        v-if="admin.isOpen"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-8 bg-from/90 ring-1 ring-white/10"
      >
        <PointsScreen v-if="admin.screen === 'points'" />
        <ModesScreen v-else-if="admin.screen === 'modes'" />
        <LiveScreen v-else-if="admin.screen === 'live'" />
        <HistoryScreen v-else />
      </div>
    </Transition>
  </div>
</template>
