<script setup>
/**
 * Seletor de tipo de roubo, no molde do ItemSelect: usa o Dropdown.vue (Teleport +
 * `dialogIgnore`, então funciona aninhado dentro do Dialog) com busca por título e
 * identificador.
 *
 * Existe porque o Dropdown do projeto é genérico — recebe slots, não uma lista de
 * opções — e replicar esse markup em cada tela que precisa escolher um tipo é
 * onde uma das cópias fica para trás.
 */
import { computed, ref, watch } from "vue";
import { theme } from "@stores/theme";
import { admin } from "@stores/admin";
import Container from "@components/Container.vue";
import SearchInput from "@components/SearchInput.vue";
import Dropdown from "@components/Dropdown.vue";
import Empty from "@components/Empty.vue";
import ChevronDown from "@icons/ChevronDown.vue";

const props = defineProps({
  modelValue: { default: "" },
  label: { default: "Tipo de roubo" },
  placeholder: { default: "Selecione um tipo..." },
  compact: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

const search = ref("");

const selected = computed(() => admin.modes.find((entry) => entry.Name === props.modelValue));

const filtered = computed(() => {
  const query = search.value.toLowerCase().trim();

  return admin.modes.filter(
    (entry) =>
      !query ||
      (entry.Title || "").toLowerCase().includes(query) ||
      entry.Name.toLowerCase().includes(query),
  );
});

function select(entry, close) {
  emit("update:modelValue", entry.Name);
  close();
}

watch(
  () => props.modelValue,
  () => (search.value = ""),
);
</script>

<template>
  <Dropdown>
    <template #trigger="{ isOpen }">
      <Container
        :class="[
          'relative z-0 w-full transition',
          compact ? 'py-2 px-2.5' : 'pl-5 pr-5 pt-7 pb-3',
          isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
        ]"
      >
        <label v-if="!compact" class="absolute top-3 left-5 text-white/50 text-xs pointer-events-none">
          {{ label }}
        </label>
        <div class="flex items-center gap-2">
          <p :class="['flex-1 truncate', !selected ? 'text-white/40' : '']">
            {{ selected ? selected.Title || selected.Name : placeholder }}
          </p>
          <ChevronDown class="text-white/50 size-4 min-w-4 shrink-0" />
        </div>
      </Container>
    </template>

    <template #content="{ close: closeDropdown }">
      <div class="bg-from ring-1 p-2 ring-white/5 rounded-lg mt-1 w-full space-y-2">
        <SearchInput v-model="search" placeholder="Buscar tipo..." />

        <div class="max-h-48 overflow-hidden overflow-y-auto scrollbar-hide space-y-0.5">
          <Empty v-if="filtered.length === 0" text="Nenhum tipo encontrado." />

          <button
            v-for="entry in filtered"
            :key="entry.Name"
            type="button"
            :class="[
              'w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition text-sm flex items-center gap-2',
              entry.Name === modelValue
                ? theme.grayscale
                  ? 'bg-white text-from ring-white'
                  : 'bg-main text-mainText ring-main'
                : 'text-white/60 ring-transparent hover:bg-white/10 hover:text-white',
            ]"
            @click="select(entry, closeDropdown)"
          >
            <span class="flex-1 truncate">{{ entry.Title || entry.Name }}</span>
            <span v-if="!entry.Enabled" class="text-xs opacity-60">desativado</span>
          </button>
        </div>
      </div>
    </template>
  </Dropdown>
</template>
