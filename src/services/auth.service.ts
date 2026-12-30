import { http } from '../core/http';
export const authService = {
  login: http.login,
  logout: http.logout,
  onSessionExpired: http.onUnauthorized,
  session: async () => {
    await http.get('session');
    await http.prepareLogout();
  },
};
