/**
 * Mock do ambiente NUI/FiveM para rodar o painel no navegador durante o dev.
 *
 * O catálogo de itens NÃO é simulado: vem do mesmo `Theme` que o painel busca no
 * CDN, então as chaves usadas na loot table abaixo são as reais do vRP.
 */
import isBrowser from "@utils/isBrowser";
import { admin } from "@stores/admin";

if (import.meta.env.DEV && isBrowser()) {

  const notifyResult = (success, message, result = success) => {
    if (message) {
      window.postMessage({
        Action: "Notify",
        Payload: { Title: success ? "Sucesso" : "Atenção", Message: message, Type: success ? "verde" : "amarelo" },
      }, "*");
    }

    return result;
  };

  const RESOURCE = "robberys";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const send = (Action, Payload) => window.postMessage({ Action, Payload }, "*");
  const now = () => Math.floor(Date.now() / 1000);

  let modes = [
    {
      Id: 1, Name: "Register", Title: "Roubo a Registradora", Timer: 15, Delay: 3600, Wanted: 60,
      Percentage: 750, Police: null, Explosion: false, Residual: "Resquício de Línter",
      CooldownScope: "Point", NeedItem: null, NeedAmount: 1, NeedConsume: true,
      MoneyItem: "dirtydollar", MoneyMin: 325, MoneyMax: 375, MultiplierMin: 1, MultiplierMax: 1,
      AnimDict: "oddjobs@shop_robbery@rob_till", AnimName: "loop", Enabled: true, Loot: [], Points: 107,
    },
    {
      Id: 2, Name: "Container", Title: "Roubo a Container", Timer: 30, Delay: 3600, Wanted: 120,
      Percentage: 750, Police: null, Explosion: false, Residual: "Resquício de Línter",
      CooldownScope: "Point", NeedItem: null, NeedAmount: 1, NeedConsume: true,
      MoneyItem: "dirtydollar", MoneyMin: 275, MoneyMax: 375, MultiplierMin: 2, MultiplierMax: 3,
      AnimDict: "mini@safe_cracking", AnimName: "dial_turn_anti_fast_1", Enabled: true, Points: 40,
      // Loot de verdade: é o único caso que exercita a aba com conteúdo.
      Loot: [
        { Item: "gunpowder", Chance: 100, Min: 3, Max: 5 },
        { Item: "ration", Chance: 80, Min: 1, Max: 2 },
        { Item: "platinum", Chance: 35, Min: 50, Max: 75 },
        { Item: "treasurebox", Chance: 3, Min: 1, Max: 1 },
      ],
    },
    {
      Id: 3, Name: "Central", Title: "Banco Central", Timer: 600, Delay: 3600, Wanted: 1800,
      Percentage: null, Police: null, Explosion: false, Residual: "Resquício de Línter",
      // Escopo Global: é o caso que a tela "ao vivo" precisa mostrar em destaque.
      CooldownScope: "Global", NeedItem: "lockpick", NeedAmount: 1, NeedConsume: true,
      MoneyItem: "dirtydollar", MoneyMin: 1000000, MoneyMax: 1500000, MultiplierMin: 1, MultiplierMax: 1,
      AnimDict: "mini@safe_cracking", AnimName: "dial_turn_anti_fast_1", Enabled: true, Loot: [], Points: 1,
    },
    {
      Id: 4, Name: "Parkimeter", Title: "Roubo a Parquímetro", Timer: 15, Delay: 3600, Wanted: 60,
      Percentage: 750, Police: null, Explosion: false, Residual: "Resquício de Línter",
      CooldownScope: "Point", NeedItem: null, NeedAmount: 1, NeedConsume: true,
      MoneyItem: "dirtydollar", MoneyMin: 125, MoneyMax: 175, MultiplierMin: 1, MultiplierMax: 1,
      AnimDict: "amb@prop_human_bum_bin@base", AnimName: "base", Enabled: false, Loot: [], Points: 0,
    },
  ];

  // Um punhado por tipo, incluindo um ponto desativado e um sem cofre — os três
  // estados que a lista precisa saber desenhar.
  let points = [
    { Id: 1, ModeName: "Central", Label: "Banco Central", Coords: { x: 252.39, y: 215.72, z: 101.43 }, SafeProp: "p_v_43_safe_s", SafeHeading: 160.7, Enabled: true },
    { Id: 63, ModeName: "Register", Label: null, Coords: { x: 24.97, y: -1344.95, z: 29.68 }, SafeProp: null, SafeHeading: null, Enabled: true },
    { Id: 64, ModeName: "Register", Label: null, Coords: { x: 24.96, y: -1347.28, z: 29.68 }, SafeProp: null, SafeHeading: null, Enabled: false },
    { Id: 170, ModeName: "Container", Label: "Doca sul", Coords: { x: -905.15, y: -2781.36, z: 14.33 }, SafeProp: null, SafeHeading: null, Enabled: true },
    { Id: 171, ModeName: "Container", Label: null, Coords: { x: 1178.63, y: -3126.89, z: 6.22 }, SafeProp: null, SafeHeading: null, Enabled: true },
  ];

  let models = [
    { Id: 1, Model: "prop_parknmeter_01", ModeName: "Parkimeter", Enabled: true },
    { Id: 2, Model: "prop_atm_01", ModeName: "Register", Enabled: true },
  ];

  const settings = {
    SafeModel: "p_v_43_safe_s",
    SafeDistance: 100,
    ZoneRadius: 0.5,
    InteractionDistance: 1.25,
    HistoryDays: 30,
  };

  const payload = () => ({
    Modes: clone(modes),
    Points: clone(points),
    Models: clone(models),
    Settings: clone(settings),
  });

  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (!themeCache) {
      try {
        themeCache = await (await realFetch(THEME_URL)).json();
      } catch (error) {
        console.warn("[mock] Falha ao buscar o tema; usando defaults.", error);
        themeCache = { main: "#5865f2", mainText: "#ffffff" };
      }
    }
    return { ...themeCache };
  };

  const callbacks = {
    Theme: getTheme,
    AdminClose: () => true,

    SavePoint: (body) => {
      if (!body.ModeName) return notifyResult(false, "Escolha um tipo de roubo válido.");
      if (!body.Coords) return notifyResult(false, "Defina a localização do ponto.");

      const point = { ...body, Id: body.Id || Math.max(0, ...points.map((p) => p.Id)) + 1 };
      const index = points.findIndex((p) => p.Id === point.Id);

      if (index >= 0) points.splice(index, 1, point);
      else points.push(point);

      return notifyResult(true, "Ponto salvo.", clone(point));
    },

    DeletePoint: (body) => {
      const id = Number(body?.Id ?? body);
      const index = points.findIndex((p) => p.Id === id);
      if (index === -1) return false;

      points.splice(index, 1);
      return true;
    },

    SaveMode: (body) => {
      if (!String(body.Name || "").trim()) {
        return notifyResult(false, "Informe o identificador do tipo.");
      }

      const existing = modes.find((m) => m.Name === body.Name);

      if (!body.Id && existing) {
        return notifyResult(false, "Já existe um tipo com esse identificador.");
      }

      if (Number(body.MoneyMax) < Number(body.MoneyMin)) {
        return notifyResult(false, "O valor máximo não pode ser menor que o mínimo.");
      }

      const mode = {
        ...body,
        Id: body.Id || Math.max(0, ...modes.map((m) => m.Id)) + 1,
        Points: existing?.Points || 0,
      };

      if (existing) modes.splice(modes.indexOf(existing), 1, mode);
      else modes.push(mode);

      return notifyResult(true, existing ? "Tipo atualizado." : "Tipo criado.", clone(mode));
    },

    DeleteMode: (body) => {
      const name = typeof body === "string" ? body : body?.Name;
      const mode = modes.find((m) => m.Name === name);
      if (!mode) return notifyResult(false, "Tipo não encontrado.");

      const using = points.filter((p) => p.ModeName === name).length;
      if (using > 0) {
        return notifyResult(false, `Existem ${using} ponto(s) usando esse tipo.`);
      }

      modes = modes.filter((m) => m.Name !== name);
      return notifyResult(true, "Tipo removido.");
    },

    SaveModel: (body) => {
      const model = { ...body, Id: body.Id || Math.max(0, ...models.map((m) => m.Id)) + 1 };
      const index = models.findIndex((m) => m.Id === model.Id);

      if (index >= 0) models.splice(index, 1, model);
      else models.push(model);

      return notifyResult(true, "Modelo salvo.", clone(model));
    },

    DeleteModel: (body) => {
      const id = Number(body?.Id ?? body);
      models = models.filter((m) => m.Id !== id);
      return true;
    },

    SaveSettings: (body) => {
      if (Number(body.ZoneRadius) <= 0 || Number(body.InteractionDistance) <= 0) {
        return notifyResult(false, "Raio e distância precisam ser maiores que zero.");
      }

      Object.assign(settings, body);
      return notifyResult(true, "Configurações salvas.", clone(settings));
    },

    PlayerName: (body) => ({ Passport: Number(body?.Passport) || 1, Name: "Felipe Medeiros" }),

    // Muda a cada chamada para o polling de 5s ter o que mostrar mexendo.
    Live: () => ({
      Active: [
        {
          Passport: 1, Name: "Felipe Medeiros", ModeName: "Central", PointId: 1,
          StartedAt: now() - 120, Remaining: 480,
        },
        {
          Passport: 42, Name: "Camila Santos", ModeName: "Register", PointId: 63,
          StartedAt: now() - 5, Remaining: 10,
        },
      ],
      Cooldowns: [
        { PointId: 170, Remaining: 2400 },
        { PointId: 171, Remaining: 900 },
      ],
      ModeCooldowns: [{ ModeName: "Central", PointId: 1, Remaining: 3400 }],
      Instances: 7,
      UpdatedAt: now(),
    }),

    History: (body) => {
      const days = Number(body?.Days) || 7;
      const since = now() - days * 86400;

      return [
        { Id: 1, Passport: 1, Name: "Felipe Medeiros", ModeName: "Central", PointId: 1, Value: 1350000, Completed: true, Police: true, StartedAt: now() - 3600, FinishedAt: now() - 3000 },
        { Id: 2, Passport: 42, Name: "Camila Santos", ModeName: "Register", PointId: 63, Value: 350, Completed: true, Police: false, StartedAt: now() - 7200, FinishedAt: now() - 7185 },
        { Id: 3, Passport: 77, Name: "Pedro Oliveira", ModeName: "Container", PointId: 170, Value: 0, Completed: false, Police: false, StartedAt: now() - 10800, FinishedAt: now() - 10795 },
        { Id: 4, Passport: 1, Name: "Felipe Medeiros", ModeName: "Register", InstanceKey: "Register:33.19_-1348.80_29.49", Value: 340, Completed: true, Police: false, StartedAt: now() - 86400 * 3, FinishedAt: now() - 86400 * 3 + 15 },
      ].filter((row) => row.StartedAt >= since && (!body?.ModeName || row.ModeName === body.ModeName));
    },

    // Sai da NUI e "posiciona" — no navegador devolve uma coordenada fixa.
    SelectPoint: (body) => {
      setTimeout(() => {
        send("AdminOpen", {
          ...payload(),
          Form: { ...body, Coords: { x: 100.5, y: -200.25, z: 30.0 }, SafeHeading: 45.0 },
        });
      }, 300);

      return true;
    },

    GoToPoint: () => true,
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:robberys|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      // Corpo não-JSON: mantém objeto vazio.
    }

    const handler = callbacks[match[1]];
    const data = handler ? await handler(body) : {};
    console.log(`[mock] ${match[1]}`, body, data);

    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const style = document.body.style;
    style.backgroundImage = `url("${BACKGROUND_URL}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
    style.backgroundRepeat = "no-repeat";
  };

  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  const open = (screen) => {
    admin.screen = screen || "points";
    send("AdminOpen", payload());
  };

  window.nui = {
    send,
    open,
    close: () => send("AdminClose"),
    updatePoint: (point) => send("PointUpdated", clone(point)),
    removePoint: (id) => send("PointRemoved", id),
    updateModels: (list) => send("ModelsUpdated", clone(list)),
    updateSettings: (value) => send("SettingsUpdated", clone(value)),
    points: () => open("points"),
    modes: () => open("modes"),
    live: () => open("live"),
    history: () => open("history"),
    reset: () => window.location.reload(),
  };

  setTimeout(() => {
    open();
    console.log(
      [
        "%c[mock] robberys pronto. Helpers em window.nui:",
        "  nui.points()   // pontos de roubo",
        "  nui.modes()    // tipos e loot",
        "  nui.live()     // roubos em andamento",
        "  nui.history()  // histórico",
        "  nui.close()    // fecha o painel",
        "  nui.reset()    // restaura o seed",
      ].join("\n"),
      "font-weight:bold",
    );
  }, 50);
}
