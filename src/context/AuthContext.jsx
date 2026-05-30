import { createContext, useState, useEffect } from 'react';
import { normalizeUserRole } from '../utils/serviceHelpers';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('usuarioActivoLavadoras');
    if (storedUser) {
      try {
        setUser(normalizeUserRole(JSON.parse(storedUser)));
      } catch (e) {
        console.error('Sesión inválida en localStorage:', e);
        localStorage.removeItem('usuarioActivoLavadoras');
      }
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    const normalized = normalizeUserRole(userData);
    setUser(normalized);
    localStorage.setItem('usuarioActivoLavadoras', JSON.stringify(normalized));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('usuarioActivoLavadoras');
  };

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: '#0D1117', color: 'rgba(255,255,255,0.6)' }}
      >
        Cargando...
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
