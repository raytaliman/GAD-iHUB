import { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Login from './pages/Login';
import LandingPage from './pages/LandingPage';
import { useAuth } from './hooks/useAuth';

const pathToView = {
  '/dashboard': 'overview',
  '/registrations': 'demographics',
  '/visitors': 'visitors',
  '/evaluations': 'facility',
  '/suggestions': 'suggestions',
  '/form-management': 'form-management',
  '/generate-report': 'generate-report',
  '/users': 'users',
  '/system-logs': 'system-logs'
};

const viewToPath = {
  'overview': '/dashboard',
  'demographics': '/registrations',
  'visitors': '/visitors',
  'facility': '/evaluations',
  'suggestions': '/suggestions',
  'form-management': '/form-management',
  'generate-report': '/generate-report',
  'users': '/users',
  'system-logs': '/system-logs'
};

export default function App() {
  const { isAuthenticated, user, login, logout } = useAuth();
  const [period, setPeriod] = useState('This month');
  const [dateRange, setDateRange] = useState(() => {
    const now = new Date();
    const fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
    const toDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const fromStr = `${fromDate.getFullYear()}-${String(fromDate.getMonth() + 1).padStart(2, '0')}-01`;
    const toStr = `${toDate.getFullYear()}-${String(toDate.getMonth() + 1).padStart(2, '0')}-${String(toDate.getDate()).padStart(2, '0')}`;
    return { from: fromStr, to: toStr };
  });
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  const userLevel = (user?.userLevel || user?.user_level || '').toLowerCase();
  const isAssistant = userLevel === 'assistant';

  // Sync state with browser navigation
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Handle path redirections based on auth status and role permissions
  useEffect(() => {
    const validAdminPaths = Object.keys(pathToView);
    const publicPaths = ['/', '/feedback', '/registration'];
    const authPaths = ['/admin', '/login'];

    if (isAuthenticated) {
      // Role-based route guard: Assistants cannot access /users or /system-logs
      if (isAssistant && (currentPath === '/users' || currentPath === '/system-logs')) {
        let savedView = localStorage.getItem('csf-dashboard-active-view') || 'overview';
        if (savedView === 'users' || savedView === 'system-logs') {
          savedView = 'overview';
          localStorage.setItem('csf-dashboard-active-view', 'overview');
        }
        window.history.replaceState({}, '', '/dashboard');
        setCurrentPath('/dashboard');
        return;
      }

      if (authPaths.includes(currentPath) || !([...validAdminPaths, ...publicPaths].includes(currentPath))) {
        let savedView = localStorage.getItem('csf-dashboard-active-view') || 'overview';
        if (isAssistant && (savedView === 'users' || savedView === 'system-logs')) {
          savedView = 'overview';
          localStorage.setItem('csf-dashboard-active-view', 'overview');
        }
        const path = viewToPath[savedView] || '/dashboard';
        window.history.pushState({}, '', path);
        setCurrentPath(path);
      }
    } else {
      if (![...authPaths, ...publicPaths].includes(currentPath)) {
        window.history.pushState({}, '', '/');
        setCurrentPath('/');
      }
    }
  }, [isAuthenticated, isAssistant, currentPath]);

  const handlePeriodChange = (p) => {
    setPeriod(p);
    setDateRange(null);
  };

  const handleLogin = (userData) => {
    login(userData);
    const resolvedRole = (userData?.userLevel || userData?.user_level || '').toLowerCase();
    let savedView = localStorage.getItem('csf-dashboard-active-view') || 'overview';
    if (resolvedRole === 'assistant' && (savedView === 'users' || savedView === 'system-logs')) {
      savedView = 'overview';
      localStorage.setItem('csf-dashboard-active-view', 'overview');
    }
    const path = viewToPath[savedView] || '/dashboard';
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  const handleViewChange = (view) => {
    if (isAssistant && (view === 'users' || view === 'system-logs')) {
      return;
    }
    const path = viewToPath[view] || '/dashboard';
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    }
  };

  if (currentPath === '/' || currentPath === '/feedback' || currentPath === '/registration') {
    return <LandingPage />;
  }

  if (!isAuthenticated || currentPath === '/admin' || currentPath === '/login') {
    return <Login onLogin={handleLogin} />;
  }

  let activeView = pathToView[currentPath] || 'overview';
  if (isAssistant && (activeView === 'users' || activeView === 'system-logs')) {
    activeView = 'overview';
  }

  return (
    <Layout
      activeView={activeView}
      onViewChange={handleViewChange}
      period={period}
      onPeriodChange={handlePeriodChange}
      dateRange={dateRange}
      onDateRangeChange={setDateRange}
      subtitle="DOST Ilocos Region – Innovation Hub for GAD"
      onLogout={logout}
      user={user}
    />
  );
}
