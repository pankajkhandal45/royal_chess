import { Router } from 'express';
import passport from 'passport';
import {
  register,
  login,
  logout,
  me,
  authStatus,
  forgotPassword,
  resetPassword,
  changePassword,
  googleCallback,
} from '../controllers/authController';
import { requireAuth } from '../middleware/auth';
import { isGoogleOAuthConfigured } from '../config/env';

const router = Router();

router.get('/status', authStatus);
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/change-password', requireAuth, changePassword);

router.get('/google', (req, res, next) => {
  if (!isGoogleOAuthConfigured) {
    res.status(501).json({
      error: 'Google OAuth is not configured on this server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.',
    });
    return;
  }
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  if (!isGoogleOAuthConfigured) {
    res.status(501).json({ error: 'Google OAuth not configured.' });
    return;
  }
  passport.authenticate('google', { session: false, failureRedirect: '/login?error=google' })(
    req,
    res,
    () => googleCallback(req, res)
  );
});

export default router;
