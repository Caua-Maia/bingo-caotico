/**
 * Supabase — projeto DEDICADO ao Bingo Caótico (não misturar com outros apps).
 * Dashboard: https://supabase.com/dashboard/project/ucfrduavyetakibzxccw
 */

export const supabaseUrl = "https://ucfrduavyetakibzxccw.supabase.co";

/** Chave anon (JWT) para supabase-js no navegador. */
export const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjZnJkdWF2eWV0YWtpYnp4Y2N3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMDQ2NzksImV4cCI6MjExMTg4MDY3OX0.v-jhEvPWGzY1pE91kVMozgwisxF_XWfR_Kgdv0TSJaU";

/** Alias legado. */
export const supabasePublishableKey = supabaseAnonKey;

/** ID do projeto (referência). */
export const supabaseProjectRef = "ucfrduavyetakibzxccw";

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