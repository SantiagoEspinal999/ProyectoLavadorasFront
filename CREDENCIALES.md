# Credenciales de acceso

## 👤 Administrador
- **Email:** admin@lavadoras.com
- **Contraseña:** Admin2024#
- **Accede a:** `/admin` — Panel con CRUD de servicios y técnicos, y gestión de reservas

## 🔧 Técnicos
Los técnicos se crean en el **Panel Admin** → pestaña Técnicos.

**Importante (login):** la contraseña se guarda en el navegador (`localStorage`) para el login, y los demás datos en Spring Boot. Al crear un técnico debes definir contraseña; con eso podrá entrar en `/login`.

Si un técnico ya existía en la BD pero no puede iniciar sesión: **edítalo en el admin**, escribe una contraseña nueva y guarda.

Campos en BD: `nombre`, `email`, `telefono`, `descripcion` (en el formulario: "Descripción / Especialidad").

## 👥 Usuarios normales
Se registran desde `/register` y acceden a `/dashboard` con su historial de reservas.

---

## 🚀 Instalación

```bash
npm install
npm run dev
```
