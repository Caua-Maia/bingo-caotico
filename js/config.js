/**
 * Supabase (Realtime + Postgres) — credenciais do projeto web.
 * Dashboard: https://supabase.com/dashboard/project/_/settings/api
 */

export const supabaseUrl = "https://sncenrdjoxbbzvlxyrcj.supabase.co";

/**
 * Chave anon (JWT) — padrão para supabase-js no navegador.
 * A chave sb_publishable_* ainda não é aceita por todas as APIs; use esta.
 */
export const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNuY2VucmRqb3hiYnp2bHh5cmNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5NDQ4NjEsImV4cCI6MjEwNzUyMDg2MX0.K1sYHW0yhqemlCnf_QcmjIlWSiN9bTCRVT6WfCMLuqQ";

/** Alias legado (evita quebra se algum módulo antigo ainda importar este nome). */
export const supabasePublishableKey = supabaseAnonKey;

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