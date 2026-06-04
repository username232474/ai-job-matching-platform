'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('Checking authentication...');
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          console.log('User found:', data.user);
          setUser(data.user);
        } else {
          console.log('No user found');
          setUser(null);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    console.log('Attempting login...');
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

    console.log('Login successful:', data.user);
    setUser(data.user);
    
    window.location.href = '/dashboard';
  };

  const register = async (name: string, email: string, password: string, role: string) => {
    console.log('Attempting registration...');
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
      console.error('Registration failed:', data);
      throw new Error(data.error || `Registration failed (${response.status})`);
    }

    console.log('Registration successful:', data.user);
    setUser(data.user);
    
    // Route new users through onboarding to collect AI training data
    window.location.href = '/onboarding';
  };

  const logout = async () => {
    console.log('Logging out...');
    await fetch('/api/logout', { method: 'POST' });
    setUser(null);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
