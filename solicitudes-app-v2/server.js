import express from "express";
import session from "express-session";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

import { connectDB } from "./config/db.js";
import solicitudesRoutes from "./routes/solicitudesRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import { requireAuthPage } from "./middleware/authMiddleware.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// --- Middlewares base ---
app.use(cors());
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 4, // 4 horas
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// --- Rutas de la API (deben ir antes que los estáticos protegidos) ---
app.use("/api/auth", authRoutes);
app.use("/api/solicitudes", solicitudesRoutes);

// --- Página protegida: se intercepta ANTES del middleware estático,
// para que nadie pueda pedir /admin.html directo y saltarse el login ---
app.get("/admin.html", requireAuthPage, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// --- Resto de archivos estáticos (formulario público, login, css, js) ---
app.use(express.static(path.join(__dirname, "public")));

// --- Arranque: primero conecta a la BD, luego levanta el servidor ---
const PORT = process.env.PORT || 3000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  });
});
