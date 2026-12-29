import dotenv from 'dotenv';
dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shatranj',
  jwtSecret: process.env.JWT_SECRET || 'shatranj_royal_dev_secret_change_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  sessionSecret: process.env.SESSION_SECRET || 'shatranj_royal_session_secret_2026',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleCallbackUrl:
    process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || 'SHATRANJ Royal Chess <noreply@shatranj.game>',
  adminEmail: (process.env.ADMIN_EMAIL || '2004pankajkhandal@gmail.com').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '123456',
  adminUsername: process.env.ADMIN_USERNAME || 'RoyalAdmin',
};

export const isGoogleOAuthConfigured = Boolean(
  env.googleClientId && env.googleClientSecret
);
