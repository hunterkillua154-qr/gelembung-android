import React, { useEffect, useRef, useState } from 'react';
import { Dices, Droplets, Gamepad2, RotateCcw, Sparkles, Trophy, Users, Volume2, VolumeX } from 'lucide-react';
import { CoupleSpace, PartnerId } from '../types/appTypes';
import { FlowerGardenState, awardGardenWater } from '../utils/flowerGarden';
import { FlowerGardenGame } from './FlowerGardenGame';
import {
  getGameMusicEnabled,
  playChessCapture,
  playDiceRoll,
  playGameTap,
  playGameWin,
  playLadderClimb,
  playSnakeSlide,
  playStepHop,
  resumeGameAudioIfSuspended,
  setGameMusicEnabled,
  startGameMusic,
  stopGameMusic,
} from '../utils/soundEffects';

interface GamesSectionProps {
  space: CoupleSpace;
  activePartner: PartnerId;
  onRewardPlant: (pts: number) => void;
  remoteGames?: Record<string, unknown>;
  onPushOnlineGame?: (gameId: string, payload: unknown) => void;
  syncedGardenState?: FlowerGardenState | null;
  onSyncGardenState?: (next: FlowerGardenState) => void;
}

type GameMode = 'sendirian' | 'offline' | 'berdua';
type GameType = 'catur' | 'ulartangga' | 'xo' | 'monopoli' | 'ludo' | 'tamanbunga';

// --- MONOPOLI BERDUA CONFIG (16-PETAK 5x5 OUTER RING) ---
interface MonoTile {
  idx: number;
  name: string;
  emoji: string;
  kind: 'start' | 'prop' | 'chance' | 'tax' | 'rest' | 'jail';
  price?: number;
  rent?: number;
  accent?: string;
  group?: string;
}

interface MonoLoveCard {
  id: string;
  title: string;
  prompt: string;
  cashDelta?: number;
  toPartner?: number;
  toPot?: number;
  grantPass?: boolean;
  teleportTo?: number;
}

const MONO_LOVE_CARDS: MonoLoveCard[] = [
  {
    id: 'kopi',
    title: '☕ Traktir Kopi Virtual',
    prompt: 'Sebutkan 1 hal kecil dari pasangan yang paling bikin kangen hari ini!',
    cashDelta: 180,
  },
  {
    id: 'pass',
    title: '🎟️ Tiket Pelukan Bebas Rindu',
    prompt: 'Simpan kartu ajaib ini untuk langsung bebas jika masuk Sudut Kangen.',
    grantPass: true,
    cashDelta: 60,
  },
  {
    id: 'pantai',
    title: '🏖️ Liburan Mendadak',
    prompt: 'Terbang berdua menikmati angin laut di Pantai Berdua!',
    teleportTo: 14,
  },
  {
    id: 'kado',
    title: '💐 Kado Manis Dadakan',
    prompt: 'Kirim pelukan hangat & bagi rezeki +90 koin untuk pasanganmu.',
    toPartner: 90,
  },
  {
    id: 'celengan',
    title: '🏺 Tabungan Kencan',
    prompt: 'Sisihkan 90 koin ke Celengan Kencan di tengah papan.',
    toPot: 90,
  },
  {
    id: 'bioskop',
    title: '🎬 Malam Nonton Bareng',
    prompt: 'Dapat royalti kencan +160 koin — ajak pasanganmu tonton 1 film akhir pekan ini!',
    cashDelta: 160,
  },
  {
    id: 'gaji_awal',
    title: '🏡 Bonus Gaji Rindu',
    prompt: 'Melompat pulang ke petak Mulai dan klaim bonus +200 koin!',
    teleportTo: 0,
  },
];

const MONO_TILES: MonoTile[] = [
  { idx: 0, name: 'Mulai (+200)', emoji: '🏡', kind: 'start' },
  { idx: 1, name: 'Kopi Senja', emoji: '☕', kind: 'prop', price: 100, rent: 35, accent: '#A8D5BA', group: 'mint' },
  { idx: 2, name: 'Kartu Cinta', emoji: '💌', kind: 'chance' },
  { idx: 3, name: 'Taman Bunga', emoji: '🌸', kind: 'prop', price: 120, rent: 45, accent: '#A8D5BA', group: 'mint' },
  { idx: 4, name: 'Istirahat Kafe', emoji: '🧁', kind: 'rest' },
  { idx: 5, name: 'Toko Buku', emoji: '📚', kind: 'prop', price: 140, rent: 55, accent: '#7EC8F0', group: 'sky' },
  { idx: 6, name: 'Pajak Sayang', emoji: '💝', kind: 'tax' },
  { idx: 7, name: 'Dapur Kita', emoji: '🥐', kind: 'prop', price: 160, rent: 65, accent: '#7EC8F0', group: 'sky' },
  { idx: 8, name: 'Sudut Kangen', emoji: '🔒', kind: 'jail' },
  { idx: 9, name: 'Bioskop Mini', emoji: '🎬', kind: 'prop', price: 180, rent: 75, accent: '#FFB3C6', group: 'pink' },
  { idx: 10, name: 'Kartu Cinta', emoji: '💌', kind: 'chance' },
  { idx: 11, name: 'Bukit Bintang', emoji: '🌠', kind: 'prop', price: 200, rent: 85, accent: '#FFB3C6', group: 'pink' },
  { idx: 12, name: 'Stasiun Rindu', emoji: '🚂', kind: 'prop', price: 220, rent: 95, accent: '#F7C948', group: 'gold' },
  { idx: 13, name: 'Kafe Hujan', emoji: '☔', kind: 'prop', price: 240, rent: 105, accent: '#F7C948', group: 'gold' },
  { idx: 14, name: 'Pantai Berdua', emoji: '🏖️', kind: 'prop', price: 260, rent: 115, accent: '#FF7AA8', group: 'coral' },
  { idx: 15, name: 'Rumah Pohon', emoji: '🌳', kind: 'prop', price: 300, rent: 135, accent: '#FF7AA8', group: 'coral' },
];

const MONO_WIN_WEALTH = 3200;

function hasMonoGroupSet(owners: Record<number, 1 | 2>, player: 1 | 2, group?: string): boolean {
  if (!group) return false;
  const members = MONO_TILES.filter((t) => t.group === group);
  return members.length > 0 && members.every((t) => owners[t.idx] === player);
}

// Ring positions in 5x5 grid (row, col) for indices 0..15 clockwise
const MONO_GRID_POS: Array<[number, number]> = [
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 4], [2, 4], [3, 4], [4, 4],
  [4, 3], [4, 2], [4, 1], [4, 0],
  [3, 0], [2, 0], [1, 0],
];

// --- LUDO BERDUA CONFIG (11x11 CLASSIC 4-PLAYER CLOCKWISE CROSS, 36 OUTER + 4 HOME + GOAL) ---
const LUDO_OUTER: Array<[number, number]> = [
  [0, 4], [0, 5], [0, 6], [1, 6], [2, 6], [3, 6],
  [4, 7], [4, 8], [4, 9], [4, 10], [5, 10], [6, 10],
  [6, 9], [6, 8], [6, 7], [7, 6], [8, 6], [9, 6],
  [10, 6], [10, 5], [10, 4], [9, 4], [8, 4], [7, 4],
  [6, 3], [6, 2], [6, 1], [6, 0], [5, 0], [4, 0],
  [4, 1], [4, 2], [4, 3], [3, 4], [2, 4], [1, 4],
];
const LUDO_TRACK_LEN = 36;
const LUDO_SAFE_INDICES = [3, 8, 12, 17, 21, 26, 30, 35]; // 4 Start squares + 4 Star squares
const LUDO_HOME_P1: Array<[number, number]> = [[5, 1], [5, 2], [5, 3], [5, 4]]; // Green left arm
const LUDO_HOME_P2: Array<[number, number]> = [[5, 9], [5, 8], [5, 7], [5, 6]]; // Pink right arm
const LUDO_HOME_GOLD: Array<[number, number]> = [[1, 5], [2, 5], [3, 5], [4, 5]]; // Decorative Top Gold arm
const LUDO_HOME_SKY: Array<[number, number]> = [[9, 5], [8, 5], [7, 5], [6, 5]]; // Decorative Bottom Sky arm

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function ludoGlobalIdx(player: 1 | 2, step: number): number {
  const offset = player === 1 ? 30 : 12;
  return (offset + step) % LUDO_TRACK_LEN;
}

function ludoPawnCoords(player: 1 | 2, step: number): [number, number] | null {
  if (step < 0 || step >= 40) return null;
  if (step < LUDO_TRACK_LEN - 1) {
    return LUDO_OUTER[ludoGlobalIdx(player, step)];
  }
  const homeIdx = step - (LUDO_TRACK_LEN - 1); // 0..3 -> Home lane, 4 -> Goal
  if (homeIdx < 4) return player === 1 ? LUDO_HOME_P1[homeIdx] : LUDO_HOME_P2[homeIdx];
  return [5, 5];
}

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkXoWinner(b: Array<'X' | 'O' | null>): 'X' | 'O' | 'SERI' | null {
  for (const [a, c, d] of WIN_LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every(Boolean) ? 'SERI' : null;
}

const INITIAL_CHESS = [
  'r', 'n', 'b', 'q', 'k', 'b', 'n', 'r',
  'p', 'p', 'p', 'p', 'p', 'p', 'p', 'p',
  '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '',
  'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P',
  'R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R',
];

const PIECE_UNICODE: Record<string, string> = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

const PIECE_VAL: Record<string, number> = {
  p: 1, n: 3, b: 3, r: 5, q: 9, k: 100,
  P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100,
};

function isWhitePiece(p: string) {
  return p !== '' && p === p.toUpperCase();
}

function getChessMoves(board: string[], idx: number): number[] {
  const piece = board[idx];
  if (!piece) return [];
  const white = isWhitePiece(piece);
  const r = Math.floor(idx / 8);
  const c = idx % 8;
  const moves: number[] = [];

  const inB = (rr: number, cc: number) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8;
  const isEnemy = (t: string) => t !== '' && isWhitePiece(t) !== white;

  const slide = (dirs: Array<[number, number]>) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inB(nr, nc)) {
        const ti = nr * 8 + nc;
        if (!board[ti]) {
          moves.push(ti);
        } else {
          if (isEnemy(board[ti])) moves.push(ti);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  switch (piece.toLowerCase()) {
    case 'p': {
      const dir = white ? -1 : 1;
      const startRow = white ? 6 : 1;
      if (inB(r + dir, c) && !board[(r + dir) * 8 + c]) {
        moves.push((r + dir) * 8 + c);
        if (r === startRow && !board[(r + dir * 2) * 8 + c]) {
          moves.push((r + dir * 2) * 8 + c);
        }
      }
      for (const dc of [-1, 1]) {
        if (inB(r + dir, c + dc) && isEnemy(board[(r + dir) * 8 + c + dc])) {
          moves.push((r + dir) * 8 + c + dc);
        }
      }
      break;
    }
    case 'r':
      slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      break;
    case 'b':
      slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
      break;
    case 'q':
      slide([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
      break;
    case 'n': {
      const jumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (const [dr, dc] of jumps) {
        if (inB(r + dr, c + dc)) {
          const ti = (r + dr) * 8 + (c + dc);
          if (!board[ti] || isEnemy(board[ti])) moves.push(ti);
        }
      }
      break;
    }
    case 'k':
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if ((dr || dc) && inB(r + dr, c + dc)) {
            const ti = (r + dr) * 8 + (c + dc);
            if (!board[ti] || isEnemy(board[ti])) moves.push(ti);
          }
        }
      }
      break;
  }
  return moves;
}

function applyChessMove(board: string[], from: number, to: number): string[] {
  const next = [...board];
  const moving = next[from];
  next[to] = moving;
  next[from] = '';
  if (moving === 'P' && Math.floor(to / 8) === 0) next[to] = 'Q';
  if (moving === 'p' && Math.floor(to / 8) === 7) next[to] = 'q';
  return next;
}

function isKingInCheckWeb(board: string[], whiteKing: boolean): boolean {
  const kingChar = whiteKing ? 'K' : 'k';
  const kIdx = board.indexOf(kingChar);
  if (kIdx === -1) return true;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && isWhitePiece(p) !== whiteKing) {
      if (getChessMoves(board, i).includes(kIdx)) return true;
    }
  }
  return false;
}

function getLegalChessMoves(board: string[], idx: number): number[] {
  const p = board[idx];
  if (!p) return [];
  const white = isWhitePiece(p);
  return getChessMoves(board, idx).filter((to) => {
    const next = applyChessMove(board, idx, to);
    return !isKingInCheckWeb(next, white);
  });
}

function getAllLegalChessMoves(board: string[], whiteTurn: boolean): Array<{ from: number; to: number }> {
  const res: Array<{ from: number; to: number }> = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && isWhitePiece(p) === whiteTurn) {
      for (const to of getLegalChessMoves(board, i)) {
        res.push({ from: i, to });
      }
    }
  }
  return res;
}

const SNAKE_COLS = 6;
const SNAKE_ROWS = 10;
const SNAKE_MAX = SNAKE_COLS * SNAKE_ROWS;

