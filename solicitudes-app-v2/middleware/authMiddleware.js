// Protege endpoints de la API: si no hay sesión, responde 401 en JSON
// (el frontend decide qué hacer, ej. redirigir a /login.html)
export function requireAuthApi(req, res, next) {
  if (req.session?.autenticado) {
    return next();
  }
  return res.status(401).json({ error: "No autorizado. Inicia sesión." });
}

// Protege páginas HTML: si no hay sesión, redirige directo a /login.html
export function requireAuthPage(req, res, next) {
  if (req.session?.autenticado) {
    return next();
  }
  return res.redirect("/login.html");
}
