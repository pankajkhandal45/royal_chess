# SHATRANJ — Play • Think • Win

A full-stack premium Indian traditional royal chess gaming platform built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, chess.js, Stockfish WASM, Node.js, Express, Socket.IO, MongoDB, Mongoose, and Passport.js.

## Features
- **Royal Indian Visual Identity**: Dark maroon, antique gold, ceremonial elephants banner, golden trophy victory modal, and extracted SHATRANJ artwork inspired by Mughal & Rajput architecture.
- **Complete Chess Rules (`chess.js`)**: Drag & drop, click-to-move, legal move dots/capture rings, castling, en passant, pawn promotion modal, checkmate/stalemate/draw detection, move history, captured pieces, flip board, and clocks.
- **Play vs Computer (`Stockfish WASM`)**: 6 difficulty tiers (Beginner → Grandmaster) powered by `stockfish.js` in a Web Worker with an alpha-beta minimax fallback if workers are blocked.
- **Online Multiplayer (`Socket.IO`)**: Private room codes, random matchmaking, server-authoritative move & clock validation, reconnection grace window, draw offers, resign, and rematch.
- **Local Two Player Mode**: Offline pass-and-play with custom player names and chess clocks.
- **Royal Shop (Coins, 10 Piece Sets & 10 Board Themes)**: Purely cosmetic live-previewed customization with persistent MongoDB balances and transaction history.
- **Leaderboard, Tournaments, Profile, Achievements & Settings**: Global/Friends/Weekly/Monthly rankings, Knockout/Round-Robin/Arena tournament brackets, daily royal reward tribute, sound/music controls (procedural Web Audio sitar ambience + SFX), and English/Hindi/Sanskrit labels.

## Setup Instructions

1. **Configure Environment Variables**:
   Copy `.env.example` to `server/.env` and update `MONGODB_URI`, `JWT_SECRET`, and `SESSION_SECRET`.
   Optional:
   - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` for Google OAuth sign-in.
   - `SMTP_*` variables for Forgot Password email delivery.

2. **Install Dependencies**:
   ```bash
   pnpm --dir server install
   pnpm --dir client install
   ```

3. **Start MongoDB**:
   Ensure MongoDB is running at `mongodb://127.0.0.1:27017/shatranj` (or update `MONGODB_URI`).

4. **Run Backend & Frontend**:
   ```bash
   pnpm --dir server dev   # Starts API + Socket.IO on http://localhost:5000 (auto-seeds shop & achievements)
   pnpm --dir client dev   # Starts Vite app on http://localhost:5173
   ```

5. **Production Build**:
   ```bash
   pnpm --dir server build
   pnpm --dir client build
   ```