const LADDERS: Record<number, number> = {
  2: 15,
  5: 18,
  21: 35,
  31: 44,
  36: 47,
  46: 57,
};

const SNAKES: Record<number, number> = {
  16: 3,
  25: 14,
  30: 17,
  45: 33,
  56: 43,
  59: 48,
};

const SNAKE_LADDERS: Record<number, number> = {
  ...LADDERS,
  ...SNAKES,
};

function rollFairDice(): number {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / 6) * 6;
    let v = 0;
    do {
      window.crypto.getRandomValues(arr);
      v = arr[0];
    } while (v >= limit);
    return (v % 6) + 1;
  }
  return Math.floor(Math.random() * 6) + 1;
}

function rollLudoDice(pawns: number[], forceSix = false): number {
  if (forceSix) return 6;
  const allHome = pawns.every((p) => p === -1);
  const anyHome = pawns.some((p) => p === -1);
  // Peluang angka 6 tinggi + anti macet di semua mode Ludo
  const weights = allHome
    ? [9, 9, 9, 9, 9, 55]
    : anyHome
    ? [11, 11, 11, 11, 11, 45]
    : [14, 14, 14, 14, 14, 30];
  const total = weights.reduce((a, b) => a + b, 0);
  let pick = Math.random() * total;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    pick = (arr[0] / 0x100000000) * total;
  }
  for (let i = 0; i < weights.length; i++) {
    pick -= weights[i];
    if (pick < 0) return i + 1;
  }
  return 6;
}

function cellCenterPercent(cellNum: number): { x: number; y: number } {
  const rowFromBottom = Math.floor((cellNum - 1) / SNAKE_COLS);
  const posInRow = (cellNum - 1) % SNAKE_COLS;
  const col = rowFromBottom % 2 === 0 ? posInRow : SNAKE_COLS - 1 - posInRow;
  const rowFromTop = SNAKE_ROWS - 1 - rowFromBottom;
  // Matches SVG viewBox="0 0 60 100" for the 6x10 board aspect ratio
  return {
    x: ((col + 0.5) / SNAKE_COLS) * 60,
    y: ((rowFromTop + 0.5) / SNAKE_ROWS) * 100,
  };
}

function buildWalkSteps(startPos: number, roll: number): number[] {
  const steps: number[] = [];
  let cur = startPos;
  let dir = 1;
  for (let i = 0; i < roll; i++) {
    if (cur === SNAKE_MAX) dir = -1;
    cur += dir;
    steps.push(cur);
  }
  return steps;
}

function buildSnakePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const amp = 2.6;
  const c1x = x1 + dx * 0.32 + nx * amp;
  const c1y = y1 + dy * 0.32 + ny * amp;
  const c2x = x1 + dx * 0.68 - nx * amp;
  const c2y = y1 + dy * 0.68 - ny * amp;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function buildLadderGeometry(x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 1.15;
  const ny = (dx / len) * 1.15;
  const rungCount = Math.max(4, Math.floor(len / 4.2));
  const rungs: Array<{ ax: number; ay: number; bx: number; by: number }> = [];
  for (let i = 1; i < rungCount; i++) {
    const t = i / rungCount;
    const cx = x1 + dx * t;
    const cy = y1 + dy * t;
    rungs.push({
      ax: cx - nx,
      ay: cy - ny,
      bx: cx + nx,
      by: cy + ny,
    });
  }
  return {
    railA: { x1: x1 - nx, y1: y1 - ny, x2: x2 - nx, y2: y2 - ny },
    railB: { x1: x1 + nx, y1: y1 + ny, x2: x2 + nx, y2: y2 + ny },
    rungs,
  };
}

