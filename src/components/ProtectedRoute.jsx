import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0D1117', color: '#fff' }}>
        Cargando panel...
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const role = user.role || 'user';

  if (requiredRole && role !== requiredRole) {
    if (role === 'admin') return <Navigate to="/admin" replace />;
    if (role === 'tecnico') return <Navigate to="/tecnico" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
