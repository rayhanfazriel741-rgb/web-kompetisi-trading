import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, testFirestoreConnection } from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EditorialLanding } from './components/EditorialLanding';
import { AuthGate } from './components/AuthGate';
import { MemberDashboard } from './components/MemberDashboard';
import type { DashboardTab } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [targetTab, setTargetTab] = useState<DashboardTab>('home');

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setView('landing');
      }
    });
    return unsub;
  }, []);

  const handleOpenAuth = (mode: 'login' | 'register', desiredTab?: DashboardTab) => {
    if (desiredTab) setTargetTab(desiredTab);
    setAuthModalMode(mode);
  };

  const handleEnterDashboard = (desiredTab?: DashboardTab) => {
    if (desiredTab) setTargetTab(desiredTab);
    if (user) {
      setView('dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      setAuthModalMode('login');
    }
  };

  const handleAuthSuccess = () => {
    setAuthModalMode(null);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        {authReady && user && view === 'dashboard' ? (
          <MemberDashboard
            user={user}
            initialTab={targetTab}
            onViewLanding={() => {
              setView('landing');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        ) : (
          <EditorialLanding
            onOpenAuth={handleOpenAuth}
            isAuthenticated={Boolean(user)}
            onEnterDashboard={handleEnterDashboard}
            userEmail={user?.email}
          />
        )}

        <AnimatePresence>
          {authModalMode && (
            <AuthGate
              initialMode={authModalMode}
              onClose={() => setAuthModalMode(null)}
              onSuccess={handleAuthSuccess}
            />
          )}
        </AnimatePresence>
      </MotionConfig>
    </ErrorBoundary>
  );
}
