import { defineStore } from "pinia";
import { ref } from "vue";
import { getItemDef } from "@stores/theme";

export const useSettingsStore = defineStore("settings", () => {
  const display = ref(false);
  const player = ref({ Name: "", Avatar: "", Passport: 0 });
  const items = ref({});
  const queue = ref([]);
  const title = ref("");
  const name = ref("");
  const slots = ref(0);
  const refundPercentage = ref(50);
  const now = ref(Math.floor(Date.now() / 1000));
  const tooltip = ref({ display: false, position: { x: 0, y: 0 }, item: null });

  return {
    display,
    player,
    items,
    queue,
    title,
    name,
    slots,
    refundPercentage,
    now,
    tooltip,
    showTooltip: (event, item) => {
      const itemData = getItemDef(item.key);
      if (!itemData) return;

      tooltip.value.display = true;
      tooltip.value.position.x = event.clientX;
      tooltip.value.position.y = event.clientY;
      tooltip.value.item = { ...item, Data: itemData };
    },
    hideTooltip: () => {
      tooltip.value.display = false;
      tooltip.value.item = null;
    },
    updateTooltipPosition: (event) => {
      if (tooltip.value.display) {
        tooltip.value.position.x = event.clientX;
        tooltip.value.position.y = event.clientY;
      }
    },
  };
});
