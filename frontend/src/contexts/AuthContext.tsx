import React, { createContext, useContext, useEffect, useState } from 'react';
import { API_BASE } from '../config';

interface User {
  id: string;
  email: string;
  role: 'ADMIN' | 'WARDEN' | 'STUDENT';
  student?: {
    id: string;
    name: string;
    hostel?: { name: string };
    room?: { number: string };
  };
  warden?: {
    id: string;
    name: string;
    hostel?: {
      id: string;
      name: string;
      location: string;
    };
  };
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUser(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async (token: string) => {
  try {
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      localStorage.removeItem('token');
      setUser(null);
      return;
    }

    const userData = await response.json();
    setUser(userData);
  } catch (error) {
    console.error('Error fetching user:', error);
    localStorage.removeItem('token');
    setUser(null);
  } finally {
    setLoading(false);
  }
};

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        let message = 'Login failed';
        try {
          const error = await response.json();
          message = error.error || message;
        } catch {
          message = (await response.text()) || message;
        }
        throw new Error(message);
      }

      const { token, user } = await response.json();

      localStorage.setItem('token', token);
      setUser(user);
    } catch (err) {
      console.error('Login error:', err);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};