import { useState, useEffect } from 'react';
import { authService } from '../../services/auth.service';
import { websitesService } from '../../services/websites.service';
import { ApiError, messageOf } from '../../core/http';
import type { SitesPage } from '../../services/types';
export interface LoginState {
  loading?: boolean;
  meta?: SitesPage;
  busy?: boolean;
  login?: boolean;
  error?: string;
}
export function useAuth() {
  const [state, setState] = useState<LoginState>({ loading: true });
  async function signIn(password?: string) {
    setState((s) => ({ ...s, busy: true, error: '' }));
    return connect(password);
  }
  async function connect(password?: string) {
    try {
      if (password !== undefined) await authService.login(password);
      await authService.session();
      const meta = await websitesService.list();
      setState({ meta });
    } catch (e) {
      const unauthorized = e instanceof ApiError && e.status === 401;
      setState({
        login: unauthorized || password !== undefined,
        error: unauthorized && password === undefined ? '' : messageOf(e),
      });
    }
  }
  useEffect(() => {
    const unsubscribe = authService.onSessionExpired(() =>
      setState({ login: true, error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง' }),
    );
    void connect();
    return unsubscribe;
  }, []);
  async function signOut() {
    setState({ loading: true });
    try {
      await authService.logout();
      setState({ login: true });
    } catch {
      setState({ login: true, error: 'ยังยืนยันการออกจากระบบบนเซิร์ฟเวอร์ไม่ได้ กรุณาปิดเบราว์เซอร์' });
    }
  }
  return { state, signIn, signOut };
}
