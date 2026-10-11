<script setup>
/**
 * Dialog de criar/editar um item da loot table de um tipo de roubo. A lista só
 * é persistida no `SaveMode` final — este dialog só edita o rascunho local
 * (array `Loot` do form pai), nunca chama fetchNui. Mirror de
 * airdrop/LootDialog.vue e crafting/RecipeDialog.vue.
 */
import { reactive, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import ItemSelect from "@components/ItemSelect.vue";
import Box from "@icons/Box.vue";
import { notify } from "@stores/notifications";
import { itemCatalog } from "@stores/theme";

const props = defineProps({
  show: { type: Boolean, default: false },
  loot: { default: null }, // null = novo item
});
const emit = defineEmits(["close", "save"]);

const newDraft = () => ({ Item: "", Chance: 100, Min: 1, Max: 1 });
const draft = reactive(newDraft());

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    Object.assign(draft, newDraft(), props.loot ? { ...props.loot } : {});
  },
);

function save() {
  const item = draft.Item;
  const chance = Number(draft.Chance);
  const min = Number(draft.Min);
  const max = Number(draft.Max);

  if (!item) {
    notify({ type: "vermelho", title: "Atenção", text: "Selecione o item." });
    return;
  }
  if (Number.isNaN(chance) || chance < 1 || chance > 100) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma chance entre 1 e 100." });
    return;
  }
  if (Number.isNaN(min) || min < 1 || Number.isNaN(max) || max < min) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "Informe uma quantidade válida (máximo maior ou igual ao mínimo).",
    });
    return;
  }

  emit("save", { Item: item, Chance: chance, Min: min, Max: max });
}
</script>

<template>
  <Dialog
    :show="show"
    :title="loot ? 'Editar item de loot' : 'Novo item de loot'"
    :icon="Box"
    confirm-text="Salvar item"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-5 text-left">
      <ItemSelect v-model="draft.Item" :catalog="itemCatalog" label="Item" placeholder="Selecione o item..." />

      <Input v-model="draft.Chance" label="Chance (1-100)" number step="1" />

      <div class="grid grid-cols-2 gap-3">
        <Input v-model="draft.Min" label="Quantidade mínima" number step="1" />
        <Input v-model="draft.Max" label="Quantidade máxima" number step="1" />
      </div>
    </div>
  </Dialog>
</template>
