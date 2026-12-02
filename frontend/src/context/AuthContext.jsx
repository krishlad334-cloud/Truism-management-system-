import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  apiClient,
  setAccessToken,
  setUnauthorizedHandler,
} from '../services/api';
import { AuthContext } from './authContextObject';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const login = useCallback(async ({ email, password }) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const { user: loggedUser, token: jwtToken } = res.data.data;
    setAccessToken(jwtToken);
    setToken(jwtToken);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const register = useCallback(async ({ name, email, password, phone }) => {
    const payload = { name, email, password };
    if (phone && phone.trim()) {
      payload.phone = phone.trim();
    }
    const res = await apiClient.post('/auth/register', payload);
    const { user: registeredUser, token: jwtToken } = res.data.data;
    setAccessToken(jwtToken);
    setToken(jwtToken);
    setUser(registeredUser);
    return registeredUser;
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await apiClient.get('/auth/me');
    const fetchedUser = res.data.data.user;
    setUser(fetchedUser);
    return fetchedUser;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isCustomer: user?.role === 'customer',
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      refreshProfile,
      setUser,
    }),
    [token, user, login, register, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
