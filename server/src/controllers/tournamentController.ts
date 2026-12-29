import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { Tournament, TournamentParticipant, IBracketMatch } from '../models/Tournament';
import { Transaction } from '../models/Transaction';
import { User } from '../models/User';
import { checkAndAwardAchievements } from '../services/achievementService';

const createSchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().max(240).optional(),
  type: z.enum(['knockout', 'round-robin', 'arena']),
  entryFee: z.number().min(0).max(50000),
  playerLimit: z.number().min(2).max(32),
  timeControl: z.object({
    minutes: z.number().min(1).max(60),
    increment: z.number().min(0).max(30),
  }),
  startTime: z.string(),
});

function buildBracket(
  type: 'knockout' | 'round-robin' | 'arena',
  participants: { userId: any; username: string }[]
): IBracketMatch[] {
  const matches: IBracketMatch[] = [];
  if (type === 'knockout') {
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    let idx = 1;
    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i];
      const p2 = shuffled[i + 1];
      matches.push({
        matchId: `R1-M${idx++}`,
        round: 1,
        player1Id: p1.userId,
        player1Name: p1.username,
        player2Id: p2?.userId,
        player2Name: p2?.username,
        winnerId: p2 ? undefined : p1.userId,
        winnerName: p2 ? undefined : p1.username,
        status: p2 ? 'pending' : 'bye',
      });
    }
  } else if (type === 'round-robin') {
    let idx = 1;
    for (let i = 0; i < participants.length; i++) {
      for (let j = i + 1; j < participants.length; j++) {
        matches.push({
          matchId: `RR-${idx++}`,
          round: 1,
          player1Id: participants[i].userId,
          player1Name: participants[i].username,
          player2Id: participants[j].userId,
          player2Name: participants[j].username,
          status: 'pending',
        });
      }
    }
  } else {
    // Arena initial pairings
    let idx = 1;
    for (let i = 0; i < participants.length; i += 2) {
      if (participants[i + 1]) {
        matches.push({
          matchId: `AR-${idx++}`,
          round: 1,
          player1Id: participants[i].userId,
          player1Name: participants[i].username,
          player2Id: participants[i + 1].userId,
          player2Name: participants[i + 1].username,
          status: 'pending',
        });
      }
    }
  }
  return matches;
}

export async function listTournaments(_req: Request, res: Response): Promise<void> {
  const tournaments = await Tournament.find().sort({ createdAt: -1 }).limit(30).lean();
  res.json({ tournaments });
}

export async function getTournament(req: Request, res: Response): Promise<void> {
  const tournament = await Tournament.findById(req.params.id).lean();
  if (!tournament) {
    res.status(404).json({ error: 'Tournament not found.' });
    return;
  }
  res.json({ tournament });
}

export async function createTournament(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0].message });
      return;
    }

    const user = req.user!;
    const data = parsed.data;
    if (user.royalCoins < data.entryFee) {
      res.status(400).json({ error: 'Insufficient Royal Coins to cover the entry fee.' });
      return;
    }

    if (data.entryFee > 0) {
      user.royalCoins -= data.entryFee;
      await user.save();
      await Transaction.create({
        userId: user._id,
        type: 'tournament_entry',
        amount: -data.entryFee,
        balanceAfter: user.royalCoins,
        description: `Created & entered tournament: ${data.name}`,
      });
    }

    const prizePool = Math.max(300, data.entryFee * data.playerLimit);
    const tournament = await Tournament.create({
      name: data.name,
      description: data.description || 'A royal Indian chess championship.',
      type: data.type,
      entryFee: data.entryFee,
      prizePool,
      playerLimit: data.playerLimit,
      timeControl: data.timeControl,
      startTime: new Date(data.startTime),
      status: 'upcoming',
      creatorId: user._id,
      creatorName: user.username,
      participants: [
        {
          userId: user._id,
          username: user.username,
          avatar: user.avatar,
          elo: user.elo,
          score: 0,
          wins: 0,
          losses: 0,
          draws: 0,
        },
      ],
      rewards: {
        first: Math.round(prizePool * 0.6),
        second: Math.round(prizePool * 0.28),
        third: Math.round(prizePool * 0.12),
      },
    });

    await TournamentParticipant.create({
      tournamentId: tournament._id,
      userId: user._id,
    });

    await checkAndAwardAchievements(user, { joinedTournament: true });

    res.status(201).json({
      tournament,
      royalCoins: user.royalCoins,
      user: (user as any).toPublicProfile(),
    });
  } catch (err) {
    console.error('[Tournament] Create error:', err);
    res.status(500).json({ error: 'Failed to create tournament.' });
  }
}

