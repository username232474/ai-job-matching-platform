'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    let data: any = {};
    try {
      data = await response.json();
    } catch {
      throw new Error(`Server error (${response.status}). Please try again.`);
    }

    if (!response.ok) {
      throw new Error(data.error || `Login failed (${response.status})`);
    }

    setUser(data.user);

    // mustChangePassword takes priority (admin-created employer accounts)
    if (data.mustChangePassword) {
      router.push('/change-password');
      return;
    }

    // Email must be verified before accessing the app
    if (!data.emailVerified) {
      router.push('/verify-email');
      return;
    }

    // Role-based redirect after login
    const role = data.user?.role ?? '';
    if (role === 'admin') {
      router.push('/admin');
    } else if (role === 'employer') {
      router.push('/employer/dashboard');
    } else {
      router.push('/dashboard');
    }
  };

  const register = async (name: string, email: string, password: string, role: string) => {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role }),
    });

    let data: any = {};
    try {
      data = await response.json();
    } catch {
      throw new Error(`Server error (${response.status}). Please try again.`);
    }

    if (!response.ok) {
      throw new Error(data.error || `Registration failed (${response.status})`);
    }

    setUser(data.user);
    // Always send to verify-email page after registration.
    // The page handles the case where email doesn't arrive (resend button).
    router.push('/verify-email');
  };

  const logout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    // Hard redirect — bypasses all React router guards on protected pages
    // so they cannot race to redirect to /login before we reach home.
    window.location.replace('/');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