export const GamesSection: React.FC<GamesSectionProps> = ({
  space,
  activePartner,
  onRewardPlant,
  remoteGames,
  onPushOnlineGame,
  syncedGardenState,
  onSyncGardenState,
}) => {
  const [gameMode, setGameMode] = useState<GameMode>('sendirian');
  const [activeGame, setActiveGame] = useState<GameType>('catur');

  // XO state
  const [xoBoard, setXoBoard] = useState<Array<'X' | 'O' | null>>(Array(9).fill(null));
  const [xoTurn, setXoTurn] = useState<'X' | 'O'>('X');
  const xoWinner = checkXoWinner(xoBoard);

  // Chess state
  const [chessBoard, setChessBoard] = useState<string[]>(INITIAL_CHESS);
  const [chessTurn, setChessTurn] = useState<'W' | 'B'>('W');
  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const [chessWinner, setChessWinner] = useState<string | null>(null);
  const [chessP1IsWhite, setChessP1IsWhite] = useState<boolean>(true);
  const [chessRound, setChessRound] = useState<number>(1);
  const [chessStatusText, setChessStatusText] = useState<string | null>(null);

  // Snakes & Ladders state
  const [p1Pos, setP1Pos] = useState(1);
  const [p2Pos, setP2Pos] = useState(1);
  const [snakeTurn, setSnakeTurn] = useState<1 | 2>(1);
  const [lastDice, setLastDice] = useState<number | null>(null);
  const [snakeNotice, setSnakeNotice] = useState(`Lempar dadu untuk mulai melangkah ke petak ${SNAKE_MAX}!`);
  const [snakeWinner, setSnakeWinner] = useState<string | null>(null);
  const [isAnimatingSnake, setIsAnimatingSnake] = useState(false);

  // Monopoli state
  const [monoPos, setMonoPos] = useState<[number, number]>([0, 0]);
  const [monoCash, setMonoCash] = useState<[number, number]>([1400, 1400]);
  const [monoOwners, setMonoOwners] = useState<Record<number, 1 | 2>>({});
  const [monoLevel, setMonoLevel] = useState<Record<number, number>>({});
  const [monoTurn, setMonoTurn] = useState<1 | 2>(1);
  const [monoDicePair, setMonoDicePair] = useState<[number, number] | null>(null);
  const [monoDoublesStreak, setMonoDoublesStreak] = useState<number>(0);
  const [monoPot, setMonoPot] = useState<number>(150);
  const [monoFreePass, setMonoFreePass] = useState<[number, number]>([0, 0]);
  const [monoSkip, setMonoSkip] = useState<[boolean, boolean]>([false, false]);
  const [monoPendingBuy, setMonoPendingBuy] = useState<number | null>(null);
  const [monoActiveCard, setMonoActiveCard] = useState<(MonoLoveCard & { actor: string }) | null>(null);
  const [monoNotice, setMonoNotice] = useState('Lempar 2 dadu adil! Dadu kembar = bonus lempar & bangun komplek cinta.');
  const [monoWinner, setMonoWinner] = useState<string | null>(null);
  const [isAnimatingMono, setIsAnimatingMono] = useState(false);

  // Ludo state (4 pawns each: -1 = Base, 0..34 = Outer, 35..38 = Home Lane, 39 = Goal)
  const [ludoP1, setLudoP1] = useState<number[]>([-1, -1, -1, -1]);
  const [ludoP2, setLudoP2] = useState<number[]>([-1, -1, -1, -1]);
  const [ludoTurn, setLudoTurn] = useState<1 | 2>(1);
  const [ludoDice, setLudoDice] = useState<number | null>(null);
  const [ludoAwaitingPick, setLudoAwaitingPick] = useState(false);
  const [isRollingLudo, setIsRollingLudo] = useState(false);
  const [ludoNotice, setLudoNotice] = useState('Lempar dadu! Angka 6 membuka bidak dari rumah.');
  const [ludoWinner, setLudoWinner] = useState<string | null>(null);

  // Bonus air notification for Tumbuh Bunga & Taman
  const [gardenWaterNotice, setGardenWaterNotice] = useState<string | null>(null);
  const rewardGarden = (waterAmt: number, gameLabel: string) => {
    const updated = awardGardenWater(waterAmt);
    if (updated) onSyncGardenState?.(updated);
    setGardenWaterNotice(`💧 Menang ${gameLabel}! +${waterAmt} Air tambahan untuk Tumbuh Bunga & Taman.`);
  };

  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => getGameMusicEnabled());

  const animRunIdRef = useRef(0);
  const gameModeRef = useRef<GameMode>(gameMode);
  gameModeRef.current = gameMode;
  const onPushOnlineGameRef = useRef(onPushOnlineGame);
  onPushOnlineGameRef.current = onPushOnlineGame;
  const lastGameSyncTsRef = useRef<Record<string, number>>({});
  const p1PosRef = useRef(p1Pos);
  p1PosRef.current = p1Pos;
  const p2PosRef = useRef(p2Pos);
  p2PosRef.current = p2Pos;
  const ludoP1Ref = useRef(ludoP1);
  ludoP1Ref.current = ludoP1;
  const ludoP2Ref = useRef(ludoP2);
  ludoP2Ref.current = ludoP2;
  const ludoMissSixRef = useRef<{ 1: number; 2: number }>({ 1: 0, 2: 0 });

  const pushOnlineState = (gameId: string, payload: Record<string, unknown>) => {
    if (gameModeRef.current !== 'berdua' || !onPushOnlineGameRef.current) return;
    const ts = Date.now();
    lastGameSyncTsRef.current[gameId] = ts;
    onPushOnlineGameRef.current(gameId, { ...payload, updatedAt: ts });
  };

  useEffect(() => {
    if (!remoteGames) return;
    const isFresh = (id: string, data: unknown): data is Record<string, unknown> => {
      if (!data || typeof data !== 'object') return false;
      const obj = data as Record<string, unknown>;
      const ts = typeof obj.updatedAt === 'number' ? obj.updatedAt : 0;
      if (ts > 0 && ts <= (lastGameSyncTsRef.current[id] || 0)) return false;
      if (ts > 0) lastGameSyncTsRef.current[id] = ts;
      return true;
    };

    if (isFresh('xo', remoteGames.xo)) {
      const d = remoteGames.xo;
      if (Array.isArray(d.board) && d.board.length === 9) {
        setXoBoard(d.board as Array<'X' | 'O' | null>);
      }
      if (d.turn === 'X' || d.turn === 'O') setXoTurn(d.turn);
    }

    if (isFresh('catur', remoteGames.catur)) {
      const d = remoteGames.catur;
      if (Array.isArray(d.board) && d.board.length === 64) {
        setChessBoard(d.board as string[]);
      }
      if (d.turn === 'W' || d.turn === 'B') setChessTurn(d.turn);
      setSelectedSq(null);
      setChessWinner(typeof d.winner === 'string' ? d.winner : null);
      if (typeof d.p1IsWhite === 'boolean') setChessP1IsWhite(d.p1IsWhite);
      if (typeof d.round === 'number') setChessRound(d.round);
      setChessStatusText(typeof d.statusText === 'string' ? d.statusText : null);
    }

    if (isFresh('ulartangga', remoteGames.ulartangga)) {
      const d = remoteGames.ulartangga;
      animRunIdRef.current += 1;
      setIsAnimatingSnake(false);
      if (typeof d.p1Pos === 'number') setP1Pos(d.p1Pos);
      if (typeof d.p2Pos === 'number') setP2Pos(d.p2Pos);
      if (d.turn === 1 || d.turn === 2) setSnakeTurn(d.turn);
      setLastDice(typeof d.lastDice === 'number' ? d.lastDice : null);
      if (typeof d.notice === 'string') setSnakeNotice(d.notice);
      setSnakeWinner(typeof d.winner === 'string' ? d.winner : null);
    }

    if (isFresh('monopoli', remoteGames.monopoli)) {
      const d = remoteGames.monopoli;
      animRunIdRef.current += 1;
      setIsAnimatingMono(false);
      if (Array.isArray(d.pos) && d.pos.length === 2) setMonoPos([Number(d.pos[0]) || 0, Number(d.pos[1]) || 0]);
      if (Array.isArray(d.cash) && d.cash.length === 2) setMonoCash([Number(d.cash[0]) || 0, Number(d.cash[1]) || 0]);
      if (d.owners && typeof d.owners === 'object') setMonoOwners(d.owners as Record<number, 1 | 2>);
      if (d.level && typeof d.level === 'object') setMonoLevel(d.level as Record<number, number>);
      if (d.turn === 1 || d.turn === 2) setMonoTurn(d.turn);
      setMonoDicePair(
        Array.isArray(d.dicePair) && d.dicePair.length === 2
          ? [Number(d.dicePair[0]) || 1, Number(d.dicePair[1]) || 1]
          : null
      );
      if (typeof d.doublesStreak === 'number') setMonoDoublesStreak(d.doublesStreak);
      if (typeof d.pot === 'number') setMonoPot(d.pot);
      if (Array.isArray(d.freePass) && d.freePass.length === 2) {
        setMonoFreePass([Number(d.freePass[0]) || 0, Number(d.freePass[1]) || 0]);
      }
      if (Array.isArray(d.skip) && d.skip.length === 2) {
        setMonoSkip([Boolean(d.skip[0]), Boolean(d.skip[1])]);
      }
      setMonoPendingBuy(typeof d.pendingBuy === 'number' ? d.pendingBuy : null);
      setMonoActiveCard(
        d.activeCard && typeof d.activeCard === 'object'
          ? (d.activeCard as MonoLoveCard & { actor: string })
          : null
      );
      if (typeof d.notice === 'string') setMonoNotice(d.notice);
      setMonoWinner(typeof d.winner === 'string' ? d.winner : null);
    }

    if (isFresh('ludo', remoteGames.ludo)) {
      const d = remoteGames.ludo;
      animRunIdRef.current += 1;
      setIsRollingLudo(false);
      if (Array.isArray(d.p1) && d.p1.length === 4) setLudoP1(d.p1.map(Number));
      if (Array.isArray(d.p2) && d.p2.length === 4) setLudoP2(d.p2.map(Number));
      if (d.turn === 1 || d.turn === 2) setLudoTurn(d.turn);
      setLudoDice(typeof d.dice === 'number' ? d.dice : null);
      if (typeof d.awaitingPick === 'boolean') setLudoAwaitingPick(d.awaitingPick);
      if (typeof d.notice === 'string') setLudoNotice(d.notice);
      setLudoWinner(typeof d.winner === 'string' ? d.winner : null);
    }
  }, [remoteGames]);

  useEffect(() => {
    if (musicEnabled && !document.hidden) {
      startGameMusic(activeGame);
    } else {
      stopGameMusic();
    }
  }, [activeGame, musicEnabled]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        stopGameMusic();
      } else if (musicEnabled) {
        startGameMusic(activeGame);
      }
    };
    const handleHide = () => stopGameMusic();
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleHide);
    };
  }, [activeGame, musicEnabled]);

  useEffect(() => {
    return () => {
      animRunIdRef.current += 1;
      stopGameMusic();
    };
  }, []);

  const mySlot: 1 | 2 = gameMode === 'berdua' ? (activePartner === 'dira' ? 1 : 2) : 1;
  const p1Label =
    gameMode === 'berdua'
      ? space.diraName
      : activePartner === 'dira'
      ? space.diraName
      : space.rakaName;
  const p2Label =
    gameMode === 'sendirian'
      ? 'Bot Medium 🤖'
      : gameMode === 'berdua'
      ? space.rakaName
      : activePartner === 'dira'
      ? space.rakaName
      : space.diraName;

  const animateSnakeTurn = (player: 1 | 2, startPos: number, roll: number, who: string) => {
    const runId = ++animRunIdRef.current;
    setIsAnimatingSnake(true);
    playDiceRoll();

    const steps = buildWalkSteps(startPos, roll);
    const setPos = player === 1 ? setP1Pos : setP2Pos;

    setSnakeNotice(`${who} mengocok dadu...`);

    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    (async () => {
      for (let t = 0; t < 3; t++) {
        if (animRunIdRef.current !== runId) return;
        setLastDice(rollFairDice());
        await sleep(75);
      }
      if (animRunIdRef.current !== runId) return;
      setLastDice(roll);
      setSnakeNotice(`${who} melempar dadu: dapat ${roll}! Melangkah...`);
      await sleep(160);
      if (animRunIdRef.current !== runId) return;

      let landedPos = startPos;
      for (let i = 0; i < steps.length; i++) {
        if (animRunIdRef.current !== runId) return;
        landedPos = steps[i];
        setPos(landedPos);
        playStepHop(i);
        setSnakeNotice(`${who} melangkah (${i + 1}/${steps.length}) → Petak ${landedPos}`);
        await sleep(240);
      }

      if (animRunIdRef.current !== runId) return;

      let finalPos = landedPos;
      let finalNotice = '';
      const jump = SNAKE_LADDERS[landedPos];
      if (jump) {
        await sleep(180);
        if (animRunIdRef.current !== runId) return;
        if (jump > landedPos) {
          playLadderClimb();
          finalNotice = `🪜 ${who} dapat ${roll} → naik tangga dari ${landedPos} ke ${jump}!`;
        } else {
          playSnakeSlide();
          finalNotice = `🐍 ${who} dapat ${roll} → kena ular dari ${landedPos} turun ke ${jump}!`;
        }
        setSnakeNotice(finalNotice);
        finalPos = jump;
        setPos(finalPos);
        await sleep(260);
      } else {
        finalNotice = `${who} lempar dadu ${roll} → berhenti di petak ${finalPos}.`;
        setSnakeNotice(finalNotice);
      }

      if (animRunIdRef.current !== runId) return;

      setIsAnimatingSnake(false);
      const nextP1Pos = player === 1 ? finalPos : p1PosRef.current;
      const nextP2Pos = player === 2 ? finalPos : p2PosRef.current;
      if (finalPos === SNAKE_MAX) {
        playGameWin();
        setSnakeWinner(who);
        if (player === mySlot || gameMode !== 'sendirian') {
          onRewardPlant(5);
          rewardGarden(3, 'Ular Tangga');
        }
        pushOnlineState('ulartangga', {
          p1Pos: nextP1Pos,
          p2Pos: nextP2Pos,
          turn: player,
          lastDice: roll,
          notice: finalNotice,
          winner: who,
        });
      } else {
        const nextTurn: 1 | 2 = player === 1 ? 2 : 1;
        setSnakeTurn(nextTurn);
        pushOnlineState('ulartangga', {
          p1Pos: nextP1Pos,
          p2Pos: nextP2Pos,
          turn: nextTurn,
          lastDice: roll,
          notice: finalNotice,
          winner: null,
        });
      }
    })();
  };

  // Medium Bot for XO
  useEffect(() => {
    if (gameMode === 'sendirian' && activeGame === 'xo' && xoTurn === 'O' && !xoWinner) {
      const t = window.setTimeout(() => {
        const empty = xoBoard.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
        if (!empty.length) return;
        let pick = empty.find((i) => {
          const copy = [...xoBoard];
          copy[i] = 'O';
          return checkXoWinner(copy) === 'O';
        });
        if (pick === undefined) {
          pick = empty.find((i) => {
            const copy = [...xoBoard];
            copy[i] = 'X';
            return checkXoWinner(copy) === 'X';
          });
        }
        if (pick === undefined) pick = xoBoard[4] === null ? 4 : empty[Math.floor(Math.random() * empty.length)];
        const next = [...xoBoard];
        next[pick] = 'O';
        setXoBoard(next);
        setXoTurn('X');
        const winner = checkXoWinner(next);
        if (winner) {
          if (winner !== 'SERI') {
            playGameWin();
            rewardGarden(2, 'Tic-Tac-Toe');
          } else {
            playGameTap();
          }
          onRewardPlant(3);
        } else {
          playGameTap();
        }
      }, 450);
      return () => window.clearTimeout(t);
    }
  }, [gameMode, activeGame, xoTurn, xoWinner, xoBoard, onRewardPlant]);

  const whitePlayerLabel = chessP1IsWhite ? p1Label : p2Label;
  const blackPlayerLabel = chessP1IsWhite ? p2Label : p1Label;
  const botChessColor: 'W' | 'B' = chessP1IsWhite ? 'B' : 'W';
  const myChessColor: 'W' | 'B' =
    gameMode === 'berdua'
      ? mySlot === 1
        ? chessP1IsWhite
          ? 'W'
          : 'B'
        : chessP1IsWhite
        ? 'B'
        : 'W'
      : chessP1IsWhite
      ? 'W'
      : 'B';

  // --- MONOPOLI TURN ENGINE ---
  const executeMonopolyTurn = (player: 1 | 2, bailoutChoice?: 'pay' | 'rest') => {
    if (monoWinner || isAnimatingMono || monoPendingBuy !== null) return;
    if (gameMode === 'berdua' && player !== mySlot) return;
    const pIdx = player - 1;
    const who = player === 1 ? p1Label : p2Label;
    const opp: 1 | 2 = player === 1 ? 2 : 1;
    const oppName = opp === 1 ? p1Label : p2Label;

    if (monoSkip[pIdx]) {
      if (monoFreePass[pIdx] > 0) {
        const nextPasses: [number, number] = [monoFreePass[0], monoFreePass[1]];
        nextPasses[pIdx] -= 1;
        const nextSkip: [boolean, boolean] = [monoSkip[0], monoSkip[1]];
        nextSkip[pIdx] = false;
        const nMsg = `🎟️ ${who} memakai Tiket Pelukan Bebas Rindu! Langsung lempar dadu sekarang!`;
        setMonoFreePass(nextPasses);
        setMonoSkip(nextSkip);
        setMonoNotice(nMsg);
        playLadderClimb();
        pushOnlineState('monopoli', {
          pos: monoPos,
          cash: monoCash,
          owners: monoOwners,
          level: monoLevel,
          turn: player,
          dicePair: monoDicePair,
          doublesStreak: monoDoublesStreak,
          pot: monoPot,
          freePass: nextPasses,
          skip: nextSkip,
          pendingBuy: null,
          activeCard: null,
          notice: nMsg,
          winner: null,
        });
        return;
      }
      if (bailoutChoice === 'pay' && monoCash[pIdx] >= 100) {
        const nextCash: [number, number] = [monoCash[0], monoCash[1]];
        nextCash[pIdx] -= 100;
        const nextPot = monoPot + 100;
        const nextSkip: [boolean, boolean] = [monoSkip[0], monoSkip[1]];
        nextSkip[pIdx] = false;
        const nMsg = `🤗 ${who} membayar Tebus Pelukan 100 koin ke Celengan Kencan & siap jalan!`;
        setMonoCash(nextCash);
        setMonoPot(nextPot);
        setMonoSkip(nextSkip);
        setMonoNotice(nMsg);
        playGameTap();
        pushOnlineState('monopoli', {
          pos: monoPos,
          cash: nextCash,
          owners: monoOwners,
          level: monoLevel,
          turn: player,
          dicePair: monoDicePair,
          doublesStreak: monoDoublesStreak,
          pot: nextPot,
          freePass: monoFreePass,
          skip: nextSkip,
          pendingBuy: null,
          activeCard: null,
          notice: nMsg,
          winner: null,
        });
        return;
      }
      const nextSkip: [boolean, boolean] = [monoSkip[0], monoSkip[1]];
      nextSkip[pIdx] = false;
      const nMsg = `${who} istirahat 1 giliran di Sudut Kangen. Giliran ${oppName}.`;
      setMonoSkip(nextSkip);
      setMonoDoublesStreak(0);
      setMonoNotice(nMsg);
      playGameTap();
      setMonoTurn(opp);
      pushOnlineState('monopoli', {
        pos: monoPos,
        cash: monoCash,
        owners: monoOwners,
        level: monoLevel,
        turn: opp,
        dicePair: monoDicePair,
        doublesStreak: 0,
        pot: monoPot,
        freePass: monoFreePass,
        skip: nextSkip,
        pendingBuy: null,
        activeCard: null,
        notice: nMsg,
        winner: null,
      });
      return;
    }

    const d1 = rollFairDice();
    const d2 = rollFairDice();
    const roll = d1 + d2;
    const isDouble = d1 === d2;
    const nextStreak = isDouble ? monoDoublesStreak + 1 : 0;

    const runId = ++animRunIdRef.current;
    setIsAnimatingMono(true);
    setMonoActiveCard(null);
    playDiceRoll();
    setMonoNotice(`${who} mengocok 2 dadu adil...`);

    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    (async () => {
      for (let i = 0; i < 3; i++) {
        if (animRunIdRef.current !== runId) return;
        setMonoDicePair([rollFairDice(), rollFairDice()]);
        await sleep(75);
      }
      if (animRunIdRef.current !== runId) return;
      setMonoDicePair([d1, d2]);

      // 3x doubles rule -> go straight to Sudut Kangen!
      if (nextStreak >= 3) {
        const nextSkip: [boolean, boolean] = [monoSkip[0], monoSkip[1]];
        nextSkip[pIdx] = true;
        const jailPos: [number, number] = player === 1 ? [8, monoPos[1]] : [monoPos[0], 8];
        const jMsg = `🎲 ${d1}+${d2} Kembar 3× berturut! ${who} terlalu kangen & mampir ke Sudut Kangen 🔒.`;
        setMonoSkip(nextSkip);
        setMonoDoublesStreak(0);
        setMonoPos(jailPos);
        playSnakeSlide();
        setMonoNotice(jMsg);
        setIsAnimatingMono(false);
        setMonoTurn(opp);
        pushOnlineState('monopoli', {
          pos: jailPos,
          cash: monoCash,
          owners: monoOwners,
          level: monoLevel,
          turn: opp,
          dicePair: [d1, d2],
          doublesStreak: 0,
          pot: monoPot,
          freePass: monoFreePass,
          skip: nextSkip,
          pendingBuy: null,
          activeCard: null,
          notice: jMsg,
          winner: null,
        });
        return;
      }

      let cur = monoPos[pIdx];
      let passedStart = false;
      for (let s = 0; s < roll; s++) {
        if (animRunIdRef.current !== runId) return;
        cur = (cur + 1) % 16;
        if (cur === 0 && s < roll - 1) passedStart = true;
        setMonoPos((prev) => (player === 1 ? [cur, prev[1]] : [prev[0], cur]));
        playStepHop(s);
        await sleep(165);
      }

      if (animRunIdRef.current !== runId) return;
      let cash1 = monoCash[0];
      let cash2 = monoCash[1];
      let potNow = monoPot;
      const passes: [number, number] = [monoFreePass[0], monoFreePass[1]];
      const skips: [boolean, boolean] = [monoSkip[0], monoSkip[1]];
      const nextOwners = { ...monoOwners };
      const nextLevel = { ...monoLevel };

      const addCash = (whoIdx: number, delta: number) => {
        if (whoIdx === 0) cash1 += delta;
        else cash2 += delta;
      };

      if (passedStart) {
        addCash(pIdx, 200);
        playLadderClimb();
      }

      let landIdx = cur;
      let tile = MONO_TILES[landIdx];
      let pendingTile: number | null = null;
      let grantExtraTurn = isDouble;
      let drawnCard: (MonoLoveCard & { actor: string }) | null = null;
      let msg = `${who} dadu ${d1}+${d2}=${roll}${isDouble ? ' (Kembar! ✨)' : ''} → ${tile.emoji} ${tile.name}. `;
      if (passedStart) msg = `🏡 Lewat Mulai (+200)! ` + msg;

      if (tile.kind === 'chance') {
        const card = MONO_LOVE_CARDS[Math.floor(Math.random() * MONO_LOVE_CARDS.length)];
        drawnCard = { ...card, actor: who };
        setMonoActiveCard(drawnCard);
        if (card.cashDelta) addCash(pIdx, card.cashDelta);
        if (card.toPartner) {
          addCash(pIdx, -card.toPartner);
          addCash(opp - 1, card.toPartner);
        }
        if (card.toPot) {
          addCash(pIdx, -card.toPot);
          potNow += card.toPot;
        }
        if (card.grantPass) passes[pIdx] += 1;
        if (typeof card.teleportTo === 'number') {
          if (card.teleportTo < landIdx && card.teleportTo !== 0) {
            addCash(pIdx, 200);
            msg += 'Lewat Mulai (+200)! ';
          }
          landIdx = card.teleportTo;
          tile = MONO_TILES[landIdx];
          setMonoPos((prev) => (player === 1 ? [landIdx, prev[1]] : [prev[0], landIdx]));
        }
        msg += `💌 ${card.title}: ${card.prompt}`;
      }

      if (tile.kind === 'start') {
        addCash(pIdx, 200);
        playLadderClimb();
        msg += 'Bonus Gaji Awal +200 koin!';
      } else if (tile.kind === 'tax') {
        addCash(pIdx, -100);
        potNow += 100;
        msg += 'Bayar Pajak Sayang 100 → masuk ke 🏺 Celengan Kencan!';
      } else if (tile.kind === 'rest') {
        addCash(pIdx, potNow);
        playGameWin();
        msg += `🎉 Jackpot! Klaim seluruh Celengan Kencan (+${potNow} koin)!`;
        potNow = 100;
      } else if (tile.kind === 'jail') {
        if (passes[pIdx] > 0) {
          passes[pIdx] -= 1;
          msg += '🎟️ Pakai Tiket Pelukan Bebas Rindu & lolos tanpa istirahat!';
        } else {
          skips[pIdx] = true;
          grantExtraTurn = false;
          msg += 'Singgah di Sudut Kangen (istirahat 1 giliran / tebus 100 koin).';
        }
      } else if (tile.kind === 'prop') {
        const owner = nextOwners[landIdx];
        const price = tile.price || 120;
        const lvl = nextLevel[landIdx] || 1;
        const isSet = owner ? hasMonoGroupSet(nextOwners, owner, tile.group) : false;
        const rentMult = (lvl === 3 ? 3.5 : lvl === 2 ? 2 : 1) * (isSet ? 2 : 1);
        const rent = Math.round((tile.rent || 40) * rentMult);
        const upgradeCost = Math.floor(price * (lvl === 1 ? 0.7 : 0.9));
        const myCashNow = pIdx === 0 ? cash1 : cash2;

        if (!owner) {
          if (gameMode === 'sendirian' && player === 2) {
            if (myCashNow >= price + 120) {
              addCash(pIdx, -price);
              nextOwners[landIdx] = 2;
              nextLevel[landIdx] = 1;
              msg += `Bot membeli ${tile.name} seharga ${price}!`;
            } else {
              msg += 'Bot memilih menabung.';
            }
          } else if (myCashNow >= price) {
            pendingTile = landIdx;
            msg += `Bisa dibeli (${price} koin)!`;
          } else {
            msg += `Uang belum cukup (${price} koin).`;
          }
        } else if (owner === player) {
          if (lvl < 3 && myCashNow >= upgradeCost) {
            if (gameMode === 'sendirian' && player === 2) {
              addCash(pIdx, -upgradeCost);
              nextLevel[landIdx] = lvl + 1;
              msg += `Bot upgrade ke ${lvl + 1 === 3 ? 'Villa Cinta 🏰' : 'Rumah 🏠'}!`;
            } else {
              pendingTile = landIdx;
              msg += `Properti milikmu! Bisa upgrade ${lvl === 1 ? 'Rumah 🏠' : 'Villa Cinta 🏰'} (${upgradeCost} koin).`;
            }
          } else {
            msg += lvl >= 3 ? 'Villa Cinta megah milikmu sendiri 🏰.' : 'Singgah di propertimu sendiri.';
          }
        } else {
          addCash(pIdx, -rent);
          addCash(opp - 1, rent);
          playChessCapture();
          msg += `Bayar sewa ${rent}${isSet ? ' (2× Set Komplek!)' : ''} ke ${oppName}!`;
        }
      }

      const finalPos: [number, number] =
        player === 1 ? [landIdx, monoPos[1]] : [monoPos[0], landIdx];
      setMonoCash([cash1, cash2]);
      setMonoPot(potNow);
      setMonoFreePass(passes);
      setMonoSkip(skips);
      setMonoOwners(nextOwners);
      setMonoLevel(nextLevel);
      setMonoNotice(msg);
      setIsAnimatingMono(false);

      if (cash1 <= 0 || cash2 <= 0 || cash1 >= MONO_WIN_WEALTH || cash2 >= MONO_WIN_WEALTH) {
        const winner =
          cash1 <= 0 ? p2Label : cash2 <= 0 ? p1Label : cash1 >= MONO_WIN_WEALTH ? p1Label : p2Label;
        playGameWin();
        setMonoWinner(winner);
        setMonoDoublesStreak(0);
        onRewardPlant(5);
        rewardGarden(4, 'Monopoli');
        pushOnlineState('monopoli', {
          pos: finalPos,
          cash: [cash1, cash2],
          owners: nextOwners,
          level: nextLevel,
          turn: player,
          dicePair: [d1, d2],
          doublesStreak: 0,
          pot: potNow,
          freePass: passes,
          skip: skips,
          pendingBuy: null,
          activeCard: drawnCard,
          notice: msg,
          winner,
        });
        return;
      }

      let nextTurnNow: 1 | 2 = player;
      let nextStreakNow = 0;
      if (pendingTile !== null) {
        nextStreakNow = grantExtraTurn ? nextStreak : 0;
        setMonoDoublesStreak(nextStreakNow);
        setMonoPendingBuy(pendingTile);
      } else if (grantExtraTurn) {
        nextStreakNow = nextStreak;
        setMonoDoublesStreak(nextStreakNow);
        setMonoTurn(player);
      } else {
        nextTurnNow = opp;
        setMonoDoublesStreak(0);
        setMonoTurn(opp);
      }
      pushOnlineState('monopoli', {
        pos: finalPos,
        cash: [cash1, cash2],
        owners: nextOwners,
        level: nextLevel,
        turn: nextTurnNow,
        dicePair: [d1, d2],
        doublesStreak: nextStreakNow,
        pot: potNow,
        freePass: passes,
        skip: skips,
        pendingBuy: pendingTile,
        activeCard: drawnCard,
        notice: msg,
        winner: null,
      });
    })();
  };

  useEffect(() => {
    if (
      gameMode === 'sendirian' &&
      activeGame === 'monopoli' &&
      monoTurn === 2 &&
      !monoWinner &&
      !isAnimatingMono &&
      monoPendingBuy === null
    ) {
      const t = window.setTimeout(() => executeMonopolyTurn(2), 550);
      return () => window.clearTimeout(t);
    }
  }, [gameMode, activeGame, monoTurn, monoWinner, isAnimatingMono, monoPendingBuy]);

  // --- LUDO TURN ENGINE ---
  const canMoveLudoPawn = (pos: number, roll: number) => {
    if (pos === 39) return false;
    if (pos === -1) return roll === 6;
    return pos + roll <= 39;
  };

  const applyLudoMove = (
    player: 1 | 2,
    pawnIdx: number,
    roll: number,
    snapshotP1?: number[],
    snapshotP2?: number[]
  ) => {
    if (gameModeRef.current === 'berdua' && player !== mySlot) return;
    const curP1 = snapshotP1 ?? ludoP1Ref.current;
    const curP2 = snapshotP2 ?? ludoP2Ref.current;
    const own = player === 1 ? [...curP1] : [...curP2];
    const oppArr = player === 1 ? [...curP2] : [...curP1];
    const who = player === 1 ? p1Label : p2Label;
    const opp: 1 | 2 = player === 1 ? 2 : 1;
    const oppName = opp === 1 ? p1Label : p2Label;

    const cur = own[pawnIdx];
    const nextPos = cur === -1 ? 0 : cur + roll;
    own[pawnIdx] = nextPos;

    let captured = false;
    if (nextPos >= 0 && nextPos < LUDO_TRACK_LEN - 1) {
      const gIdx = ludoGlobalIdx(player, nextPos);
      if (!LUDO_SAFE_INDICES.includes(gIdx)) {
        for (let oi = 0; oi < 4; oi++) {
          const os = oppArr[oi];
          if (os >= 0 && os < LUDO_TRACK_LEN - 1 && ludoGlobalIdx(opp, os) === gIdx) {
            oppArr[oi] = -1;
            captured = true;
          }
        }
      }
    }

    const nextP1 = player === 1 ? own : oppArr;
    const nextP2 = player === 1 ? oppArr : own;
    setLudoP1(nextP1);
    setLudoP2(nextP2);
    setLudoAwaitingPick(false);

    if (own.every((p) => p === 39)) {
      playGameWin();
      const winMsg = `🏆 ${who} membawa semua 4 bidak pulang!`;
      setLudoWinner(who);
      setLudoNotice(winMsg);
      onRewardPlant(5);
      rewardGarden(4, 'Ludo');
      pushOnlineState('ludo', {
        p1: nextP1,
        p2: nextP2,
        turn: player,
        dice: roll,
        awaitingPick: false,
        notice: winMsg,
        winner: who,
      });
      return;
    }

    let nextTurnNow: 1 | 2 = player;
    let moveMsg = '';
    if (captured) {
      playChessCapture();
      moveMsg = `💥 ${who} memukul bidak ${oppName} & dapat bonus lempar lagi!`;
    } else if (nextPos === 39) {
      playLadderClimb();
      moveMsg = `🏁 Bidak #${pawnIdx + 1} ${who} masuk Rumah Tujuan! Bonus lempar lagi.`;
    } else if (roll === 6) {
      playStepHop(roll);
      moveMsg = `🎲 ${who} dapat 6! Boleh lempar dadu lagi.`;
    } else {
      playStepHop(roll);
      moveMsg = `${who} melangkah ${roll} petak → Giliran ${oppName}.`;
      nextTurnNow = opp;
      setLudoTurn(opp);
    }
    setLudoNotice(moveMsg);
    pushOnlineState('ludo', {
      p1: nextP1,
      p2: nextP2,
      turn: nextTurnNow,
      dice: roll,
      awaitingPick: false,
      notice: moveMsg,
      winner: null,
    });
  };

  const rollLudoTurn = (player: 1 | 2) => {
    if (ludoWinner || ludoAwaitingPick || isRollingLudo) return;
    if (gameMode === 'berdua' && player !== mySlot) return;
    const pawns = player === 1 ? ludoP1Ref.current : ludoP2Ref.current;
    const allHome = pawns.every((p) => p === -1);
    const shouldForceSix = allHome && ludoMissSixRef.current[player] >= 2;
    const roll = rollLudoDice(pawns, shouldForceSix);
    if (!allHome || roll === 6) {
      ludoMissSixRef.current[player] = 0;
    } else {
      ludoMissSixRef.current[player] += 1;
    }
    const runId = ++animRunIdRef.current;
    setIsRollingLudo(true);
    playDiceRoll();
    const who = player === 1 ? p1Label : p2Label;
    const opp: 1 | 2 = player === 1 ? 2 : 1;
    const oppName = opp === 1 ? p1Label : p2Label;
    setLudoNotice(`${who} mengocok dadu...`);

    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    (async () => {
      await sleep(220);
      if (animRunIdRef.current !== runId) return;
      setLudoDice(roll);
      await sleep(120);
      if (animRunIdRef.current !== runId) return;
      setIsRollingLudo(false);

      const valid = pawns.map((pos, idx) => (canMoveLudoPawn(pos, roll) ? idx : -1)).filter((i) => i >= 0);

      if (!valid.length) {
        const noMoveMsg = `${who} dapat dadu ${roll}, belum ada bidak bisa jalan. Giliran ${oppName}.`;
        setLudoNotice(noMoveMsg);
        setLudoTurn(opp);
        pushOnlineState('ludo', {
          p1: ludoP1Ref.current,
          p2: ludoP2Ref.current,
          turn: opp,
          dice: roll,
          awaitingPick: false,
          notice: noMoveMsg,
          winner: null,
        });
        return;
      }

      if (gameModeRef.current === 'sendirian' && player === 2) {
        let pick = valid[0];
        let bestScore = -999;
        for (const idx of valid) {
          const np = pawns[idx] === -1 ? 0 : pawns[idx] + roll;
          let sc = np;
          if (pawns[idx] === -1) sc += 24;
          if (np === 39) sc += 60;
          if (np >= 0 && np < LUDO_TRACK_LEN - 1) {
            const g = ludoGlobalIdx(2, np);
            if (!LUDO_SAFE_INDICES.includes(g) && ludoP1Ref.current.some((op) => op >= 0 && op < LUDO_TRACK_LEN - 1 && ludoGlobalIdx(1, op) === g)) {
              sc += 85;
            }
          }
          if (sc > bestScore) { bestScore = sc; pick = idx; }
        }
        window.setTimeout(() => applyLudoMove(2, pick, roll, ludoP1Ref.current, ludoP2Ref.current), 240);
        return;
      }

      if (valid.length === 1) {
        applyLudoMove(player, valid[0], roll, ludoP1Ref.current, ludoP2Ref.current);
      } else {
        const pickMsg = `${who} dapat dadu ${roll}! Pilih bidak yang ingin dijalankan.`;
        setLudoAwaitingPick(true);
        setLudoNotice(pickMsg);
        pushOnlineState('ludo', {
          p1: ludoP1Ref.current,
          p2: ludoP2Ref.current,
          turn: player,
          dice: roll,
          awaitingPick: true,
          notice: pickMsg,
          winner: null,
        });
      }
    })();
  };

  useEffect(() => {
    if (
      gameMode === 'sendirian' &&
      activeGame === 'ludo' &&
      ludoTurn === 2 &&
      !ludoWinner &&
      !ludoAwaitingPick &&
      !isRollingLudo
    ) {
      const t = window.setTimeout(() => rollLudoTurn(2), 520);
      return () => window.clearTimeout(t);
    }
  }, [gameMode, activeGame, ludoTurn, ludoWinner, ludoAwaitingPick, isRollingLudo]);

  // Medium Bot for Chess
  useEffect(() => {
    if (gameMode === 'sendirian' && activeGame === 'catur' && chessTurn === botChessColor && !chessWinner) {
      const t = window.setTimeout(() => {
        const botWhite = botChessColor === 'W';
        const legal = getAllLegalChessMoves(chessBoard, botWhite);
        if (!legal.length) {
          const inCheck = isKingInCheckWeb(chessBoard, botWhite);
          playGameWin();
          setChessWinner(inCheck ? p1Label : 'SERI');
          setChessStatusText(inCheck ? `Skakmat! ${p1Label} menang.` : 'Remis (Stalemate)!');
          return;
        }
        const candidates = legal.map(({ from, to }) => {
          const target = chessBoard[to];
          const next = applyChessMove(chessBoard, from, to);
          let score = target ? (PIECE_VAL[target] ?? 1) * 10 : 0;
          if (Math.floor(to / 8) >= 3 && Math.floor(to / 8) <= 4 && to % 8 >= 2 && to % 8 <= 5) {
            score += 2;
          }
          if (isKingInCheckWeb(next, !botWhite)) {
            score += getAllLegalChessMoves(next, !botWhite).length === 0 ? 1000 : 4;
          }
          score += Math.random() * 1.5;
          return { from, to, score };
        });
        candidates.sort((a, b) => b.score - a.score);
        const best = candidates[0];
        const captured = chessBoard[best.to];
        const next = applyChessMove(chessBoard, best.from, best.to);
        setChessBoard(next);
        const oppWhite = !botWhite;
        const oppLegal = getAllLegalChessMoves(next, oppWhite);
        const oppInCheck = isKingInCheckWeb(next, oppWhite);
        if (!oppLegal.length) {
          playGameWin();
          if (oppInCheck) {
            setChessWinner('Bot Medium 🤖');
            setChessStatusText('Skakmat! Bot Medium 🤖 menang.');
          } else {
            setChessWinner('SERI');
            setChessStatusText('Remis (Stalemate)!');
          }
        } else {
          if (captured) playChessCapture();
          else playGameTap();
          setChessTurn(oppWhite ? 'W' : 'B');
          setChessStatusText(oppInCheck ? `Skak! Raja ${p1Label} terancam.` : null);
        }
      }, 500);
      return () => window.clearTimeout(t);
    }
  }, [gameMode, activeGame, chessTurn, chessWinner, chessBoard, p1Label, botChessColor]);

  // Medium Bot for Snakes & Ladders (step-by-step animated)
  useEffect(() => {
    if (
      gameMode === 'sendirian' &&
      activeGame === 'ulartangga' &&
      snakeTurn === 2 &&
      !snakeWinner &&
      !isAnimatingSnake
    ) {
      const t = window.setTimeout(() => {
        const roll = rollFairDice();
        animateSnakeTurn(2, p2Pos, roll, p2Label);
      }, 480);
      return () => window.clearTimeout(t);
    }
  }, [gameMode, activeGame, snakeTurn, snakeWinner, isAnimatingSnake, p2Pos, p2Label]);

  const validMovesForSelected = selectedSq !== null ? getLegalChessMoves(chessBoard, selectedSq) : [];

  const handleChessTap = (idx: number) => {
    if (chessWinner) return;
    if (gameMode === 'sendirian' && chessTurn === botChessColor) return;
    if (gameMode === 'berdua' && chessTurn !== myChessColor) return;
    const tapped = chessBoard[idx];

    if (selectedSq !== null && validMovesForSelected.includes(idx)) {
      const captured = chessBoard[idx];
      const next = applyChessMove(chessBoard, selectedSq, idx);
      setChessBoard(next);
      setSelectedSq(null);
      const oppWhite = chessTurn === 'B';
      const oppLegal = getAllLegalChessMoves(next, oppWhite);
      const oppInCheck = isKingInCheckWeb(next, oppWhite);
      if (!oppLegal.length) {
        playGameWin();
        const winnerName = oppInCheck ? (chessTurn === 'W' ? whitePlayerLabel : blackPlayerLabel) : 'SERI';
        const statusMsg = oppInCheck ? `Skakmat! ${winnerName} menang.` : 'Remis (Stalemate)!';
        setChessWinner(winnerName);
        setChessStatusText(statusMsg);
        if (oppInCheck) {
          onRewardPlant(5);
          rewardGarden(3, 'Catur');
        }
        pushOnlineState('catur', {
          board: next,
          turn: chessTurn,
          winner: winnerName,
          p1IsWhite: chessP1IsWhite,
          round: chessRound,
          statusText: statusMsg,
        });
      } else {
        if (captured) playChessCapture();
        else playGameTap();
        const nextTurn: 'W' | 'B' = oppWhite ? 'W' : 'B';
        const nextStatus = oppInCheck
          ? `Skak! Raja ${oppWhite ? whitePlayerLabel : blackPlayerLabel} terancam.`
          : null;
        setChessTurn(nextTurn);
        setChessStatusText(nextStatus);
        pushOnlineState('catur', {
          board: next,
          turn: nextTurn,
          winner: null,
          p1IsWhite: chessP1IsWhite,
          round: chessRound,
          statusText: nextStatus,
        });
      }
      return;
    }

    if (tapped && ((chessTurn === 'W' && isWhitePiece(tapped)) || (chessTurn === 'B' && !isWhitePiece(tapped)))) {
      playGameTap();
      setSelectedSq(idx);
    } else {
      setSelectedSq(null);
    }
  };

  const handleRollDice = () => {
    if (snakeWinner || isAnimatingSnake) return;
    if (gameMode === 'sendirian' && snakeTurn === 2) return;
    if (gameMode === 'berdua' && snakeTurn !== mySlot) return;
    const roll = rollFairDice();
    const cur = snakeTurn === 1 ? p1Pos : p2Pos;
    const who = snakeTurn === 1 ? p1Label : p2Label;
    animateSnakeTurn(snakeTurn, cur, roll, who);
  };

  const musicThemeLabel =
    activeGame === 'catur'
      ? 'Kotak Musik Klasik'
      : activeGame === 'ulartangga'
      ? 'Marimba Petualangan'
      : activeGame === 'monopoli'
      ? 'Ragtime Kota'
      : activeGame === 'ludo'
      ? 'Dadu Ceria'
      : activeGame === 'tamanbunga'
      ? 'Melodi Taman Romantis'
      : 'Kalimba Hangat';

  return (
    <div
      className="space-y-6"
      onPointerDown={() => {
        if (musicEnabled) {
          resumeGameAudioIfSuspended();
          startGameMusic(activeGame);
        }
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
            <Gamepad2 className="h-6 w-6 text-[#2F6F4F] dark:text-[#8FC4A3]" />
            Ruang Game Ringan Berdua
          </h2>
          <p className="text-sm text-[#5C7365] dark:text-[#A9BEB1]">
            Pilih Mode Sendirian (vs Bot Medium), Mode Offline (giliran 1 layar), atau Mode Berdua.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !musicEnabled;
            setGameMusicEnabled(next);
            setMusicEnabled(next);
            if (next) {
              resumeGameAudioIfSuspended();
              startGameMusic(activeGame);
            } else {
              stopGameMusic();
            }
          }}
          className={`self-start sm:self-auto rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-2 ${
            musicEnabled
              ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
              : 'bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#DFD5BE] dark:border-[#34463B] text-[#5C7365] dark:text-[#A9BEB1]'
          }`}
        >
          {musicEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          {musicEnabled ? `Musik: ${musicThemeLabel}` : 'Musik Game: Mati'}
        </button>
      </div>

      {/* Mode & Game Selectors */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'sendirian', label: 'Mode Sendirian (Bot Medium)' },
            { id: 'offline', label: 'Mode Offline (1 Layar)' },
            { id: 'berdua', label: 'Mode Berdua Online' },
          ] as Array<{ id: GameMode; label: string }>
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              playGameTap();
              setGameMode(m.id);
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
              gameMode === m.id
                ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                : 'bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#DFD5BE] dark:border-[#34463B]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'catur', label: '♟️ Catur Ringan' },
            { id: 'ulartangga', label: '🎲 Ular Tangga (1–60)' },
            { id: 'xo', label: '⭕ Tic-Tac-Toe XO' },
            { id: 'monopoli', label: '🏦 Monopoli Berdua' },
            { id: 'ludo', label: '🎯 Ludo Berdua' },
            { id: 'tamanbunga', label: '🌸 Tumbuh Bunga & Taman' },
          ] as Array<{ id: GameType; label: string }>
        ).map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              playGameTap();
              setActiveGame(g.id);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              activeGame === g.id
                ? 'bg-[#D97C8F] text-white'
                : 'bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#DFD5BE] dark:border-[#34463B]'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {gardenWaterNotice && (
        <div className="rounded-2xl bg-[#E8F4EC] dark:bg-[#22362B] border border-[#BFE0CA] dark:border-[#385745] px-4 py-2.5 text-xs text-[#1E3328] dark:text-[#E8EFE9] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-medium">
            <Droplets className="h-4 w-4 text-[#3D91C7] shrink-0" />
            {gardenWaterNotice}
          </span>
          <button
            type="button"
            onClick={() => setGardenWaterNotice(null)}
            className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {activeGame === 'catur' && (
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm max-w-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold">Catur Ringan · Ronde {chessRound}</h3>
              <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">
                {chessWinner
                  ? chessWinner === 'SERI'
                    ? 'Permainan berakhir Seri (Stalemate) 🤝'
                    : `Pemenang: ${chessWinner} 🏆`
                  : chessStatusText ||
                    `Giliran: ${chessTurn === 'W' ? `${whitePlayerLabel} (Putih)` : `${blackPlayerLabel} (Hitam)`}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playGameTap();
                const nextP1IsWhite = !chessP1IsWhite;
                const nextRound = chessRound + 1;
                setChessBoard(INITIAL_CHESS);
                setChessTurn('W');
                setSelectedSq(null);
                setChessWinner(null);
                setChessStatusText(null);
                setChessP1IsWhite(nextP1IsWhite);
                setChessRound(nextRound);
                pushOnlineState('catur', {
                  board: INITIAL_CHESS,
                  turn: 'W',
                  winner: null,
                  p1IsWhite: nextP1IsWhite,
                  round: nextRound,
                  statusText: null,
                });
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 text-xs font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Ronde Baru (Ganti Warna)
            </button>
          </div>

          <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              Kamu pegang: <strong>{myChessColor === 'W' ? '⬜ Putih' : '⬛ Hitam'}</strong> (
              {gameMode === 'berdua' ? (mySlot === 1 ? p1Label : p2Label) : p1Label})
            </span>
            <span className="text-[#5C7365] dark:text-[#A9BEB1]">
              ⬜ Putih = {whitePlayerLabel} · ⬛ Hitam = {blackPlayerLabel}
            </span>
          </div>

          <div className="grid grid-cols-8 aspect-square w-full max-w-[360px] mx-auto border-2 border-[#3C4F43] rounded-xl overflow-hidden">
            {Array.from({ length: 64 }, (_, dispIdx) => {
              const flipChess = gameMode !== 'offline' && myChessColor === 'B';
              const idx = flipChess ? 63 - dispIdx : dispIdx;
              const piece = chessBoard[idx];
              const r = Math.floor(idx / 8);
              const c = idx % 8;
              const isDarkSq = (r + c) % 2 === 1;
              const isSel = selectedSq === idx;
              const isMove = validMovesForSelected.includes(idx);
              const isCheckedKing =
                (piece === 'K' && isKingInCheckWeb(chessBoard, true)) ||
                (piece === 'k' && isKingInCheckWeb(chessBoard, false));
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleChessTap(idx)}
                  className={`aspect-square w-full h-full flex items-center justify-center text-xl sm:text-2xl leading-none select-none cursor-pointer relative ${
                    isSel
                      ? 'bg-[#F4D06F]'
                      : isCheckedKing
                      ? 'bg-[#E88D8D]'
                      : isMove
                      ? 'bg-[#A8D5BA]'
                      : isDarkSq
                      ? 'bg-[#6D8B74] text-[#141C17]'
                      : 'bg-[#F5EDD8] text-[#141C17]'
                  }`}
                >
                  <span>{PIECE_UNICODE[piece] ?? ''}</span>
                  {isMove && !piece && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2F6F4F]/60" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {activeGame === 'ulartangga' && (
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm max-w-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold">Ular Tangga Hangat (1–60)</h3>
              <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">{snakeNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                animRunIdRef.current += 1;
                playGameTap();
                const startNotice = 'Permainan baru dimulai dari petak 1!';
                setIsAnimatingSnake(false);
                setP1Pos(1);
                setP2Pos(1);
                setSnakeTurn(1);
                setLastDice(null);
                setSnakeWinner(null);
                setSnakeNotice(startNotice);
                pushOnlineState('ulartangga', {
                  p1Pos: 1,
                  p2Pos: 1,
                  turn: 1,
                  lastDice: null,
                  notice: startNotice,
                  winner: null,
                });
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 text-xs font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="relative w-full max-w-[420px] mx-auto aspect-[6/10]">
            <div className="grid grid-cols-6 grid-rows-10 gap-1 sm:gap-1.5 h-full w-full relative z-0">
              {Array.from({ length: SNAKE_MAX }, (_, idx) => {
                const rowFromTop = Math.floor(idx / SNAKE_COLS);
                const col = idx % SNAKE_COLS;
                const rowFromBottom = SNAKE_ROWS - 1 - rowFromTop;
                const cellNum =
                  rowFromBottom % 2 === 0
                    ? rowFromBottom * SNAKE_COLS + col + 1
                    : rowFromBottom * SNAKE_COLS + (SNAKE_COLS - col);
                const jump = SNAKE_LADDERS[cellNum];
                const isLadder = Boolean(jump && jump > cellNum);
                const isSnake = Boolean(jump && jump < cellNum);
                return (
                  <div
                    key={cellNum}
                    className={`rounded-lg sm:rounded-xl border p-1 flex flex-col justify-between text-[10px] font-mono-tabular relative overflow-hidden ${
                      cellNum === SNAKE_MAX
                        ? 'bg-[#FFE5B4] border-[#D9A05B] text-[#1E3328]'
                        : isLadder
                        ? 'bg-[#A8D5BA]/45 border-[#2F6F4F]/45'
                        : isSnake
                        ? 'bg-[#D97C8F]/25 border-[#D97C8F]/45'
                        : 'bg-[#FAF3E3] dark:bg-[#26332B] border-[#E5DCC8] dark:border-[#34463B]'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-0.5 leading-none relative z-20">
                      <span className="font-semibold px-0.5 rounded bg-[#FFFDF7]/70 dark:bg-[#1D2721]/70">
                        {cellNum}
                      </span>
                      {jump && (
                        <span
                          className={`text-[8px] sm:text-[9px] font-bold px-1 py-0.5 rounded shadow-2xs ${
                            isLadder
                              ? 'bg-[#2F6F4F] text-white'
                              : 'bg-[#B8576C] text-white'
                          }`}
                        >
                          {isLadder ? `↑${jump}` : `↓${jump}`}
                        </span>
                      )}
                      {cellNum === SNAKE_MAX && <span>🏁</span>}
                    </div>
                    <div className="flex items-center gap-0.5 text-sm leading-none relative z-20">
                      {p1Pos === cellNum && (
                        <span className="drop-shadow-xs transition-transform duration-150 scale-110" title={p1Label}>
                          🟢
                        </span>
                      )}
                      {p2Pos === cellNum && (
                        <span className="drop-shadow-xs transition-transform duration-150 scale-110" title={p2Label}>
                          🌸
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Visual Ladder & Snake Path Overlay */}
            <svg
              viewBox="0 0 60 100"
              className="pointer-events-none absolute inset-0 h-full w-full z-10"
              aria-hidden="true"
            >
              {Object.entries(LADDERS).map(([fromStr, to]) => {
                const from = Number(fromStr);
                const a = cellCenterPercent(from);
                const b = cellCenterPercent(to);
                const g = buildLadderGeometry(a.x, a.y, b.x, b.y);
                return (
                  <g key={`ladder-${from}`} opacity={0.86}>
                    <line
                      x1={g.railA.x1}
                      y1={g.railA.y1}
                      x2={g.railA.x2}
                      y2={g.railA.y2}
                      stroke="#5C3A14"
                      strokeWidth="1.05"
                      strokeLinecap="round"
                    />
                    <line
                      x1={g.railB.x1}
                      y1={g.railB.y1}
                      x2={g.railB.x2}
                      y2={g.railB.y2}
                      stroke="#5C3A14"
                      strokeWidth="1.05"
                      strokeLinecap="round"
                    />
                    <line
                      x1={g.railA.x1}
                      y1={g.railA.y1}
                      x2={g.railA.x2}
                      y2={g.railA.y2}
                      stroke="#9C6429"
                      strokeWidth="0.68"
                      strokeLinecap="round"
                    />
                    <line
                      x1={g.railB.x1}
                      y1={g.railB.y1}
                      x2={g.railB.x2}
                      y2={g.railB.y2}
                      stroke="#9C6429"
                      strokeWidth="0.68"
                      strokeLinecap="round"
                    />
                    {g.rungs.map((r, rIdx) => (
                      <line
                        key={rIdx}
                        x1={r.ax}
                        y1={r.ay}
                        x2={r.bx}
                        y2={r.by}
                        stroke="#C68B45"
                        strokeWidth="0.56"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                );
              })}

              {Object.entries(SNAKES).map(([fromStr, to]) => {
                const from = Number(fromStr);
                const a = cellCenterPercent(from);
                const b = cellCenterPercent(to);
                const d = buildSnakePath(a.x, a.y, b.x, b.y);
                return (
                  <g key={`snake-${from}`} opacity={0.88}>
                    <path
                      d={d}
                      fill="none"
                      stroke="#7D2438"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="#D9536F"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="#FFE6EC"
                      strokeWidth="0.38"
                      strokeDasharray="1.2 1.3"
                      strokeLinecap="round"
                    />
                    <circle cx={a.x} cy={a.y} r="1.45" fill="#9E2B44" stroke="#68182A" strokeWidth="0.28" />
                    <circle cx={a.x - 0.45} cy={a.y - 0.3} r="0.34" fill="#FFFFFF" />
                    <circle cx={a.x + 0.45} cy={a.y - 0.3} r="0.34" fill="#FFFFFF" />
                    <circle cx={a.x - 0.45} cy={a.y - 0.3} r="0.16" fill="#2A1218" />
                    <circle cx={a.x + 0.45} cy={a.y - 0.3} r="0.16" fill="#2A1218" />
                    <circle cx={b.x} cy={b.y} r="0.72" fill="#D9536F" stroke="#7D2438" strokeWidth="0.22" />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] px-3.5 py-2.5 text-[11px] text-[#4C6356] dark:text-[#B9CCC0] space-y-1">
            <p>
              <span className="font-semibold text-[#2F6F4F] dark:text-[#8FC4A3]">🪜 Tangga Naik:</span>{' '}
              2→15 · 5→18 · 21→35 · 31→44 · 36→47 · 46→57
            </p>
            <p>
              <span className="font-semibold text-[#B8576C]">🐍 Ular Turun:</span>{' '}
              16→3 · 25→14 · 30→17 · 45→33 · 56→43 · 59→48
            </p>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="text-xs">
              <p>🟢 {p1Label}: Petak {p1Pos} · 🌸 {p2Label}: Petak {p2Pos}</p>
              {lastDice !== null && <p className="font-semibold">Dadu terakhir: {lastDice}</p>}
            </div>
            <button
              type="button"
              onClick={handleRollDice}
              disabled={
                Boolean(snakeWinner) ||
                isAnimatingSnake ||
                (gameMode === 'sendirian' && snakeTurn === 2) ||
                (gameMode === 'berdua' && snakeTurn !== mySlot)
              }
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Dices className="h-4 w-4" />
              {snakeWinner
                ? `Pemenang: ${snakeWinner}`
                : isAnimatingSnake
                ? 'Melangkah...'
                : gameMode === 'berdua' && snakeTurn !== mySlot
                ? `Giliran ${snakeTurn === 1 ? p1Label : p2Label}...`
                : 'Lempar Dadu'}
            </button>
          </div>
        </section>
      )}

      {activeGame === 'xo' && (
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm max-w-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold">Tic-Tac-Toe XO</h3>
              <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">
                {xoWinner
                  ? xoWinner === 'SERI'
                    ? 'Hasil Seri 🤝'
                    : `Pemenang: ${xoWinner === 'X' ? p1Label : p2Label} 🏆`
                  : `Giliran: ${xoTurn === 'X' ? p1Label : p2Label} (${xoTurn})`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playGameTap();
                const emptyBoard = Array(9).fill(null);
                setXoBoard(emptyBoard);
                setXoTurn('X');
                pushOnlineState('xo', { board: emptyBoard, turn: 'X' });
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {xoBoard.map((cell, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const myXoSym = activePartner === 'dira' ? 'X' : 'O';
                  if (
                    cell ||
                    xoWinner ||
                    (gameMode === 'sendirian' && xoTurn === 'O') ||
                    (gameMode === 'berdua' && xoTurn !== myXoSym)
                  ) {
                    return;
                  }
                  const next = [...xoBoard];
                  next[idx] = xoTurn;
                  setXoBoard(next);
                  const nextTurn: 'X' | 'O' = xoTurn === 'X' ? 'O' : 'X';
                  const w = checkXoWinner(next);
                  if (w) {
                    if (w !== 'SERI') {
                      playGameWin();
                      rewardGarden(2, 'Tic-Tac-Toe');
                    } else {
                      playGameTap();
                    }
                    onRewardPlant(3);
                    pushOnlineState('xo', { board: next, turn: xoTurn });
                  } else {
                    playGameTap();
                    setXoTurn(nextTurn);
                    pushOnlineState('xo', { board: next, turn: nextTurn });
                  }
                }}
                className="aspect-square rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] text-3xl font-display font-bold flex items-center justify-center cursor-pointer"
              >
                <span className={cell === 'X' ? 'text-[#2F6F4F] dark:text-[#8FC4A3]' : 'text-[#D97C8F]'}>
                  {cell ?? ''}
                </span>
              </button>
            ))}
          </div>
          {xoWinner && (
            <p className="text-xs text-[#2F6F4F] dark:text-[#8FC4A3] flex items-center gap-1.5 font-medium">
              <Trophy className="h-4 w-4" /> +2 Air Siram Bunga Berdua! <Sparkles className="h-3.5 w-3.5" />
            </p>
          )}
        </section>
      )}

      {activeGame === 'monopoli' && (
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-5 space-y-4 shadow-sm max-w-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold">🏦 Monopoli Berdua</h3>
              <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">{monoNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                animRunIdRef.current += 1;
                playGameTap();
                const startMsg = 'Permainan baru! Modal 1400 · Target Konglomerat Cinta 3200 atau lawan bangkrut.';
                setMonoPos([0, 0]);
                setMonoCash([1400, 1400]);
                setMonoOwners({});
                setMonoLevel({});
                setMonoTurn(1);
                setMonoDicePair(null);
                setMonoDoublesStreak(0);
                setMonoPot(150);
                setMonoFreePass([0, 0]);
                setMonoSkip([false, false]);
                setMonoPendingBuy(null);
                setMonoActiveCard(null);
                setMonoWinner(null);
                setIsAnimatingMono(false);
                setMonoNotice(startMsg);
                pushOnlineState('monopoli', {
                  pos: [0, 0],
                  cash: [1400, 1400],
                  owners: {},
                  level: {},
                  turn: 1,
                  dicePair: null,
                  doublesStreak: 0,
                  pot: 150,
                  freePass: [0, 0],
                  skip: [false, false],
                  pendingBuy: null,
                  activeCard: null,
                  notice: startMsg,
                  winner: null,
                });
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 text-xs font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className={`rounded-2xl p-3 border ${monoTurn === 1 ? 'border-[#2F6F4F] bg-[#E8F4EC] dark:bg-[#243B2E]' : 'border-[#E5DCC8] dark:border-[#34463B] bg-[#FAF3E3] dark:bg-[#26332B]'}`}>
              <div className="flex items-center justify-between gap-1 font-bold">
                <span>🟢 {p1Label}</span>
                {monoFreePass[0] > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/80 dark:bg-black/20">🎟️ {monoFreePass[0]}</span>}
              </div>
              <div className="font-mono-tabular text-sm font-bold text-[#2F6F4F] dark:text-[#8FC4A3]">💰 {monoCash[0]}</div>
              <div className="text-[10px] text-[#5C7365] dark:text-[#A9BEB1]">
                {Object.values(monoOwners).filter((o) => o === 1).length} properti
              </div>
            </div>
            <div className={`rounded-2xl p-3 border ${monoTurn === 2 ? 'border-[#D97C8F] bg-[#FCEBF0] dark:bg-[#3A272D]' : 'border-[#E5DCC8] dark:border-[#34463B] bg-[#FAF3E3] dark:bg-[#26332B]'}`}>
              <div className="flex items-center justify-between gap-1 font-bold">
                <span>🌸 {p2Label}</span>
                {monoFreePass[1] > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/80 dark:bg-black/20">🎟️ {monoFreePass[1]}</span>}
              </div>
              <div className="font-mono-tabular text-sm font-bold text-[#B8576C] dark:text-[#F4A7B9]">💰 {monoCash[1]}</div>
              <div className="text-[10px] text-[#5C7365] dark:text-[#A9BEB1]">
                {Object.values(monoOwners).filter((o) => o === 2).length} properti
              </div>
            </div>
          </div>

          {monoActiveCard && (
            <div className="rounded-2xl bg-[#FFF3E0] dark:bg-[#2F251A] border border-[#F0C27B] px-3.5 py-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#9C5C14] dark:text-[#F6C87A]">
                  {monoActiveCard.title} ({monoActiveCard.actor})
                </span>
                <button type="button" onClick={() => setMonoActiveCard(null)} className="opacity-65 hover:opacity-100 cursor-pointer">
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-[#5D4423] dark:text-[#EFE0C4]">{monoActiveCard.prompt}</p>
            </div>
          )}

          {/* 5x5 Square Outer Ring */}
          <div className="grid grid-cols-5 grid-rows-5 gap-1 aspect-square w-full max-w-[420px] mx-auto">
            {Array.from({ length: 25 }, (_, cellIdx) => {
              const r = Math.floor(cellIdx / 5);
              const c = cellIdx % 5;
              const ringIdx = MONO_GRID_POS.findIndex(([rr, cc]) => rr === r && cc === c);
              if (ringIdx === -1) {
                if (r === 2 && c === 2) {
                  return (
                    <div
                      key={cellIdx}
                      className="rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] flex flex-col items-center justify-center text-center p-1"
                    >
                      <span className="text-base leading-none">
                        {monoDicePair ? `${DICE_FACES[monoDicePair[0] - 1]} ${DICE_FACES[monoDicePair[1] - 1]}` : '🎲 🎲'}
                      </span>
                      {monoDicePair && (
                        <span className="text-[10px] font-bold text-[#2F6F4F] dark:text-[#8FC4A3] mt-0.5">
                          = {monoDicePair[0] + monoDicePair[1]}
                          {monoDicePair[0] === monoDicePair[1] ? ' ✨' : ''}
                        </span>
                      )}
                      <span className="text-[9px] font-bold leading-tight truncate max-w-full">
                        {monoTurn === 1 ? `🟢 ${p1Label}` : `🌸 ${p2Label}`}
                      </span>
                    </div>
                  );
                }
                if (r === 1 && c === 2) {
                  return (
                    <div
                      key={cellIdx}
                      className="rounded-xl bg-[#FFF6DF] dark:bg-[#2A261B] border border-[#EAD39C]/60 flex flex-col items-center justify-center text-center p-1"
                    >
                      <span className="text-[10px]">🏺 Celengan</span>
                      <span className="font-mono-tabular text-[11px] font-bold text-[#B46A28] dark:text-[#F6C87A]">
                        {monoPot}
                      </span>
                    </div>
                  );
                }
                return (
                  <div
                    key={cellIdx}
                    className="rounded-xl bg-[#F3ECD9]/55 dark:bg-[#19231D]/55 flex items-center justify-center text-[9px] text-[#7A8F82] text-center px-0.5"
                  >
                    {r === 3 && c === 2 ? 'Set 2×' : '🌿'}
                  </div>
                );
              }
              const tile = MONO_TILES[ringIdx];
              const owner = monoOwners[ringIdx];
              const lvl = monoLevel[ringIdx] || 1;
              const isSet = owner ? hasMonoGroupSet(monoOwners, owner, tile.group) : false;
              return (
                <div
                  key={cellIdx}
                  className={`rounded-xl border p-1 flex flex-col justify-between text-[9px] leading-tight relative overflow-hidden ${
                    owner === 1
                      ? 'bg-[#DDF2E3] dark:bg-[#24402F] border-[#2F6F4F]'
                      : owner === 2
                      ? 'bg-[#FCE5EC] dark:bg-[#432832] border-[#D97C8F]'
                      : 'bg-[#FAF3E3] dark:bg-[#26332B] border-[#DFD5BE] dark:border-[#34463B]'
                  }`}
                >
                  {tile.accent && (
                    <div className="h-1.5 w-full rounded-sm" style={{ backgroundColor: tile.accent }} />
                  )}
                  <div className="font-semibold text-center truncate" title={tile.name}>
                    {tile.emoji} {tile.name.split(' ')[0]}
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[8px] font-mono-tabular opacity-85">
                      {tile.price
                        ? owner
                          ? `${lvl >= 3 ? '🏰' : lvl === 2 ? '🏠' : '✓'}${isSet ? '²' : ''}`
                          : tile.price
                        : ''}
                    </span>
                    <span className="flex gap-0.5">
                      {monoPos[0] === ringIdx && <span>🟢</span>}
                      {monoPos[1] === ringIdx && <span>🌸</span>}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {monoPendingBuy !== null && !monoWinner ? (
            <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#D97C8F]/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                {MONO_TILES[monoPendingBuy].emoji} <strong>{MONO_TILES[monoPendingBuy].name}</strong> —{' '}
                {monoOwners[monoPendingBuy] === monoTurn
                  ? `Upgrade ke ${(monoLevel[monoPendingBuy] || 1) === 1 ? 'Rumah 🏠' : 'Villa Cinta 🏰'} (${Math.floor(
                      (MONO_TILES[monoPendingBuy].price || 120) * ((monoLevel[monoPendingBuy] || 1) === 1 ? 0.7 : 0.9)
                    )} koin)?`
                  : `Beli properti (${MONO_TILES[monoPendingBuy].price} koin)?`}
              </span>
              {gameMode === 'berdua' && monoTurn !== mySlot ? (
                <span className="text-[11px] font-medium text-[#5C7365] dark:text-[#A9BEB1]">
                  Menunggu keputusan {monoTurn === 1 ? p1Label : p2Label}...
                </span>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (gameMode === 'berdua' && monoTurn !== mySlot) return;
                      const tile = MONO_TILES[monoPendingBuy];
                      const pIdx = monoTurn - 1;
                      const isUpgrade = monoOwners[monoPendingBuy] === monoTurn;
                      const curLvl = monoLevel[monoPendingBuy] || 1;
                      const cost = isUpgrade
                        ? Math.floor((tile.price || 120) * (curLvl === 1 ? 0.7 : 0.9))
                        : tile.price || 120;
                      const nextCash: [number, number] = [monoCash[0], monoCash[1]];
                      nextCash[pIdx] -= cost;
                      const nextLvl = isUpgrade ? Math.min(3, curLvl + 1) : 1;
                      const nextOwners = { ...monoOwners, [monoPendingBuy]: monoTurn };
                      const nextLevels = { ...monoLevel, [monoPendingBuy]: nextLvl };
                      const buyMsg = `${monoTurn === 1 ? p1Label : p2Label} ${
                        isUpgrade ? (nextLvl === 3 ? 'membangun Villa Cinta 🏰 di' : 'membangun Rumah 🏠 di') : 'membeli'
                      } ${tile.name}!`;
                      setMonoCash(nextCash);
                      setMonoOwners(nextOwners);
                      setMonoLevel(nextLevels);
                      setMonoNotice(buyMsg);
                      setMonoPendingBuy(null);

                      if (nextCash[pIdx] <= 0) {
                        const winName = monoTurn === 1 ? p2Label : p1Label;
                        playGameWin();
                        setMonoWinner(winName);
                        setMonoDoublesStreak(0);
                        onRewardPlant(5);
                        rewardGarden(4, 'Monopoli');
                        pushOnlineState('monopoli', {
                          pos: monoPos,
                          cash: nextCash,
                          owners: nextOwners,
                          level: nextLevels,
                          turn: monoTurn,
                          dicePair: monoDicePair,
                          doublesStreak: 0,
                          pot: monoPot,
                          freePass: monoFreePass,
                          skip: monoSkip,
                          pendingBuy: null,
                          activeCard: monoActiveCard,
                          notice: buyMsg,
                          winner: winName,
                        });
                        return;
                      }

                      playGameWin();
                      const nextTurnNow: 1 | 2 = monoDoublesStreak === 0 ? (monoTurn === 1 ? 2 : 1) : monoTurn;
                      if (monoDoublesStreak === 0) setMonoTurn(nextTurnNow);
                      pushOnlineState('monopoli', {
                        pos: monoPos,
                        cash: nextCash,
                        owners: nextOwners,
                        level: nextLevels,
                        turn: nextTurnNow,
                        dicePair: monoDicePair,
                        doublesStreak: monoDoublesStreak,
                        pot: monoPot,
                        freePass: monoFreePass,
                        skip: monoSkip,
                        pendingBuy: null,
                        activeCard: monoActiveCard,
                        notice: buyMsg,
                        winner: null,
                      });
                    }}
                    className="rounded-xl bg-[#2F6F4F] text-white px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    {monoOwners[monoPendingBuy] === monoTurn
                      ? (monoLevel[monoPendingBuy] || 1) === 1
                        ? 'Upgrade 🏠'
                        : 'Upgrade 🏰'
                      : 'Beli'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (gameMode === 'berdua' && monoTurn !== mySlot) return;
                      playGameTap();
                      setMonoPendingBuy(null);
                      const nextTurnNow: 1 | 2 = monoDoublesStreak === 0 ? (monoTurn === 1 ? 2 : 1) : monoTurn;
                      if (monoDoublesStreak === 0) setMonoTurn(nextTurnNow);
                      pushOnlineState('monopoli', {
                        pos: monoPos,
                        cash: monoCash,
                        owners: monoOwners,
                        level: monoLevel,
                        turn: nextTurnNow,
                        dicePair: monoDicePair,
                        doublesStreak: monoDoublesStreak,
                        pot: monoPot,
                        freePass: monoFreePass,
                        skip: monoSkip,
                        pendingBuy: null,
                        activeCard: monoActiveCard,
                        notice: monoNotice,
                        winner: null,
                      });
                    }}
                    className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    Lewati
                  </button>
                </div>
              )}
            </div>
          ) : monoSkip[monoTurn - 1] &&
            !monoWinner &&
            !(gameMode === 'sendirian' && monoTurn === 2) &&
            !(gameMode === 'berdua' && monoTurn !== mySlot) ? (
            <div className="rounded-2xl bg-[#FFF3E0] dark:bg-[#2F251A] border border-[#E89B6C] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>🔒 {monoTurn === 1 ? p1Label : p2Label} di Sudut Kangen: Tebus pelukan 100 koin atau istirahat?</span>
              <div className="flex gap-2">
                {monoCash[monoTurn - 1] >= 100 && (
                  <button
                    type="button"
                    onClick={() => executeMonopolyTurn(monoTurn, 'pay')}
                    className="rounded-xl bg-[#D97C8F] text-white px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    Tebus 100 & Jalan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => executeMonopolyTurn(monoTurn, 'rest')}
                  className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 font-semibold cursor-pointer"
                >
                  Istirahat 1 Giliran
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {Object.entries(monoOwners).some(([, own]) => own === monoTurn) &&
              !monoWinner &&
              !(gameMode === 'sendirian' && monoTurn === 2) &&
              !(gameMode === 'berdua' && monoTurn !== mySlot) ? (
                <button
                  type="button"
                  onClick={() => {
                    if (gameMode === 'berdua' && monoTurn !== mySlot) return;
                    const ownedEntry = Object.entries(monoOwners).find(([, own]) => own === monoTurn);
                    if (!ownedEntry) return;
                    const idx = Number(ownedEntry[0]);
                    const tile = MONO_TILES[idx];
                    const refund = Math.floor((tile.price || 120) * 0.75);
                    const nextOwners = { ...monoOwners };
                    delete nextOwners[idx];
                    const nextLvl = { ...monoLevel };
                    delete nextLvl[idx];
                    const nextCash: [number, number] = [monoCash[0], monoCash[1]];
                    nextCash[monoTurn - 1] += refund;
                    const sellMsg = `💸 ${monoTurn === 1 ? p1Label : p2Label} menjual ${tile.name} (+${refund} koin).`;
                    setMonoOwners(nextOwners);
                    setMonoLevel(nextLvl);
                    setMonoCash(nextCash);
                    playGameTap();
                    setMonoNotice(sellMsg);
                    pushOnlineState('monopoli', {
                      pos: monoPos,
                      cash: nextCash,
                      owners: nextOwners,
                      level: nextLvl,
                      turn: monoTurn,
                      dicePair: monoDicePair,
                      doublesStreak: monoDoublesStreak,
                      pot: monoPot,
                      freePass: monoFreePass,
                      skip: monoSkip,
                      pendingBuy: monoPendingBuy,
                      activeCard: monoActiveCard,
                      notice: sellMsg,
                      winner: null,
                    });
                  }}
                  className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-2 text-[11px] font-medium cursor-pointer"
                >
                  Jual 1 Properti (+75%)
                </button>
              ) : (
                <span className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">
                  2 Dadu Adil · Kembar = Bonus Lempar!
                </span>
              )}
              <button
                type="button"
                disabled={
                  Boolean(monoWinner) ||
                  isAnimatingMono ||
                  (gameMode === 'sendirian' && monoTurn === 2) ||
                  (gameMode === 'berdua' && monoTurn !== mySlot)
                }
                onClick={() => executeMonopolyTurn(monoTurn)}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Dices className="h-4 w-4" />
                {monoWinner
                  ? `Pemenang: ${monoWinner}`
                  : isAnimatingMono
                  ? 'Melangkah...'
                  : gameMode === 'berdua' && monoTurn !== mySlot
                  ? `Giliran ${monoTurn === 1 ? p1Label : p2Label}...`
                  : `Lempar (${monoTurn === 1 ? p1Label : p2Label})`}
              </button>
            </div>
          )}
        </section>
      )}

      {activeGame === 'ludo' && (
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-5 space-y-4 shadow-sm max-w-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold">🎯 Ludo Berdua</h3>
              <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">{ludoNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                animRunIdRef.current += 1;
                playGameTap();
                const startLudoMsg = 'Lempar dadu! Angka 6 membuka bidak dari rumah.';
                setLudoP1([-1, -1, -1, -1]);
                setLudoP2([-1, -1, -1, -1]);
                setLudoTurn(1);
                setLudoDice(null);
                setLudoAwaitingPick(false);
                setIsRollingLudo(false);
                setLudoWinner(null);
                setLudoNotice(startLudoMsg);
                pushOnlineState('ludo', {
                  p1: [-1, -1, -1, -1],
                  p2: [-1, -1, -1, -1],
                  turn: 1,
                  dice: null,
                  awaitingPick: false,
                  notice: startLudoMsg,
                  winner: null,
                });
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3 py-1.5 text-xs font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className={`rounded-2xl px-3 py-2 border ${ludoTurn === 1 ? 'border-[#2F6F4F] bg-[#E8F4EC] dark:bg-[#243B2E]' : 'border-[#E5DCC8] dark:border-[#34463B] bg-[#FAF3E3] dark:bg-[#26332B]'}`}>
              <p className="font-bold">🟢 {p1Label} {ludoTurn === 1 && !ludoWinner ? '· Giliran' : ''}</p>
              <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">{ludoP1.filter((p) => p === 39).length}/4 tiba di Goal 🏆</p>
            </div>
            <div className={`rounded-2xl px-3 py-2 border ${ludoTurn === 2 ? 'border-[#D97C8F] bg-[#FCEBF0] dark:bg-[#3A272D]' : 'border-[#E5DCC8] dark:border-[#34463B] bg-[#FAF3E3] dark:bg-[#26332B]'}`}>
              <p className="font-bold">🌸 {p2Label} {ludoTurn === 2 && !ludoWinner ? '· Giliran' : ''}</p>
              <p className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">{ludoP2.filter((p) => p === 39).length}/4 tiba di Goal 🏆</p>
            </div>
          </div>

          {/* 11x11 Classic 4-Player Clockwise Ludo Board (2 Active Opposite Players) */}
          <div className="grid grid-cols-11 grid-rows-11 gap-0.5 aspect-square w-full max-w-[400px] mx-auto bg-[#DFD5BE] dark:bg-[#2E3D34] p-1 rounded-2xl">
            {Array.from({ length: 121 }, (_, idx) => {
              const r = Math.floor(idx / 11);
              const c = idx % 11;
              const isP1Base = r < 4 && c < 4;
              const isGoldBase = r < 4 && c > 6;
              const isP2Base = r > 6 && c > 6;
              const isSkyBase = r > 6 && c < 4;
              const isGoal = r === 5 && c === 5;
              const isHomeP1 = LUDO_HOME_P1.some(([hr, hc]) => hr === r && hc === c);
              const isHomeP2 = LUDO_HOME_P2.some(([hr, hc]) => hr === r && hc === c);
              const isHomeGold = LUDO_HOME_GOLD.some(([hr, hc]) => hr === r && hc === c);
              const isHomeSky = LUDO_HOME_SKY.some(([hr, hc]) => hr === r && hc === c);
              const outerIdx = LUDO_OUTER.findIndex(([or, oc]) => or === r && oc === c);
              const isSafe = outerIdx !== -1 && LUDO_SAFE_INDICES.includes(outerIdx);

              // Collect pawns on this cell
              const p1Here = ludoP1
                .map((st, pi) => ({ st, pi, coord: ludoPawnCoords(1, st) }))
                .filter((x) => x.coord && x.coord[0] === r && x.coord[1] === c);
              const p2Here = ludoP2
                .map((st, pi) => ({ st, pi, coord: ludoPawnCoords(2, st) }))
                .filter((x) => x.coord && x.coord[0] === r && x.coord[1] === c);

              // Base slot mapping (4 slots inside each 4x4 corner)
              const baseSlots1: Array<[number, number]> = [[1, 1], [1, 2], [2, 1], [2, 2]];
              const baseSlots2: Array<[number, number]> = [[8, 8], [8, 9], [9, 8], [9, 9]];
              const goldSlots: Array<[number, number]> = [[1, 8], [1, 9], [2, 8], [2, 9]];
              const skySlots: Array<[number, number]> = [[8, 1], [8, 2], [9, 1], [9, 2]];
              const b1Idx = baseSlots1.findIndex(([br, bc]) => br === r && bc === c);
              const b2Idx = baseSlots2.findIndex(([br, bc]) => br === r && bc === c);
              const isGoldDot = goldSlots.some(([br, bc]) => br === r && bc === c);
              const isSkyDot = skySlots.some(([br, bc]) => br === r && bc === c);

              const bgClass = isP1Base
                ? 'bg-[#2F6F4F]/25'
                : isGoldBase
                ? 'bg-[#F59E0B]/20'
                : isP2Base
                ? 'bg-[#D97C8F]/25'
                : isSkyBase
                ? 'bg-[#0EA5E9]/18'
                : isGoal
                ? 'bg-[#FFE5B4]'
                : isHomeP1 || outerIdx === 30
                ? 'bg-[#A8D5BA]'
                : isHomeGold || outerIdx === 3
                ? 'bg-[#FDE68A]'
                : isHomeP2 || outerIdx === 12
                ? 'bg-[#F8C8D4]'
                : isHomeSky || outerIdx === 21
                ? 'bg-[#BAE6FD]'
                : isSafe
                ? 'bg-[#FFF0C2]'
                : 'bg-[#FFFDF7] dark:bg-[#26332B]';

              return (
                <div
                  key={idx}
                  className={`rounded-sm flex items-center justify-center text-[10px] relative ${bgClass}`}
                >
                  {isGoal && p1Here.length === 0 && p2Here.length === 0 && <span className="text-xs">🏆</span>}
                  {isSafe && p1Here.length === 0 && p2Here.length === 0 && (
                    <span className="text-[9px] text-[#B47812]">★</span>
                  )}
                  {isGoldDot && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/40 border border-white/60" />
                  )}
                  {isSkyDot && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0EA5E9]/35 border border-white/60" />
                  )}
                  {(() => {
                    const canTouchLudo =
                      ludoAwaitingPick &&
                      ludoDice !== null &&
                      !(gameMode === 'sendirian' && ludoTurn === 2) &&
                      !(gameMode === 'berdua' && ludoTurn !== mySlot);
                    return (
                      <>
                        {b1Idx !== -1 && ludoP1[b1Idx] === -1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (canTouchLudo && ludoTurn === 1 && ludoDice && canMoveLudoPawn(-1, ludoDice)) {
                                applyLudoMove(1, b1Idx, ludoDice);
                              }
                            }}
                            className={`leading-none ${canTouchLudo && ludoTurn === 1 && ludoDice === 6 ? 'animate-bounce ring-2 ring-[#2F6F4F] rounded-full cursor-pointer' : ''}`}
                          >
                            🟢
                          </button>
                        )}
                        {b2Idx !== -1 && ludoP2[b2Idx] === -1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (canTouchLudo && ludoTurn === 2 && ludoDice && canMoveLudoPawn(-1, ludoDice)) {
                                applyLudoMove(2, b2Idx, ludoDice);
                              }
                            }}
                            className={`leading-none ${canTouchLudo && ludoTurn === 2 && ludoDice === 6 ? 'animate-bounce ring-2 ring-[#D97C8F] rounded-full cursor-pointer' : ''}`}
                          >
                            🌸
                          </button>
                        )}
                        {p1Here.map((p) => (
                          <button
                            key={`1-${p.pi}`}
                            type="button"
                            onClick={() => {
                              if (canTouchLudo && ludoTurn === 1 && ludoDice && canMoveLudoPawn(p.st, ludoDice)) {
                                applyLudoMove(1, p.pi, ludoDice);
                              }
                            }}
                            className={`leading-none ${canTouchLudo && ludoTurn === 1 && ludoDice && canMoveLudoPawn(p.st, ludoDice) ? 'scale-125 ring-2 ring-[#2F6F4F] rounded-full cursor-pointer' : ''}`}
                          >
                            🟢
                          </button>
                        ))}
                        {p2Here.map((p) => (
                          <button
                            key={`2-${p.pi}`}
                            type="button"
                            onClick={() => {
                              if (canTouchLudo && ludoTurn === 2 && ludoDice && canMoveLudoPawn(p.st, ludoDice)) {
                                applyLudoMove(2, p.pi, ludoDice);
                              }
                            }}
                            className={`leading-none ${canTouchLudo && ludoTurn === 2 && ludoDice && canMoveLudoPawn(p.st, ludoDice) ? 'scale-125 ring-2 ring-[#D97C8F] rounded-full cursor-pointer' : ''}`}
                          >
                            🌸
                          </button>
                        ))}
                      </>
                    );
                  })()}
                </div>
              );
            })}
          </div>

          {ludoAwaitingPick &&
            ludoDice !== null &&
            !(gameMode === 'sendirian' && ludoTurn === 2) &&
            !(gameMode === 'berdua' && ludoTurn !== mySlot) && (
              <div className="flex flex-wrap gap-1.5">
                {(ludoTurn === 1 ? ludoP1 : ludoP2).map((pos, pi) =>
                  canMoveLudoPawn(pos, ludoDice) ? (
                    <button
                      key={pi}
                      type="button"
                      onClick={() => applyLudoMove(ludoTurn, pi, ludoDice)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold text-white cursor-pointer ${
                        ludoTurn === 1 ? 'bg-[#2F6F4F]' : 'bg-[#D97C8F]'
                      }`}
                    >
                      Bidak #{pi + 1} ({pos === -1 ? 'Keluar Kandang' : `Langkah ${pos + 1}`})
                    </button>
                  ) : null
                )}
              </div>
            )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              {ludoDice !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] px-2.5 py-1 font-semibold">
                  <span className="text-lg leading-none">{DICE_FACES[ludoDice - 1]}</span>
                  Dadu: {ludoDice}
                </span>
              )}
              <span className="text-[11px] text-[#5C7365] dark:text-[#A9BEB1]">
                6 = Keluar/Bonus · ★ Aman · Acak Adil 1–6
              </span>
            </div>
            <button
              type="button"
              disabled={
                Boolean(ludoWinner) ||
                ludoAwaitingPick ||
                isRollingLudo ||
                (gameMode === 'sendirian' && ludoTurn === 2) ||
                (gameMode === 'berdua' && ludoTurn !== mySlot)
              }
              onClick={() => rollLudoTurn(ludoTurn)}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Dices className="h-4 w-4" />
              {ludoWinner
                ? `Pemenang: ${ludoWinner}`
                : isRollingLudo
                ? 'Mengocok...'
                : ludoAwaitingPick
                ? 'Pilih Bidak...'
                : gameMode === 'berdua' && ludoTurn !== mySlot
                ? `Giliran ${ludoTurn === 1 ? p1Label : p2Label}...`
                : `Lempar (${ludoTurn === 1 ? p1Label : p2Label})`}
            </button>
          </div>
        </section>
      )}

      {activeGame === 'tamanbunga' && (
        <FlowerGardenGame
          activePartner={activePartner}
          diraName={space.diraName}
          rakaName={space.rakaName}
          myName={activePartner === 'dira' ? space.diraName : space.rakaName}
          partnerName={activePartner === 'dira' ? space.rakaName : space.diraName}
          lat={activePartner === 'dira' ? space.diraLat : space.rakaLat}
          lon={activePartner === 'dira' ? space.diraLon : space.rakaLon}
          syncedGardenState={syncedGardenState}
          onSyncGardenState={onSyncGardenState}
        />
      )}
    </div>
  );
};