export async function joinTournament(req: AuthRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found.' });
      return;
    }
    if (tournament.status !== 'upcoming') {
      res.status(400).json({ error: 'Registration for this tournament has closed.' });
      return;
    }
    if (tournament.participants.some((p) => p.userId.toString() === user._id.toString())) {
      res.status(409).json({ error: 'You are already registered in this tournament.' });
      return;
    }
    if (tournament.participants.length >= tournament.playerLimit) {
      res.status(400).json({ error: 'Tournament is already full.' });
      return;
    }
    if (user.royalCoins < tournament.entryFee) {
      res.status(400).json({ error: 'Insufficient Royal Coins for entry fee.' });
      return;
    }

    if (tournament.entryFee > 0) {
      user.royalCoins -= tournament.entryFee;
      await user.save();
      await Transaction.create({
        userId: user._id,
        type: 'tournament_entry',
        amount: -tournament.entryFee,
        balanceAfter: user.royalCoins,
        description: `Entered tournament: ${tournament.name}`,
      });
    }

    tournament.participants.push({
      userId: user._id as any,
      username: user.username,
      avatar: user.avatar,
      elo: user.elo,
      score: 0,
      wins: 0,
      losses: 0,
      draws: 0,
    });

    if (tournament.participants.length >= tournament.playerLimit) {
      tournament.status = 'active';
      tournament.bracket = buildBracket(tournament.type, tournament.participants);
    }

    await tournament.save();
    await TournamentParticipant.findOneAndUpdate(
      { tournamentId: tournament._id, userId: user._id },
      { tournamentId: tournament._id, userId: user._id },
      { upsert: true }
    );

    await checkAndAwardAchievements(user, { joinedTournament: true });

    res.json({
      tournament,
      royalCoins: user.royalCoins,
      user: (user as any).toPublicProfile(),
    });
  } catch (err) {
    console.error('[Tournament] Join error:', err);
    res.status(500).json({ error: 'Unable to join tournament.' });
  }
}

export async function startTournament(req: AuthRequest, res: Response): Promise<void> {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) {
    res.status(404).json({ error: 'Tournament not found.' });
    return;
  }
  if (tournament.creatorId.toString() !== req.user!._id.toString()) {
    res.status(403).json({ error: 'Only the tournament host can start it.' });
    return;
  }
  if (tournament.participants.length < 2) {
    res.status(400).json({ error: 'At least 2 players are required to begin.' });
    return;
  }
  if (tournament.status !== 'upcoming') {
    res.status(400).json({ error: 'Tournament already started.' });
    return;
  }

  tournament.status = 'active';
  tournament.bracket = buildBracket(tournament.type, tournament.participants);
  await tournament.save();

  res.json({ tournament });
}

