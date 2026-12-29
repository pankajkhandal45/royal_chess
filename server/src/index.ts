import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import passport from 'passport';
import { Server as SocketServer } from 'socket.io';
import { env } from './config/env';
import { connectDB } from './config/db';
import { configurePassport } from './config/passport';
import { seedCatalog } from './chess/seedData';
import { ensureAdminAccount } from './chess/seedAdmin';
import { initializeSockets } from './sockets';

import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import gameRoutes from './routes/gameRoutes';
import shopRoutes from './routes/shopRoutes';
import leaderboardRoutes from './routes/leaderboardRoutes';
import tournamentRoutes from './routes/tournamentRoutes';
import adminRoutes from './routes/adminRoutes';

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);
  const isProd = env.nodeEnv === 'production';
  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (isProd) {
    app.set('trust proxy', 1);
  }

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const clean = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes(clean)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(
    session({
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
      },
    })
  );

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 240,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  configurePassport();
  app.use(passport.initialize());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'SHATRANJ Royal Chess API' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/games', gameRoutes);
  app.use('/api/shop', shopRoutes);
  app.use('/api/leaderboard', leaderboardRoutes);
  app.use('/api/tournaments', tournamentRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[Server] Unhandled error:', err);
    res.status(500).json({ error: 'Internal royal server error.' });
  });

  const io = new SocketServer(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });
  initializeSockets(io);

  await connectDB();
  await seedCatalog();
  await ensureAdminAccount();

  server.listen(env.port, () => {
    console.log(`[SHATRANJ] Royal server running at http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[SHATRANJ] Failed to start server:', err.message);
  process.exit(1);
});
