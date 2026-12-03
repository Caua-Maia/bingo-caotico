/**
 * Supabase (Realtime + Postgres) — credenciais do projeto web.
 * Dashboard: https://supabase.com/dashboard/project/_/settings/api
 */

export const supabaseUrl = "https://sncenrdjoxbbzvlxyrcj.supabase.co";

/** Chave publicável (segura no front); não use service_role aqui. */
export const supabasePublishableKey =
  "sb_publishable_WAuJs9Wz4KEGVGw0BWARag_QLIZnMtW";

/** Prefixo das chaves no localStorage (cartela + marcações). */
export const STORAGE_PREFIX = "bingo-caotico";

/** Intervalo do sorteio automático (ms). */
export const AUTO_DRAW_MS = 5000;

/** Cartas de poder disponíveis no baralho. */
export const POWER_CARD_TYPES = [
  "terremoto",
  "cortina-fumaca",
  "congelar-mouse",
  "ima-dourado",
];

export const POWER_LABELS = {
  terremoto: "Terremoto",
  "cortina-fumaca": "Cortina de Fumaça",
  "congelar-mouse": "Congelar Mouse",
  "ima-dourado": "Ímã Dourado",
};

export const POWER_DESCRIPTIONS = {
  terremoto: "Embaralha a cartela do alvo por 8s.",
  "cortina-fumaca": "Cobre 5 casas do alvo com fumaça por 7s.",
  "congelar-mouse": "Bloqueia cliques na cartela do alvo por 5s.",
  "ima-dourado": "Marca 1 número sorteado na sua cartela.",
};

/** Duração dos efeitos (ms). */
export const POWER_DURATIONS = {
  terremoto: 8000,
  "cortina-fumaca": 7000,
  "congelar-mouse": 5000,
};