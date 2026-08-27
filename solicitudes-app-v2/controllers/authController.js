import bcrypt from "bcryptjs";

// POST /api/auth/login
export async function login(req, res) {
  const { usuario, password } = req.body;

  if (!usuario || !password) {
    return res.status(400).json({ error: "Usuario y contraseña son requeridos" });
  }

  const usuarioValido = usuario === process.env.ADMIN_USER;
  const passwordValida =
    usuarioValido &&
    (await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH));

  if (!usuarioValido || !passwordValida) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  // Guardamos el estado de sesión en el propio request.session
  // (express-session ya se encarga de la cookie y del storage).
  req.session.autenticado = true;
  req.session.usuario = usuario;

  return res.status(200).json({ mensaje: "Sesión iniciada" });
}

// POST /api/auth/logout
export function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({ error: "No se pudo cerrar sesión" });
    }
    res.clearCookie("connect.sid");
    return res.status(200).json({ mensaje: "Sesión cerrada" });
  });
}

// GET /api/auth/estado -> para que el frontend sepa si ya está logueado
export function estado(req, res) {
  return res.status(200).json({
    autenticado: Boolean(req.session?.autenticado),
    usuario: req.session?.usuario || null,
  });
}
