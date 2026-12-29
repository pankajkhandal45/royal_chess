import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { env, isGoogleOAuthConfigured } from './env';
import { User } from '../models/User';

export function configurePassport(): void {
  passport.serializeUser((user: any, done) => done(null, user._id?.toString() || user.id));
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (err) {
      done(err, null);
    }
  });

  if (isGoogleOAuthConfigured) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: env.googleClientId,
          clientSecret: env.googleClientSecret,
          callbackURL: env.googleCallbackUrl,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value?.toLowerCase();
            if (!email) {
              return done(new Error('Google account has no email address.'), undefined);
            }
            let user = await User.findOne({ $or: [{ googleId: profile.id }, { email }] });
            if (!user) {
              const baseName = (profile.displayName || email.split('@')[0])
                .replace(/[^a-zA-Z0-9_]/g, '')
                .slice(0, 18) || 'RoyalPlayer';
              let username = baseName;
              let suffix = 1;
              while (await User.exists({ username })) {
                username = `${baseName.slice(0, 16)}${suffix++}`;
              }
              user = await User.create({
                username,
                email,
                googleId: profile.id,
                avatar: 'maharaja',
              });
            } else if (!user.googleId) {
              user.googleId = profile.id;
              await user.save();
            }
            done(null, user);
          } catch (err) {
            done(err as Error, undefined);
          }
        }
      )
    );
    console.log('[Auth] Google OAuth strategy enabled.');
  } else {
    console.log('[Auth] Google OAuth not configured (set GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in .env).');
  }
}
