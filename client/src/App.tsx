import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NavigationGuardProvider } from './context/NavigationGuardContext';
import { RoyalToast } from './components/RoyalChrome';
import { PWAPrompt } from './components/PWAPrompt';
import { SplashScreen } from './pages/SplashScreen';
import { MainMenuPage } from './pages/MainMenuPage';
import { ComputerGamePage } from './pages/ComputerGamePage';
import { TwoPlayerGamePage } from './pages/TwoPlayerGamePage';
import { OnlineGamePage } from './pages/OnlineGamePage';
import { ShopPage } from './pages/ShopPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { TournamentPage } from './pages/TournamentPage';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import {
  GameHistoryPage,
  AchievementsPage,
  AboutPage,
} from './pages/HistoryAchievementsPages';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { royalAudio } from './utils/audio';

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem('shatranj_splash_seen')
  );

  const handleEnter = () => {
    royalAudio.click();
    sessionStorage.setItem('shatranj_splash_seen', '1');
    setShowSplash(false);
  };

  return (
    <AuthProvider>
      <BrowserRouter>
        <NavigationGuardProvider>
          <RoyalToast />
          <PWAPrompt />
          {showSplash ? (
            <SplashScreen onEnter={handleEnter} />
          ) : (
            <Routes>
              <Route path="/" element={<MainMenuPage />} />
              <Route path="/online" element={<OnlineGamePage />} />
              <Route path="/computer" element={<ComputerGamePage />} />
              <Route path="/two-player" element={<TwoPlayerGamePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/tournaments" element={<TournamentPage />} />
              <Route path="/history" element={<GameHistoryPage />} />
              <Route path="/achievements" element={<AchievementsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/admin" element={<AdminPanelPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
        </NavigationGuardProvider>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
