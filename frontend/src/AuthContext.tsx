import React, { createContext, useContext, useState } from 'react';
import { AuthUser } from './types';

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const token = localStorage.getItem('nc_token');
    const email = localStorage.getItem('nc_email');
    if (token && email) return { token, email };
    return null;
  });

  const login = (email: string, token: string) => {
    localStorage.setItem('nc_token', token);
    localStorage.setItem('nc_email', email);
    setUser({ email, token });
  };

  const logout = () => {
    localStorage.removeItem('nc_token');
    localStorage.removeItem('nc_email');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
