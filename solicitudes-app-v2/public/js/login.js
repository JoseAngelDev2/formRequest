const form = document.getElementById("form-login");

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const boton = form.querySelector("button");
  const mensaje = form.querySelector(".mensaje");
  const usuario = document.getElementById("usuario").value.trim();
  const password = document.getElementById("password").value;

  boton.disabled = true;
  boton.innerHTML = '<span class="spinner"></span> Entrando...';
  mensaje.className = "mensaje";

  try {
    const respuesta = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, password }),
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.error || "No se pudo iniciar sesión");
    }

    window.location.href = "/admin.html";
  } catch (error) {
    mensaje.textContent = error.message;
    mensaje.className = "mensaje error";
    boton.disabled = false;
    boton.textContent = "Entrar";
  }
});
