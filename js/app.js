/**
 * Bingo Caótico — UI, Supabase Realtime e cartas de poder.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import {
  supabaseUrl,
  supabaseAnonKey,
  STORAGE_PREFIX,
  AUTO_DRAW_MS,
  POWER_LABELS,
  POWER_DESCRIPTIONS,
  POWER_DURATIONS,
  POWER_CARD_TYPES,
} from "./config.js?v=8";

import {
  generateCard,
  initialMarks,
  cellKey,
  canMarkCell,
  hasCompleteRow,
  hasFullCard,
  drawNextNumber,
  randomStartingPowerCards,
  randomSmokeCells,
  randomSmokeCellKeysGeneric,
  findGoldenMagnetTarget,
  shuffledCellOrder,
  GRID_SIZE,
  FREE,
} from "./game-logic.js?v=8";

// ---------- Supabase ----------
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ---------- Estado local ----------
/** @type {string|null} */
let playerId = null;
/** @type {string|null} */
let roomCode = null;
/** @type {string|null} */
let playerName = null;
/** @type {boolean} */
let isHost = false;
/** @type {string[][]|null} */
let card = null;
/** @type {Record<string, boolean>} */
let marks = {};
/** @type {string[]} */
let powerCards = [];
/** @type {Set<string>} */
let drawnSet = new Set();
/** @type {number[]} */
let drawnList = [];

let autoDrawTimer = null;
/** @type {{linha: object|null, cartela: object|null}} */
let premios = { linha: null, cartela: null };
let lastModalKey = "";
let recarregandoSala = false;
let recarregarTimer = null;
let geloTimer = null;
/** @type {import('@supabase/supabase-js').RealtimeChannel|null} */
let roomChannel = null;
let effectTickTimer = null;
let pendingAttackCard = null;

// ---------- DOM ----------
const screenLobby = document.getElementById("screen-lobby");
const screenJogo = document.getElementById("screen-jogo");
const inputNome = document.getElementById("input-nome");
const inputSala = document.getElementById("input-sala");
const lobbyErro = document.getElementById("lobby-erro");
const btnCriar = document.getElementById("btn-criar-sala");
const btnEntrar = document.getElementById("btn-entrar-sala");

const labelSala = document.getElementById("label-sala");
const labelHost = document.getElementById("label-host");
const labelUltimo = document.getElementById("label-ultimo-numero");
const bolasEl = document.getElementById("bolas-sorteadas");
const hostControls = document.getElementById("host-controls");
const btnSortear = document.getElementById("btn-sortear");
const toggleAuto = document.getElementById("toggle-auto");
const listaJogadores = document.getElementById("lista-jogadores");
const cartelaGrid = document.getElementById("cartela-grid");
const overlayGelo = document.getElementById("overlay-gelo");
const avisoPoder = document.getElementById("aviso-poder");
const btnBingo = document.getElementById("btn-bingo");
const labelFase = document.getElementById("label-fase");
const dicaFase = document.getElementById("dica-fase");
const painelPoderes = document.getElementById("painel-poderes");

const modalAlvo = document.getElementById("modal-alvo");
const modalAlvoCarta = document.getElementById("modal-alvo-carta");
const listaAlvos = document.getElementById("lista-alvos");
const modalVitoria = document.getElementById("modal-vitoria");
const tituloVitoria = document.getElementById("titulo-vitoria");
const textoVitoria = document.getElementById("texto-vitoria");

// ---------- Persistência local (cartela + marcações) ----------
function storageKey(sala, id) {
  return `${STORAGE_PREFIX}:${sala}:${id}`;
}

