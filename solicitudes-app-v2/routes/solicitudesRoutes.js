import { Router } from "express";
import {
  crearSolicitud,
  listarSolicitudes,
  obtenerSugerencias,
  exportarExcel,
} from "../controllers/solicitudesController.js";
import { requireAuthApi } from "../middleware/authMiddleware.js";
import { limitarCreacionSolicitudes } from "../middleware/rateLimiter.js";

const router = Router();

// Rutas específicas van ANTES que las genéricas para que Express
// no intente confundirlas con parámetros.
router.get("/exportar", requireAuthApi, exportarExcel);
router.get("/sugerencias", obtenerSugerencias); // pública: la usa el propio formulario

router.post("/", limitarCreacionSolicitudes, crearSolicitud); // pública: la llena el personal
router.get("/", requireAuthApi, listarSolicitudes); // protegida: solo el admin ve los datos

export default router;
