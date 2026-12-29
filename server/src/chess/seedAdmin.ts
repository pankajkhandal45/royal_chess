import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { env } from '../config/env';

export async function ensureAdminAccount(): Promise<void> {
  try {
    const existing = await User.findOne({ email: env.adminEmail });
    if (!existing) {
      let username = env.adminUsername;
      let suffix = 1;
      while (await User.exists({ username })) {
        username = `${env.adminUsername}_${suffix++}`;
      }
      const passwordHash = await bcrypt.hash(env.adminPassword, 10);
      await User.create({
        username,
        email: env.adminEmail,
        passwordHash,
        role: 'admin',
        title: 'Chakravartin Admin',
        avatar: 'maharaja',
        bio: 'Supreme administrator of the Shatranj Royal Court.',
        royalCoins: 50000,
        ownedPieces: ['royal-gold'],
        ownedBoardThemes: ['royal-wooden'],
      });
      console.log(`[Admin] Created royal admin account: ${env.adminEmail}`);
    } else if (existing.role !== 'admin') {
      existing.role = 'admin';
      existing.title = existing.title || 'Chakravartin Admin';
      await existing.save();
      console.log(`[Admin] Promoted existing account to admin: ${env.adminEmail}`);
    } else {
      console.log(`[Admin] Verified royal admin account: ${env.adminEmail}`);
    }
  } catch (err) {
    console.error('[Admin] Failed to ensure admin account:', err);
  }
}
