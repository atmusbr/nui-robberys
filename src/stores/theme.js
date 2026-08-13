import { computed, ref } from "vue";
import itemImage from "@utils/itemImage";
import { formatKey } from "@utils/format";

export const theme = ref({
  grayscale: false,
  currency: "R$",
});

const getBase = (key) => String(key || "").split("-")[0];

export const getItemDef = (key) =>
  (theme.value.items || {})[getBase(key)] || null;

export const getItemName = (key) => getItemDef(key)?.Name || formatKey(key);

export const getItemImage = (key) => {
  const def = getItemDef(key);
  return def?.Index != null ? itemImage(def.Index) : null;
};

/**
 * Catálogo `[{Item, Name}]` pro ItemSelect — derivado direto de theme.value.items
 * (já vem de graça no callback Theme, sem precisar de um callback dedicado no
 * server só pra listar itens).
 */
export const itemCatalog = computed(() =>
  Object.entries(theme.value.items || {}).map(([Item, Data]) => ({
    Item,
    Name: Data?.Name || Item,
  })),
);
