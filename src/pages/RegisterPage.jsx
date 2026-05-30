import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { registerUser } from '../services/authService';

export default function RegisterPage() {
  const [formData, setFormData] = useState({ nombre: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio.';
    } else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(formData.nombre)) {
      newErrors.nombre = 'El nombre solo puede contener letras.';
    }
    if (!formData.email.trim()) newErrors.email = 'El correo es obligatorio.';
    if (!formData.password) {
      newErrors.password = 'La contraseña es obligatoria.';
    } else if (formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    try {
      const newUser = registerUser(formData);
      login(newUser);
      navigate('/dashboard');
    } catch (err) {
      setServerError(err.message);
    }
  };

  const inputClass = (field) =>
    `form-input ${errors[field] ? 'border-red-500 focus:border-red-500' : ''}`;

  return (
    <div className="min-h-screen hero-bg flex flex-col justify-center py-12 sm:px-6 lg:px-8" style={{ background: '#0D1117' }}>
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white font-display">
          Crear cuenta
        </h2>
        <p className="mt-2 text-center text-sm text-white/60">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium hover:text-white transition-colors" style={{ color: '#00C896' }}>
            Inicia sesión
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {serverError && (
              <div className="rounded-md p-4" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
                <p className="text-sm text-red-400">{serverError}</p>
              </div>
            )}

            <div>
              <label htmlFor="nombre" className="block text-sm font-medium text-white/70 mb-2">
                Nombre completo
              </label>
              <input id="nombre" name="nombre" type="text" required className={inputClass('nombre')}
                value={formData.nombre} onChange={handleChange} />
              {errors.nombre && <p className="text-red-400 text-xs mt-1">{errors.nombre}</p>}
              <p className="text-white/30 text-xs mt-1">Solo letras, sin números ni caracteres especiales</p>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-white/70 mb-2">
                Correo electrónico
              </label>
              <input id="email" name="email" type="email" required className={inputClass('email')}
                value={formData.email} onChange={handleChange} />
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white/70 mb-2">
                Contraseña
              </label>
              <input id="password" name="password" type="password" required className={inputClass('password')}
                value={formData.password} onChange={handleChange} />
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
            </div>

            <div className="flex items-center justify-between pt-1">
              <Link to="/" className="text-sm font-medium text-white/60 hover:text-white">
                ← Volver al inicio
              </Link>
            </div>

            <button type="submit" className="btn-primary w-full justify-center">
              Registrarse
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
