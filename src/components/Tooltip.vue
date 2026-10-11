<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { tooltip } from "@stores/tooltip";
import { formatNumber, formatWeight } from "@utils/formatNumber";
import { theme } from "@stores/theme";

const tooltipRef = ref(null);
const rarityNames = {
  common: "Comum",
  rare: "Raro",
  epic: "Épico",
  legendary: "Lendário",
};

const style = computed(() => {
  if (!tooltipRef.value)
    return {
      left: `${tooltip.position.x}px`,
      top: `${tooltip.position.y}px`,
      transform: "translate(0, 0)",
    };
  const rect = tooltipRef.value.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = tooltip.position.x + 12;
  let top = tooltip.position.y + 12;
  if (left + rect.width > vw) left = vw - rect.width - 10;
  if (left < 0) left = 10;
  if (top + rect.height > vh) top = vh - rect.height - 10;
  if (top < 0) top = 10;
  return { left: `${left}px`, top: `${top}px`, transform: "translate(0, 0)" };
});

onMounted(() => {
  if (tooltipRef.value) document.body.appendChild(tooltipRef.value);
});
onUnmounted(() => {
  if (tooltipRef.value && tooltipRef.value.parentNode)
    tooltipRef.value.parentNode.removeChild(tooltipRef.value);
});
</script>

<template>
  <Transition name="fade">
    <div
      v-if="tooltip.display"
      ref="tooltipRef"
      class="fixed z-[9999] bg-from/90 py-4 px-5 rounded-md pointer-events-none w-80 text-sm"
      :style="style"
    >
      <div v-if="tooltip.item">
        <h3 class="text-lg font-semibold">
          {{ tooltip.item.Data.Name }}
        </h3>
        <p
          v-if="tooltip.item.Data.Description"
          class="text-white/50 text-xs mt-1"
          v-html="tooltip.item.Data.Description"
        ></p>
        <div class="flex items-center gap-2 my-3">
          <div class="flex-1 border-t border-white/10" />
          <div class="size-2 border border-white/10 rotate-45" />
          <div class="flex-1 border-t border-white/10" />
        </div>
        <div class="text-xs space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="text-white/50">Quantidade:</span>
            <span>x{{ formatNumber(tooltip.item.Amount) }}</span>
          </div>
          <div
            v-if="tooltip.item.Data.Weight && tooltip.item.Data.Weight > 0"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Peso:</span>
            <span>{{ formatWeight((tooltip.item.Amount || 1) * tooltip.item.Data.Weight) }} Kg</span>
          </div>
          <div
            v-if="tooltip.item.Data.Economy && tooltip.item.Data.Economy > 0"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Economia:</span>
            <span>{{ theme.currency }}{{ formatNumber(tooltip.item.Data.Economy) }}</span>
          </div>
          <div
            v-if="tooltip.item.Data.Rarity && rarityNames[tooltip.item.Data.Rarity]"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Raridade:</span>
            <span
              :class="{
                'text-common': 'common' == tooltip.item.Data.Rarity,
                'text-rare': 'rare' == tooltip.item.Data.Rarity,
                'text-epic': 'epic' == tooltip.item.Data.Rarity,
                'text-legendary': 'legendary' == tooltip.item.Data.Rarity,
              }"
            >
              {{ rarityNames[tooltip.item.Data.Rarity] }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>
