import { useAuth } from '../features/auth/useAuth';
import { LoginPage } from '../features/auth/LoginPage';
import { Dashboard } from '../layout/Dashboard';

export default function App() {
  const { state, signIn, signOut } = useAuth();
  if (state.loading) return <div className="empty">กำลังเชื่อมต่อ…</div>;
  if (!state.meta) return <LoginPage state={state} onLogin={signIn} />;
  return <Dashboard initial={state.meta} onLogout={signOut} />;
}
