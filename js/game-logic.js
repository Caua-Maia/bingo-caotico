/**
 * Lógica pura do Bingo: cartela, marcações, linhas e validação.
 */

export const FREE = "FREE";
export const GRID_SIZE = 5;

/** Faixas por coluna: col 0 → 1-10, …, col 4 → 41-50 */
const COLUMN_RANGES = [
  [1, 10],
  [11, 20],
  [21, 30],
  [31, 40],
  [41, 50],
];

/**
 * Embaralha array (Fisher–Yates).
 * @param {unknown[]} arr
 * @param {() => number} [random]
 */
export function shuffle(arr, random = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Gera cartela 5×5: centro FREE; cada coluna com 2 números únicos da faixa (4 linhas × 5 colunas = 20 + FREE).
 * @returns {string[][]} matriz [row][col] com números ou FREE
 */
export function generateCard() {
  const grid = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(null)
  );
  const center = Math.floor(GRID_SIZE / 2);
  grid[center][center] = FREE;

  for (let col = 0; col < GRID_SIZE; col++) {
    const [min, max] = COLUMN_RANGES[col];
    const pool = [];
    for (let n = min; n <= max; n++) pool.push(n);
    const need = col === center ? 4 : 5;
    const picked = shuffle(pool).slice(0, need);
    let pickIdx = 0;
    for (let row = 0; row < GRID_SIZE; row++) {
      if (row === center && col === center) continue;
      grid[row][col] = String(picked[pickIdx++]);
    }
  }
  return grid;
}

/**
 * Marcações iniciais (apenas FREE).
 * @returns {Record<string, boolean>}
 */
export function initialMarks() {
  const center = Math.floor(GRID_SIZE / 2);
  return { [`${center}-${center}`]: true };
}

/**
 * Chave da célula row-col.
 */
export function cellKey(row, col) {
  return `${row}-${col}`;
}

/**
 * Lista de linhas vencedoras como arrays de { row, col }.
 */
export function getWinningLines() {
  const lines = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    lines.push(Array.from({ length: GRID_SIZE }, (_, c) => ({ row: r, col: c })));
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    lines.push(Array.from({ length: GRID_SIZE }, (_, r) => ({ row: r, col: c })));
  }
  lines.push(Array.from({ length: GRID_SIZE }, (_, i) => ({ row: i, col: i })));
  lines.push(
    Array.from({ length: GRID_SIZE }, (_, i) => ({
      row: i,
      col: GRID_SIZE - 1 - i,
    }))
  );
  return lines;
}

/**
 * Célula válida: FREE, ou marcada E o número já foi sorteado.
 * Número marcado que não está em sorteados NÃO conta (anti-bingo falso).
 */
export function cellComplete(value, marks, key, drawnSet) {
  if (value === FREE) return true;
  if (!marks[key]) return false;
  return drawnSet.has(String(value));
}

function lineIsComplete(line, card, marks, drawnSet) {
  return line.every(({ row, col }) =>
    cellComplete(card[row][col], marks, cellKey(row, col), drawnSet)
  );
}

/**
 * Primeiro prêmio: uma LINHA HORIZONTAL inteira (5 casas válidas).
 * Coluna e diagonal não valem nesta fase.
 */
export function hasCompleteRow(card, marks, drawnSet) {
  for (let r = 0; r < GRID_SIZE; r++) {
    const line = Array.from({ length: GRID_SIZE }, (_, c) => ({ row: r, col: c }));
    if (lineIsComplete(line, card, marks, drawnSet)) return true;
  }
  return false;
}

/**
 * Segundo prêmio: cartela cheia (todas as 25 casas válidas).
 */
export function hasFullCard(card, marks, drawnSet) {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!cellComplete(card[r][c], marks, cellKey(r, c), drawnSet)) {
        return false;
      }
    }
  }
  return true;
}

/** @deprecated use hasCompleteRow / hasFullCard */
export function hasBingo(card, marks, drawnSet) {
  return hasCompleteRow(card, marks, drawnSet);
}

/**
 * Jogador pode marcar esta célula?
 */
export function canMarkCell(value, marks, key, drawnSet) {
  if (value === FREE) return false;
  if (marks[key]) return false;
  return drawnSet.has(String(value));
}

/**
 * Sorteia um número de 1–50 ainda não sorteado, ou null se acabou.
 */
export function drawNextNumber(drawnList) {
  const used = new Set(drawnList.map(String));
  const rest = [];
  for (let n = 1; n <= 50; n++) {
    if (!used.has(String(n))) rest.push(n);
  }
  if (rest.length === 0) return null;
  return rest[Math.floor(Math.random() * rest.length)];
}

/**
 * Duas cartas de poder aleatórias (pode repetir tipo se baralho pequeno — aqui sorteamos sem reposição do pool).
 */
export function randomStartingPowerCards(pool) {
  const shuffled = shuffle([...pool]);
  return shuffled.slice(0, 2);
}

/**
 * Escolhe 5 células aleatórias (não FREE) para fumaça.
 */
export function randomSmokeCells(card, count = 5) {
  const cells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (card[r][c] !== FREE) cells.push(cellKey(r, c));
    }
  }
  return shuffle(cells).slice(0, Math.min(count, cells.length));
}

/** Células aleatórias 5×5 exceto centro FREE (quando não temos a cartela do alvo). */
export function randomSmokeCellKeysGeneric(count = 5) {
  const center = Math.floor(GRID_SIZE / 2);
  const cells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (r === center && c === center) continue;
      cells.push(cellKey(r, c));
    }
  }
  return shuffle(cells).slice(0, Math.min(count, cells.length));
}

/**
 * Para Ímã Dourado: primeira célula não marcada cujo número já está sorteado.
 */
export function findGoldenMagnetTarget(card, marks, drawnSet) {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const value = card[r][c];
      if (value === FREE) continue;
      const key = cellKey(r, c);
      if (!marks[key] && drawnSet.has(String(value))) {
        return { row: r, col: c, key, value };
      }
    }
  }
  return null;
}

/**
 * Ordem visual embaralhada dos índices 0..24 para terremoto.
 */
export function shuffledCellOrder() {
  return shuffle(
    Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i)
  );
}