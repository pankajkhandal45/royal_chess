import { Chess, Move } from 'chess.js';
import { AIDifficulty } from '../types';

interface EngineConfig {
  label: string;
  elo: number;
  desc: string;
  skillLevel: number;
  maxError: number;
  probability: number;
  depth: number;
  moveTimeMs: number;
  minThinkMs: number;
  fallbackDepth: number;
  blunderRate: number;
}

export const DIFFICULTY_CONFIG: Record<AIDifficulty, EngineConfig> = {
  beginner: {
    label: 'Beginner',
    elo: 700,
    desc: 'Gentle palace apprentice',
    skillLevel: 0,
    maxError: 800,
    probability: 10,
    depth: 1,
    moveTimeMs: 250,
    minThinkMs: 550,
    fallbackDepth: 1,
    blunderRate: 0.45,
  },
  easy: {
    label: 'Easy',
    elo: 950,
    desc: 'Learning courtier',
    skillLevel: 3,
    maxError: 450,
    probability: 25,
    depth: 3,
    moveTimeMs: 380,
    minThinkMs: 600,
    fallbackDepth: 2,
    blunderRate: 0.22,
  },
  medium: {
    label: 'Medium',
    elo: 1200,
    desc: 'Skilled royal scholar',
    skillLevel: 7,
    maxError: 220,
    probability: 55,
    depth: 5,
    moveTimeMs: 550,
    minThinkMs: 650,
    fallbackDepth: 2,
    blunderRate: 0.06,
  },
  hard: {
    label: 'Hard',
    elo: 1450,
    desc: 'Battle-hardened Senapati',
    skillLevel: 12,
    maxError: 90,
    probability: 80,
    depth: 8,
    moveTimeMs: 800,
    minThinkMs: 700,
    fallbackDepth: 3,
    blunderRate: 0,
  },
  expert: {
    label: 'Expert',
    elo: 1700,
    desc: 'Imperial Maharaja tactician',
    skillLevel: 16,
    maxError: 25,
    probability: 95,
    depth: 11,
    moveTimeMs: 1150,
    minThinkMs: 750,
    fallbackDepth: 3,
    blunderRate: 0,
  },
  grandmaster: {
    label: 'Grandmaster',
    elo: 2050,
    desc: 'Unforgiving Grand Vizier',
    skillLevel: 20,
    maxError: 0,
    probability: 100,
    depth: 14,
    moveTimeMs: 1550,
    minThinkMs: 800,
    fallbackDepth: 3,
    blunderRate: 0,
  },
};

const PIECE_VALUES: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const PST_PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 27, 27, 10, 5, 5,
  0, 0, 0, 22, 22, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];
const PST_KNIGHT = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];
const PST_BISHOP = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];
const PST_ROOK = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -99999 : 99999;
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      let val = PIECE_VALUES[cell.type] || 0;
      const idx = cell.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      if (cell.type === 'p') val += PST_PAWN[idx];
      else if (cell.type === 'n') val += PST_KNIGHT[idx];
      else if (cell.type === 'b') val += PST_BISHOP[idx];
      else if (cell.type === 'r') val += PST_ROOK[idx];
      else if (cell.type === 'q') {
        const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
        val += (7 - centerDist) * 3;
      }
      score += cell.color === 'w' ? val : -val;
    }
  }
  return score;
}

function moveOrderScore(m: Move): number {
  let s = 0;
  if (m.captured) s += (PIECE_VALUES[m.captured] || 100) * 10 - (PIECE_VALUES[m.piece] || 100);
  if (m.promotion) s += 800;
  if (m.san.includes('+')) s += 50;
  return s;
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  if (depth === 0 || chess.isGameOver()) return evaluateBoard(chess);
  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a));

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

function computeFallbackMove(fen: string, difficulty: AIDifficulty): string | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  const cfg = DIFFICULTY_CONFIG[difficulty];
  const isMax = chess.turn() === 'w';
  const scored: { move: Move; score: number }[] = [];

  for (const m of moves) {
    chess.move(m);
    const score = minimax(chess, cfg.fallbackDepth - 1, -Infinity, Infinity, !isMax);
    chess.undo();
    scored.push({ move: m, score });
  }

  scored.sort((a, b) => (isMax ? b.score - a.score : a.score - b.score));
  let chosen = scored[0];
  if (cfg.blunderRate > 0 && Math.random() < cfg.blunderRate && scored.length > 2) {
    const maxRank = Math.min(scored.length - 1, difficulty === 'beginner' ? 6 : 3);
    const pick = 1 + Math.floor(Math.random() * maxRank);
    chosen = scored[pick];
  }

  return `${chosen.move.from}${chosen.move.to}${chosen.move.promotion || ''}`;
}