function loadLocalState(sala, id) {
  const raw = localStorage.getItem(storageKey(sala, id));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveLocalState() {
  if (!roomCode || !playerId || !card) return;
  localStorage.setItem(
    storageKey(roomCode, playerId),
    JSON.stringify({ card, marks })
  );
}

function getOrCreatePlayerId() {
  const key = `${STORAGE_PREFIX}:playerId`;
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

function normalizeSala(code) {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function supabaseConfigurado() {
  return Boolean(supabaseUrl && supabaseAnonKey && supabaseAnonKey.length > 20);
}

/** Converte linhas da tabela em mapa no formato legado (Firebase). */
function playersToMap(rows) {
  /** @type {Record<string, object>} */
  const map = {};
  for (const row of rows || []) {
    map[row.player_id] = {
      name: row.name,
      powerCards: row.power_cards || [],
      effects: row.effects || {},
      alert: row.alert || null,
    };
  }
  return map;
}

/** Monta estado da sala no formato usado pela UI. */
function parsePremios(winner) {
  if (!winner) return { linha: null, cartela: null };
  if (winner.linha || winner.cartela) {
    return { linha: winner.linha || null, cartela: winner.cartela || null };
  }
  return { linha: null, cartela: null };
}

function mergeRoomState(room, playerRows) {
  if (!room) return null;
  const drawn = Array.isArray(room.drawn_numbers) ? room.drawn_numbers : [];
  return {
    hostId: room.host_id,
    autoDraw: room.auto_draw,
    drawnOrder: drawn.map((n) => Number(n)).filter((n) => !Number.isNaN(n)),
    winner: room.winner,
    players: playersToMap(playerRows),
  };
}

async function fetchSalaCompleta(code) {
  const [{ data: room, error: roomErr }, { data: players, error: plErr }] =
    await Promise.all([
      supabase.from("bingo_rooms").select("*").eq("code", code).maybeSingle(),
      supabase.from("bingo_players").select("*").eq("room_code", code),
    ]);
  if (roomErr) throw roomErr;
  if (plErr) throw plErr;
  return { room, players: players || [] };
}

function applySalaData(data) {
  if (!data) return;

  isHost = data.hostId === playerId;
  hostControls.hidden = !isHost;
  labelHost.textContent = isHost ? "Você é o host" : "Host na sala";

  drawnList = Array.isArray(data.drawnOrder) ? data.drawnOrder : [];
  drawnSet = new Set(drawnList.map(String));

  renderBolSorteados();
  premios = parsePremios(data.winner);
  renderListaJogadores(data.players || {});
  atualizarFaseUI();
  const me = data.players?.[playerId];
  if (me?.powerCards) {
    powerCards = me.powerCards;
    renderPoderes();
  }
  aplicarEfeitosRemotos(me);

  mostrarPremioSeNovo();

  toggleAuto.checked = !!data.autoDraw;
  gerenciarAutoDraw(data.autoDraw && !premios.cartela);
}

// ---------- Lobby ----------
function showErro(msg) {
  lobbyErro.textContent = msg;
  lobbyErro.hidden = !msg;
}

async function criarSala() {
  if (!supabaseConfigurado()) {
    showErro("Configure js/config.js com URL e chave do Supabase.");
    return;
  }
  const nome = inputNome.value.trim();
  const sala = normalizeSala(inputSala.value);
  if (!nome || !sala) {
    showErro("Preencha nome e código da sala.");
    return;
  }
  showErro("");
  playerId = getOrCreatePlayerId();
  playerName = nome;
  roomCode = sala;

  const { room: existente } = await fetchSalaCompleta(sala);
  if (existente) {
    showErro("Esta sala já existe. Use Entrar na Sala ou outro código.");
    return;
  }

  const local = loadLocalState(sala, playerId);
  if (local?.card) {
    card = local.card;
    marks = local.marks || initialMarks();
  } else {
    card = generateCard();
    marks = initialMarks();
    saveLocalState();
  }

  powerCards = randomStartingPowerCards(POWER_CARD_TYPES);
  isHost = true;

  const { error: errRoom } = await supabase.from("bingo_rooms").insert({
    code: sala,
    host_id: playerId,
    auto_draw: false,
    drawn_numbers: [],
    winner: null,
  });
  if (errRoom) {
    showErro(errRoom.message);
    return;
  }

  const { error: errPl } = await supabase.from("bingo_players").insert({
    room_code: sala,
    player_id: playerId,
    name: nome,
    power_cards: powerCards,
    effects: {},
    alert: null,
  });
  if (errPl) {
    showErro(errPl.message);
    return;
  }

  entrarTelaJogo();
}

async function entrarSala() {
  if (!supabaseConfigurado()) {
    showErro("Configure js/config.js com URL e chave do Supabase.");
    return;
  }
  const nome = inputNome.value.trim();
  const sala = normalizeSala(inputSala.value);
  if (!nome || !sala) {
    showErro("Preencha nome e código da sala.");
    return;
  }
  showErro("");
  playerId = getOrCreatePlayerId();
  playerName = nome;
  roomCode = sala;

  const { room, players } = await fetchSalaCompleta(sala);
  if (!room) {
    showErro("Sala não encontrada. Peça o código ao host ou crie uma.");
    return;
  }

  isHost = room.host_id === playerId;

  const local = loadLocalState(sala, playerId);
  if (local?.card) {
    card = local.card;
    marks = local.marks || initialMarks();
  } else {
    card = generateCard();
    marks = initialMarks();
    saveLocalState();
  }

  const existing = players.find((p) => p.player_id === playerId);
  if (existing) {
    powerCards =
      existing.power_cards?.length > 0
        ? existing.power_cards
        : randomStartingPowerCards(POWER_CARD_TYPES);
    await supabase
      .from("bingo_players")
      .update({
        name: nome,
        power_cards: existing.power_cards?.length ? existing.power_cards : powerCards,
      })
      .eq("room_code", sala)
      .eq("player_id", playerId);
  } else {
    powerCards = randomStartingPowerCards(POWER_CARD_TYPES);
    await supabase.from("bingo_players").insert({
      room_code: sala,
      player_id: playerId,
      name: nome,
      power_cards: powerCards,
      effects: {},
      alert: null,
    });
  }

  entrarTelaJogo();
}

function entrarTelaJogo() {
  screenLobby.classList.remove("active");
  screenLobby.hidden = true;
  screenJogo.hidden = false;
  screenJogo.classList.add("active");

  labelSala.textContent = roomCode;
  hostControls.hidden = !isHost;

  renderCartela();
  renderPoderes();
  escutarSala();
  iniciarTickerEfeitos();
}

btnCriar.addEventListener("click", () => criarSala());
btnEntrar.addEventListener("click", () => entrarSala());

// ---------- Sincronização da sala (Realtime) ----------
function pedirRecarregarSala() {
  if (recarregarTimer) return;
  recarregarTimer = setTimeout(() => {
    recarregarTimer = null;
    recarregarSala();
  }, 500);
}

async function recarregarSala() {
  if (!roomCode || recarregandoSala) return;
  recarregandoSala = true;
  try {
    const { room, players } = await fetchSalaCompleta(roomCode);
    applySalaData(mergeRoomState(room, players));
  } catch (err) {
    console.warn("Falha ao atualizar a sala:", err?.message || err);
  } finally {
    recarregandoSala = false;
  }
}

function escutarSala() {
  if (roomChannel) {
    supabase.removeChannel(roomChannel);
    roomChannel = null;
  }

  roomChannel = supabase
    .channel(`bingo:${roomCode}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "bingo_rooms",
        filter: `code=eq.${roomCode}`,
      },
      () => pedirRecarregarSala()
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "bingo_players",
        filter: `room_code=eq.${roomCode}`,
      },
      () => pedirRecarregarSala()
    )
    .subscribe();

  recarregarSala();
}

function renderBolSorteados() {
  const ultimo = drawnList.length ? drawnList[drawnList.length - 1] : null;
  labelUltimo.textContent = ultimo ?? "—";
  bolasEl.innerHTML = "";
  drawnList.forEach((n, i) => {
    const el = document.createElement("span");
    el.className = "bola";
    el.textContent = n;
    if (i === drawnList.length - 1) el.classList.add("ultima");
    bolasEl.appendChild(el);
  });
}

function renderListaJogadores(players) {
  listaJogadores.innerHTML = "";
  const ids = Object.keys(players).sort((a, b) =>
    (players[a].name || "").localeCompare(players[b].name || "")
  );

  for (const id of ids) {
    const p = players[id];
    const li = document.createElement("li");
    if (id === playerId) li.classList.add("eu");

    const nome = document.createElement("span");
    nome.textContent = p.name || "Jogador";
    li.appendChild(nome);

    if (premios.linha?.playerId === id) {
      const badge = document.createElement("span");
      badge.className = "badge-premio";
      badge.textContent = "LINHA";
      li.appendChild(badge);
    }
    if (premios.cartela?.playerId === id) {
      const badge = document.createElement("span");
      badge.className = "badge-premio";
      badge.textContent = "CARTELA";
      li.appendChild(badge);
    }
    listaJogadores.appendChild(li);
  }
}

function atualizarFaseUI() {
  if (premios.cartela) {
    labelFase.textContent = `Cartela cheia: ${premios.cartela.name}`;
    btnBingo.textContent = "FIM";
    btnBingo.disabled = true;
    dicaFase.textContent = "Jogo encerrado.";
  } else if (premios.linha) {
    labelFase.textContent = `Fase: Cartela cheia (linha: ${premios.linha.name})`;
    btnBingo.textContent = "CARTELA CHEIA!";
    btnBingo.disabled = false;
    dicaFase.textContent = "Quem fechar a cartela inteira ganha o segundo prêmio.";
  } else {
    labelFase.textContent = "Fase: Linha";
    btnBingo.textContent = "LINHA!";
    btnBingo.disabled = false;
    dicaFase.textContent = "1º: feche uma linha horizontal. 2º: feche a cartela toda.";
  }
}

function mostrarPremioSeNovo() {
  const key = `${premios.linha?.playerId || ""}|${premios.cartela?.playerId || ""}`;
  if (!key.replace("|", "") || key === lastModalKey) return;
  lastModalKey = key;

  if (premios.cartela) {
    tituloVitoria.textContent = "CARTELA CHEIA!";
    textoVitoria.textContent =
      premios.cartela.playerId === playerId
        ? "Você fechou a cartela toda! 🎉"
        : `${premios.cartela.name} fechou a cartela toda!`;
    if (!modalVitoria.open) modalVitoria.showModal();
    return;
  }
  if (premios.linha) {
    tituloVitoria.textContent = "LINHA!";
    textoVitoria.textContent =
      premios.linha.playerId === playerId
        ? "Você fechou uma linha! O jogo segue para cartela cheia."
        : `${premios.linha.name} fechou uma linha. Agora vale cartela cheia!`;
    if (!modalVitoria.open) modalVitoria.showModal();
  }
}

// ---------- Cartela ----------
function renderCartela() {
  if (!card) return;
  cartelaGrid.innerHTML = "";
  const center = Math.floor(GRID_SIZE / 2);

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const value = card[row][col];
      const key = cellKey(row, col);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      cell.dataset.key = key;
      cell.setAttribute("role", "gridcell");

      if (value === FREE) {
        cell.classList.add("free");
        cell.textContent = FREE;
        cell.disabled = true;
      } else {
        cell.textContent = value;
        if (marks[key]) cell.classList.add("marcada");
        cell.addEventListener("click", () => onCellClick(row, col, value, key));
      }

      cartelaGrid.appendChild(cell);
    }
  }
}

function onCellClick(row, col, value, key) {
  if (overlayGelo.classList.contains("ativo")) return;
  if (!canMarkCell(value, marks, key, drawnSet)) return;
  marks[key] = true;
  saveLocalState();
  renderCartela();
  reapplySmokeOverlays();
}

// ---------- Host: sorteio ----------
btnSortear.addEventListener("click", () => sortearUm());

toggleAuto.addEventListener("change", async () => {
  if (!isHost || !roomCode) {
    toggleAuto.checked = false;
    return;
  }
  await supabase
    .from("bingo_rooms")
    .update({ auto_draw: toggleAuto.checked })
    .eq("code", roomCode);
});

async function sortearUm() {
  if (!isHost || !roomCode || premios.cartela) return;
  const { data: room } = await supabase
    .from("bingo_rooms")
    .select("drawn_numbers")
    .eq("code", roomCode)
    .single();
  const list = Array.isArray(room?.drawn_numbers) ? room.drawn_numbers : [];
  const next = drawNextNumber(list);
  if (next === null) return;
  await supabase
    .from("bingo_rooms")
    .update({ drawn_numbers: [...list, next] })
    .eq("code", roomCode);
}

function gerenciarAutoDraw(ativo) {
  if (!isHost) {
    if (autoDrawTimer) {
      clearInterval(autoDrawTimer);
      autoDrawTimer = null;
    }
    return;
  }
  if (ativo && !autoDrawTimer) {
    autoDrawTimer = setInterval(() => sortearUm(), AUTO_DRAW_MS);
  }
  if (!ativo && autoDrawTimer) {
    clearInterval(autoDrawTimer);
    autoDrawTimer = null;
  }
}

// ---------- BINGO (linha → cartela cheia) ----------
btnBingo.addEventListener("click", async () => {
  const { data: room } = await supabase
    .from("bingo_rooms")
    .select("winner")
    .eq("code", roomCode)
    .single();
  const atual = parsePremios(room?.winner);
  const claim = { playerId, name: playerName, at: Date.now() };

  if (!atual.linha) {
    if (!hasCompleteRow(card, marks, drawnSet)) {
      avisoRapido("Linha inválida: marque 5 casas da mesma fileira com números já sorteados.", 3500);
      return;
    }
    await supabase
      .from("bingo_rooms")
      .update({ winner: { linha: claim, cartela: null } })
      .eq("code", roomCode);
    return;
  }

  if (atual.cartela) {
    avisoRapido("O jogo já acabou.", 2000);
    return;
  }

  if (!hasFullCard(card, marks, drawnSet)) {
    avisoRapido("Cartela incompleta: todas as casas precisam estar marcadas com números sorteados.", 3500);
    return;
  }

  await supabase
    .from("bingo_rooms")
    .update({ winner: { linha: atual.linha, cartela: claim } })
    .eq("code", roomCode);
});

// ---------- Poderes ----------
function renderPoderes() {
  painelPoderes.innerHTML = "";
  powerCards.forEach((tipo, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "carta-poder";
    btn.innerHTML = `<strong>${POWER_LABELS[tipo] || tipo}</strong><small>${POWER_DESCRIPTIONS[tipo] || ""}</small>`;
    btn.addEventListener("click", () => usarPoder(tipo, index));
    painelPoderes.appendChild(btn);
  });
}

async function usarPoder(tipo, index) {
  if (!roomCode || !playerId) return;

  if (tipo === "ima-dourado") {
    const alvo = findGoldenMagnetTarget(card, marks, drawnSet);
    if (!alvo) {
      avisoRapido("Nenhum número sorteado livre na sua cartela.", 2500);
      return;
    }
    marks[alvo.key] = true;
    saveLocalState();
    renderCartela();
    await consumirCarta(index);
    avisoRapido("Ímã Dourado marcou " + alvo.value + "!", 2500);
    return;
  }

  pendingAttackCard = { tipo, index };
  modalAlvoCarta.textContent = POWER_LABELS[tipo];
  listaAlvos.innerHTML = "";

  const { data: players } = await supabase
    .from("bingo_players")
    .select("player_id, name")
    .eq("room_code", roomCode);

  for (const p of players || []) {
    if (p.player_id === playerId) continue;
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn secondary";
    b.textContent = p.name || p.player_id;
    b.addEventListener("click", () => {
      modalAlvo.close();
      aplicarAtaque(p.player_id, p.name, pendingAttackCard.tipo, pendingAttackCard.index);
      pendingAttackCard = null;
    });
    li.appendChild(b);
    listaAlvos.appendChild(li);
  }

  if (!listaAlvos.children.length) {
    avisoRapido("Não há outros jogadores para atacar.", 2500);
    pendingAttackCard = null;
    return;
  }

  modalAlvo.showModal();
}

async function aplicarAtaque(targetId, targetName, tipo, cardIndex) {
  const now = Date.now();
  const dur = POWER_DURATIONS[tipo];
  const expiraEm = now + dur;

  /** @type {Record<string, unknown>} */
  const effectPayload = { expiraEm };
  if (tipo === "terremoto") {
    effectPayload.ordem = shuffledCellOrder();
  }
  if (tipo === "cortina-fumaca") {
    effectPayload.cells =
      targetId === playerId && card
        ? randomSmokeCells(card, 5)
        : randomSmokeCellKeysGeneric(5);
  }

  const { data: alvoRow } = await supabase
    .from("bingo_players")
    .select("effects")
    .eq("room_code", roomCode)
    .eq("player_id", targetId)
    .single();

  const effects = { ...(alvoRow?.effects || {}), [tipo]: effectPayload };

  await supabase
    .from("bingo_players")
    .update({
      effects,
      alert: {
        from: playerName,
        card: POWER_LABELS[tipo],
        expiraEm: now + 4000,
      },
    })
    .eq("room_code", roomCode)
    .eq("player_id", targetId);

  await consumirCarta(cardIndex);
  avisoRapido(`Você lançou ${POWER_LABELS[tipo]} em ${targetName}!`, 2500);
}

async function consumirCarta(index) {
  powerCards = powerCards.filter((_, i) => i !== index);
  await supabase
    .from("bingo_players")
    .update({ power_cards: powerCards })
    .eq("room_code", roomCode)
    .eq("player_id", playerId);
  renderPoderes();
}

// ---------- Efeitos visuais ----------
let currentEffects = {};
/** @type {object|null} */
let currentAlert = null;

function setGeloAtivo(ativo, duracaoMs = 0) {
  overlayGelo.classList.toggle("ativo", ativo);
  overlayGelo.hidden = !ativo;
  overlayGelo.setAttribute("aria-hidden", ativo ? "false" : "true");
  if (geloTimer) {
    clearTimeout(geloTimer);
    geloTimer = null;
  }
  if (ativo && duracaoMs > 0) {
    geloTimer = setTimeout(() => setGeloAtivo(false), duracaoMs);
  }
}

function aplicarEfeitosRemotos(me) {
  if (!me) {
    setGeloAtivo(false);
    cartelaGrid.classList.remove("terremoto");
    clearSmoke();
    return;
  }

  const effects = me.effects || {};
  currentAlert = me.alert || null;
  const now = Date.now();

  if (me.alert && me.alert.expiraEm > now) {
    avisoPoder.hidden = false;
    avisoPoder.textContent = `${me.alert.from} usou ${me.alert.card} contra você!`;
  } else if (avisoPoder.textContent.includes("usou")) {
    avisoPoder.hidden = true;
  }

  const gelo = effects["congelar-mouse"];
  const geloAtivo = Boolean(gelo && Number(gelo.expiraEm) > now);
  setGeloAtivo(geloAtivo, geloAtivo ? Number(gelo.expiraEm) - now : 0);

  const terr = effects.terremoto;
  if (terr && terr.expiraEm > now && Array.isArray(terr.ordem)) {
    cartelaGrid.classList.add("terremoto");
    aplicarOrdemTerremoto(terr.ordem);
  } else {
    cartelaGrid.classList.remove("terremoto");
    limparOrdemTerremoto();
  }

  const fum = effects["cortina-fumaca"];
  if (fum && fum.expiraEm > now && fum.cells) {
    aplicarFumaca(fum.cells);
  } else {
    clearSmoke();
  }

  currentEffects = effects;
}

function aplicarOrdemTerremoto(ordem) {
  const cells = [...cartelaGrid.querySelectorAll(".cell")];
  ordem.forEach((flatIdx, visualOrder) => {
    const cell = cells[flatIdx];
    if (cell) cell.style.order = String(visualOrder);
  });
}

function limparOrdemTerremoto() {
  cartelaGrid.querySelectorAll(".cell").forEach((c) => {
    c.style.order = "";
  });
}

function aplicarFumaca(cells) {
  const set = new Set(cells);
  cartelaGrid.querySelectorAll(".cell").forEach((cell) => {
    const key = cell.dataset.key;
    let smoke = cell.querySelector(".smoke");
    if (set.has(key)) {
      if (!smoke) {
        smoke = document.createElement("span");
        smoke.className = "smoke";
        smoke.textContent = "💨";
        cell.appendChild(smoke);
      }
    } else if (smoke) {
      smoke.remove();
    }
  });
}

function reapplySmokeOverlays() {
  const fum = currentEffects["cortina-fumaca"];
  if (fum?.cells) aplicarFumaca(fum.cells);
}

function clearSmoke() {
  cartelaGrid.querySelectorAll(".smoke").forEach((s) => s.remove());
}

function avisoRapido(texto, ms) {
  avisoPoder.hidden = false;
  avisoPoder.textContent = texto;
  setTimeout(() => {
    if (avisoPoder.textContent === texto) avisoPoder.hidden = true;
  }, ms);
}

function iniciarTickerEfeitos() {
  if (effectTickTimer) clearInterval(effectTickTimer);
  effectTickTimer = setInterval(() => {
    aplicarEfeitosRemotos({
      effects: currentEffects,
      alert: currentAlert,
    });
  }, 1000);
}