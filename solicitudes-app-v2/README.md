# Sistema de Solicitudes (Retiro / Entrega / Inventario)

Servidor Express con Mongoose, estructurado en MVC (routes / controllers / models),
con login de administrador y exportación a Excel.

## Estructura

```
server.js
config/db.js                          -> conexión a MongoDB
middleware/authMiddleware.js          -> protege rutas (páginas y API)
middleware/rateLimiter.js             -> límite de envíos por IP
models/Solicitud.js                   -> esquema único para los 3 tipos
controllers/solicitudesController.js  -> crear, listar, sugerencias, exportar
controllers/authController.js         -> login, logout, estado de sesión
routes/solicitudesRoutes.js
routes/authRoutes.js
scripts/generarHashPassword.js        -> genera el hash de tu contraseña de admin
public/
  index.html         -> formulario público (con pestañas y sellos)
  admin.html         -> panel: contadores, búsqueda, filtros, paginación
  login.html         -> login del panel admin
  css/styles.css     -> paleta marrón suave / blanco compartida
  js/form.js
  js/admin.js
  js/login.js
```

## Endpoints

| Método | Ruta                          | Acceso   | Descripción                              |
|--------|-------------------------------|----------|--------------------------------------------|
| POST   | /api/solicitudes              | Público  | Crea una solicitud (máx. 10 cada 5 min/IP) |
| GET    | /api/solicitudes              | Admin    | Lista con filtros, búsqueda y paginación   |
| GET    | /api/solicitudes/sugerencias  | Público  | Valores usados de área/cargo (autocompletar) |
| GET    | /api/solicitudes/exportar     | Admin    | Descarga el Excel (respeta filtros activos) |
| POST   | /api/auth/login               | Público  | Inicia sesión                              |
| POST   | /api/auth/logout              | Admin    | Cierra sesión                              |
| GET    | /api/auth/estado              | -        | Indica si hay sesión activa                |

## 1. Instalación

```bash
npm install
cp .env.example .env
```

Edita `.env`:
1. `MONGODB_URI` → tu cadena de conexión real de MongoDB Atlas.
2. `SESSION_SECRET` → una cadena aleatoria larga (ver comentario en el archivo).
3. `ADMIN_USER` → el usuario con el que entrarás al panel.
4. `ADMIN_PASSWORD_HASH` → genera el hash con:
   ```bash
   npm run generar-hash -- tu-contraseña-elegida
   ```
   y pega el resultado en el `.env`.

**IMPORTANTE — seguridad:** el `.env` ya está en `.gitignore`. Nunca lo
subas a GitHub. Si reutilizas una URI de Mongo que ya se expuso antes
en algún commit, rótala en Atlas antes de usarla aquí.

## 2. Ejecutar

```bash
npm start        # producción
npm run dev       # con auto-reload al guardar cambios
```

- `http://localhost:3000` → formulario público (Retiro / Entrega / Inventario)
- `http://localhost:3000/login.html` → login del admin
- `http://localhost:3000/admin.html` → panel (pide sesión iniciada)

## Funciones incluidas

**Formulario público**
- Validación en tiempo real (bordes rojos + mensajes bajo cada campo)
- Formato de correo validado en el formulario de Inventario
- Spinner de carga en el botón mientras se envía
- Mensaje de confirmación animado
- Recuerda el último Piso/Área usados (localStorage), para no repetirlos
- Autocompletado de Área y Cargo según valores ya registrados

**Panel de administración**
- Login básico usuario/contraseña (contraseña guardada como hash, nunca en texto plano)
- Contadores por tipo (Retiro / Entrega / Inventario)
- Búsqueda por nombre
- Filtro por rango de fechas
- Paginación (20 solicitudes por página)
- Exportar a Excel respetando los filtros activos, o todo si no hay filtros
- Botón de cerrar sesión

**Seguridad**
- Rate limiting: máximo 10 envíos por IP cada 5 minutos en el formulario público
- Rutas de lectura (`GET /api/solicitudes`, `/exportar`) protegidas por sesión
- `/admin.html` redirige a `/login.html` si no hay sesión iniciada

## Notas de arquitectura

- Un solo modelo (`Solicitud`) cubre los 3 tipos; el campo `tipo` determina
  qué campos son obligatorios y en qué hoja del Excel termina cada registro.
- `construirFiltro()` en el controlador arma el mismo objeto de filtro de
  Mongo tanto para listar como para exportar, así ambos endpoints siempre
  ven exactamente los mismos datos.
- La sesión se guarda en memoria del servidor (vía `express-session`). Para
  producción con múltiples instancias del servidor, se recomendaría un
  store externo (ej. `connect-mongo`), pero para uso básico esto es suficiente.
