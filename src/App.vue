<script setup>
import { useNuiEvent } from "@composables/useNuiEvent";
import { notify } from "@stores/notifications";
/**
 * Casca do painel de roubos. Ao contrário dos demais resources deste projeto, aqui
 * não há fluxo de jogador — o `robberys` nunca teve NUI, e o que estamos
 * construindo é só a tela administrativa. Por isso o App monta o AdminPanel
 * direto, sem router e sem estado de exibição próprio.
 */
import { onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import AdminPanel from "@components/AdminPanel.vue";
import Toasts from "@components/Toasts.vue";
import Tooltip from "@components/Tooltip.vue";

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    // Catálogo de itens do vRP: o ItemSelect da loot table e o campo de item
    // exigido resolvem nome e imagem por aqui, sem callback dedicado.
    items: { variable: "items", default: {} },
  });
});

useNuiEvent("Notify", (payload) => {
  const { Title, Message, Type } = payload ?? {};
  if (Message) notify({ type: Type, title: Title, text: Message });
});
</script>

<template>
  <div class="size-full">
    <AdminPanel />
    <Toasts />
    <Tooltip />
  </div>
</template>