export async function reportMatchResult(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { matchId, result } = req.body as { matchId: string; result: '1-0' | '0-1' | '1/2-1/2' };
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found.' });
      return;
    }

    const match = tournament.bracket.find((m) => m.matchId === matchId);
    if (!match || match.status === 'completed') {
      res.status(400).json({ error: 'Match not found or already completed.' });
      return;
    }

    const isHost = tournament.creatorId.toString() === req.user!._id.toString();
    const isPlayer =
      match.player1Id?.toString() === req.user!._id.toString() ||
      match.player2Id?.toString() === req.user!._id.toString();
    if (!isHost && !isPlayer) {
      res.status(403).json({ error: 'Not authorized to report this match.' });
      return;
    }

    match.result = result;
    match.status = 'completed';

    const p1 = tournament.participants.find((p) => p.userId.toString() === match.player1Id?.toString());
    const p2 = tournament.participants.find((p) => p.userId.toString() === match.player2Id?.toString());

    if (result === '1-0' && p1) {
      match.winnerId = p1.userId;
      match.winnerName = p1.username;
      p1.score += 1;
      p1.wins += 1;
      if (p2) p2.losses += 1;
    } else if (result === '0-1' && p2) {
      match.winnerId = p2.userId;
      match.winnerName = p2.username;
      p2.score += 1;
      p2.wins += 1;
      if (p1) p1.losses += 1;
    } else if (result === '1/2-1/2') {
      if (p1) {
        p1.score += 0.5;
        p1.draws += 1;
      }
      if (p2) {
        p2.score += 0.5;
        p2.draws += 1;
      }
    }

    // Check if current knockout round finished and advance
    if (tournament.type === 'knockout') {
      const currentRound = match.round;
      const roundMatches = tournament.bracket.filter((m) => m.round === currentRound);
      if (roundMatches.every((m) => m.status === 'completed' || m.status === 'bye')) {
        const winners = roundMatches
          .map((m) => ({ id: m.winnerId || m.player1Id, name: m.winnerName || m.player1Name }))
          .filter((w) => w.id);
        if (winners.length > 1) {
          let idx = 1;
          for (let i = 0; i < winners.length; i += 2) {
            const w1 = winners[i];
            const w2 = winners[i + 1];
            tournament.bracket.push({
              matchId: `R${currentRound + 1}-M${idx++}`,
              round: currentRound + 1,
              player1Id: w1.id,
              player1Name: w1.name,
              player2Id: w2?.id,
              player2Name: w2?.name,
              winnerId: w2 ? undefined : w1.id,
              winnerName: w2 ? undefined : w1.name,
              status: w2 ? 'pending' : 'bye',
            });
          }
        } else if (winners.length === 1) {
          tournament.status = 'completed';
          tournament.winnerId = winners[0].id;
          tournament.winnerName = winners[0].name;
        }
      }
    } else {
      const allDone = tournament.bracket.every((m) => m.status === 'completed' || m.status === 'bye');
      if (allDone) {
        const sorted = [...tournament.participants].sort((a, b) => b.score - a.score || b.elo - a.elo);
        tournament.status = 'completed';
        if (sorted[0]) {
          tournament.winnerId = sorted[0].userId;
          tournament.winnerName = sorted[0].username;
        }
      }
    }

    // Payout rewards if completed
    if (tournament.status === 'completed') {
      const sorted = [...tournament.participants].sort((a, b) => b.score - a.score || b.elo - a.elo);
      const prizes = [tournament.rewards.first, tournament.rewards.second, tournament.rewards.third];
      for (let i = 0; i < Math.min(3, sorted.length); i++) {
        const winner = await User.findById(sorted[i].userId);
        if (winner && prizes[i] > 0) {
          winner.royalCoins += prizes[i];
          await winner.save();
          await Transaction.create({
            userId: winner._id,
            type: 'tournament_prize',
            amount: prizes[i],
            balanceAfter: winner.royalCoins,
            description: `Tournament Place #${i + 1}: ${tournament.name}`,
          });
          if (i === 0) await checkAndAwardAchievements(winner, { wonTournament: true });
        }
      }
    }

    tournament.markModified('bracket');
    tournament.markModified('participants');
    await tournament.save();

    res.json({ tournament });
  } catch (err) {
    console.error('[Tournament] Report error:', err);
    res.status(500).json({ error: 'Unable to report match result.' });
  }
}
