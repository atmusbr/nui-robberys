import { createApp } from "vue";
import App from "./App.vue";
import tooltip from "@directives/tooltip";
import isBrowser from "@utils/isBrowser";
import "./style.css";

async function bootstrap() {
  if (import.meta.env.DEV && isBrowser()) {
    await import("./mock/browser"); // patch de fetch ativo ANTES do mount
  }

  // Registrado global: várias telas trocam texto por ícone e o `title` nativo não
  // serve — demora ~1s para aparecer e ignora o tema.
  createApp(App).directive("tooltip", tooltip).mount("#app");
}

bootstrap();
