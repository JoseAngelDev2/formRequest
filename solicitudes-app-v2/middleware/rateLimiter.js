import rateLimit from "express-rate-limit";

// Máximo 10 solicitudes por IP cada 5 minutos. Es generoso para
// uso legítimo (una persona llenando su formulario) pero frena
// envíos automatizados o dobles clics accidentales en cadena.
export const limitarCreacionSolicitudes = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  message: { error: "Demasiadas solicitudes enviadas. Intenta de nuevo en unos minutos." },
  standardHeaders: true,
  legacyHeaders: false,
});
