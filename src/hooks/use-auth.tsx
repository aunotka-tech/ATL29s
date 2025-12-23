"use client";

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { User } from '@/lib/types';
import { Loader2 } from 'lucide-react';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => void;
  login: (userData: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const userJson = localStorage.getItem('user');
      if (userJson) {
        setUser(JSON.parse(userJson));
      }
    } catch (e) {
      console.error("Could not parse user from local storage", e);
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (userData: User) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, logout, login }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export function ProtectRoute({ children, role }: { children: ReactNode; role: User['role'] | User['role'][] }) {
    const { user, loading } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    const allowedRoles = Array.isArray(role) ? role : [role];

    useEffect(() => {
        if (loading) {
            return; // Wait until loading is finished
        }

        if (!user) {
            // If no user, redirect to login
            router.replace(`/login?redirect=${pathname}`);
            return;
        }

        if (!allowedRoles.includes(user.role)) {
            // If user's role is not allowed, redirect to their default page
            if (user.role === 'водитель') {
                router.replace('/driver/dashboard');
            } else if (user.role === 'оператор' || user.role === 'администратор') {
                router.replace('/admin/dashboard');
            } else {
                // Fallback for any other case
                router.replace('/login');
            }
        }
    }, [user, loading, router, pathname, allowedRoles]);

    // Render loading spinner or nothing while checking auth
    if (loading || !user || !allowedRoles.includes(user.role)) {
        return (
            <div className="flex h-screen w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    // If everything is fine, render the children
    return <>{children}</>;
}
