import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('stockwise_token');
    const saved = localStorage.getItem('stockwise_user');
    if (token && saved) {
      try {
        setUser(JSON.parse(saved));
        authAPI.me()
          .then((res) => {
            setUser(res.data.user);
            localStorage.setItem('stockwise_user', JSON.stringify(res.data.user));
          })
          .catch(() => {
            localStorage.removeItem('stockwise_token');
            localStorage.removeItem('stockwise_user');
            setUser(null);
          })
          .finally(() => setLoading(false));
      } catch {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password, storeType) => {
    const res = await authAPI.login({ email, password, storeType });
    localStorage.setItem('stockwise_token', res.data.token);
    localStorage.setItem('stockwise_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    localStorage.setItem('stockwise_token', res.data.token);
    localStorage.setItem('stockwise_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('stockwise_token');
    localStorage.removeItem('stockwise_user');
    localStorage.removeItem('stockwise_store');
    localStorage.removeItem('stockwise_store_info');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
