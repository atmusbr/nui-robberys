import { computed, reactive } from "vue";

/**
 * Estado do painel de roubos. Singleton reativo (mesmo padrão de theme.js), sem
 * Pinia — o resource não tem fluxo de jogador, só esta tela.
 */
export const admin = reactive({
  isOpen: false,
  screen: "points", // 'points' | 'modes' | 'live' | 'history'

  points: [],
  modes: [],
  models: [],
  settings: {},

  // Rascunho pendente: o formulário sai da NUI para o admin posicionar o ponto no
  // mundo e volta por aqui, com as coordenadas preenchidas.
  pendingPointForm: null,

  // Contador (não booleano) pra suportar dialogs aninhados: só permite o Escape
  // do App fechar o painel quando nenhum dialog filho está aberto.
  openDialogs: 0,
});

export function pushDialog() {
  admin.openDialogs++;
}

export function popDialog() {
  admin.openDialogs = Math.max(0, admin.openDialogs - 1);
}

/**
 * Uma tabela Lua vazia serializa como `{}`, não `[]` — o encoder não distingue
 * array vazio de objeto vazio. Sem isso, um servidor sem pontos entregaria um
 * objeto onde a tela espera lista e o primeiro `.filter` quebraria.
 */
const asArray = (value) => (Array.isArray(value) ? value : []);

export function setData(data) {
  admin.points = asArray(data?.Points);
  admin.modes = asArray(data?.Modes);
  admin.models = asArray(data?.Models);
  admin.settings = data?.Settings || {};
}

/** `merge` só nos broadcasts, que trazem payload magro; a resposta do próprio save vem completa. */
export function upsertPoint(point, merge = false) {
  const index = admin.points.findIndex((entry) => entry.Id === point.Id);

  if (index >= 0) {
    admin.points.splice(index, 1, merge ? { ...admin.points[index], ...point } : point);
  } else {
    admin.points.push(point);
    admin.points.sort((a, b) => a.Id - b.Id);
  }
}

export function removePointLocal(id) {
  admin.points = admin.points.filter((entry) => entry.Id !== id);
}

export function upsertMode(mode) {
  const index = admin.modes.findIndex((entry) => entry.Name === mode.Name);

  if (index >= 0) {
    admin.modes.splice(index, 1, mode);
  } else {
    admin.modes.push(mode);
    admin.modes.sort((a, b) => a.Name.localeCompare(b.Name));
  }
}

export function removeModeLocal(name) {
  admin.modes = admin.modes.filter((entry) => entry.Name !== name);
}

/** Título legível de um tipo, com o identificador como fallback. */
export function modeTitle(name) {
  const mode = admin.modes.find((entry) => entry.Name === name);
  return mode?.Title || name || "-";
}

/**
 * Pontos agrupados por tipo. São 230 numa lista só — sem agrupar, a sidebar vira
 * uma coluna de "Register" indistinguíveis e o admin não acha nada.
 */
export const pointsByMode = computed(() => {
  const groups = new Map();

  for (const point of admin.points) {
    if (!groups.has(point.ModeName)) groups.set(point.ModeName, []);
    groups.get(point.ModeName).push(point);
  }

  return [...groups.entries()]
    .map(([name, points]) => ({ name, title: modeTitle(name), points }))
    .sort((a, b) => a.title.localeCompare(b.title));
});