class StockfishEngineService {
  private worker: Worker | null = null;
  private readyPromise: Promise<boolean> | null = null;
  private activeResolve: ((uci: string | null) => void) | null = null;
  private pendingTimeout: number | null = null;
  private readyWaiters: (() => void)[] = [];

  private ensureWorker(): Promise<Worker | null> {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      return Promise.resolve(null);
    }
    if (this.worker && this.readyPromise) {
      return this.readyPromise.then((ok) => (ok ? this.worker : null));
    }

    try {
      const worker = new Worker('/stockfish/stockfish.js');
      this.worker = worker;

      this.readyPromise = new Promise<boolean>((resolve) => {
        let settled = false;
        const failTimer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve(false);
          }
        }, 4000);

        worker.onmessage = (event) => {
          const line = typeof event.data === 'string' ? event.data : '';
          if (line === 'readyok') {
            if (!settled) {
              settled = true;
              window.clearTimeout(failTimer);
              resolve(true);
            }
            const waiters = [...this.readyWaiters];
            this.readyWaiters = [];
            waiters.forEach((fn) => fn());
          }
          if (line.startsWith('bestmove')) {
            const parts = line.split(' ');
            const move = parts[1];
            if (this.pendingTimeout) {
              window.clearTimeout(this.pendingTimeout);
              this.pendingTimeout = null;
            }
            const r = this.activeResolve;
            this.activeResolve = null;
            if (r) r(move && move !== '(none)' ? move : null);
          }
        };

        worker.onerror = () => {
          this.worker = null;
          this.readyPromise = null;
          if (!settled) {
            settled = true;
            window.clearTimeout(failTimer);
            resolve(false);
          }
        };

        worker.postMessage('uci');
        worker.postMessage('isready');
      });

      return this.readyPromise.then((ok) => (ok ? this.worker : null));
    } catch {
      return Promise.resolve(null);
    }
  }

  private waitReady(worker: Worker, timeoutMs = 1500): Promise<void> {
    return new Promise((resolve) => {
      let done = false;
      const timer = window.setTimeout(() => {
        if (!done) {
          done = true;
          resolve();
        }
      }, timeoutMs);
      this.readyWaiters.push(() => {
        if (!done) {
          done = true;
          window.clearTimeout(timer);
          resolve();
        }
      });
      worker.postMessage('isready');
    });
  }

  async getBestMove(
    fen: string,
    difficulty: AIDifficulty
  ): Promise<{ uci: string; engine: 'stockfish' | 'minimax' } | null> {
    const cfg = DIFFICULTY_CONFIG[difficulty];
    const startTime = Date.now();
    const worker = await this.ensureWorker();

    let result: { uci: string; engine: 'stockfish' | 'minimax' } | null = null;

    if (worker) {
      worker.postMessage('stop');
      worker.postMessage(`setoption name Skill Level value ${cfg.skillLevel}`);
      worker.postMessage(`setoption name Skill Level Maximum Error value ${cfg.maxError}`);
      worker.postMessage(`setoption name Skill Level Probability value ${cfg.probability}`);
      await this.waitReady(worker);

      const stockfishMove = await new Promise<string | null>((resolve) => {
        if (this.activeResolve) this.activeResolve(null);
        this.activeResolve = resolve;
        this.pendingTimeout = window.setTimeout(() => {
          this.activeResolve = null;
          resolve(null);
        }, cfg.moveTimeMs + 2500);

        worker.postMessage(`position fen ${fen}`);
        worker.postMessage(`go depth ${cfg.depth} movetime ${cfg.moveTimeMs}`);
      });

      if (stockfishMove) {
        result = { uci: stockfishMove, engine: 'stockfish' };
      }
    }

    if (!result) {
      const fallback = computeFallbackMove(fen, difficulty);
      if (fallback) result = { uci: fallback, engine: 'minimax' };
    }

    // Ensure smooth, natural pacing so the user can follow the bot's move visually
    const elapsed = Date.now() - startTime;
    if (elapsed < cfg.minThinkMs) {
      await new Promise((r) => window.setTimeout(r, cfg.minThinkMs - elapsed));
    }

    return result;
  }

  async getHint(fen: string): Promise<{ from: string; to: string } | null> {
    const res = await this.getBestMove(fen, 'hard');
    if (!res || res.uci.length < 4) return null;
    return { from: res.uci.slice(0, 2), to: res.uci.slice(2, 4) };
  }

  dispose() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.readyPromise = null;
    }
  }
}

export const stockfishEngine = new StockfishEngineService();
