const tabs = document.querySelectorAll(".tab-btn");
const formularios = document.querySelectorAll(".form-tipo");
const CLAVE_LOCALSTORAGE = "ultimoPisoArea";

// ============================================
// Cambiar de pestaña
// ============================================
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const tipo = tab.dataset.tipo;
    tabs.forEach((t) => t.classList.remove("activo"));
    tab.classList.add("activo");
    formularios.forEach((form) => {
      form.classList.toggle("activo", form.dataset.tipo === tipo);
    });
  });
});

// ============================================
// Autocompletado: traemos área/cargo ya usados
// ============================================
async function cargarSugerencias(campo, idDatalist) {
  try {
    const respuesta = await fetch(`/api/solicitudes/sugerencias?campo=${campo}`);
    if (!respuesta.ok) return;
    const valores = await respuesta.json();
    const datalist = document.getElementById(idDatalist);
    datalist.innerHTML = valores.map((v) => `<option value="${v}"></option>`).join("");
  } catch {
    // Si falla, simplemente no hay sugerencias; no es crítico para el formulario.
  }
}
cargarSugerencias("area", "lista-area");
cargarSugerencias("cargo", "lista-cargo");

// ============================================
// Recordar el último Piso/Área usados (localStorage)
// ============================================
function precargarUltimoPisoArea() {
  const guardado = JSON.parse(localStorage.getItem(CLAVE_LOCALSTORAGE) || "{}");
  if (!guardado.piso && !guardado.area) return;

  formularios.forEach((form) => {
    const inputPiso = form.querySelector('[name="piso"]');
    const inputArea = form.querySelector('[name="area"]');
    if (guardado.piso) inputPiso.value = guardado.piso;
    if (guardado.area) inputArea.value = guardado.area;
  });
}
precargarUltimoPisoArea();

function guardarUltimoPisoArea(piso, area) {
  localStorage.setItem(CLAVE_LOCALSTORAGE, JSON.stringify({ piso, area }));
}

// ============================================
// Validación en tiempo real
// ============================================
function validarCampo(input) {
  const errorTexto = input.nextElementSibling;
  let esValido = input.checkValidity();

  // Regla extra: formato de correo (además de la validación nativa type="email")
  if (input.type === "email" && input.value.trim()) {
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    esValido = esValido && regexCorreo.test(input.value.trim());
  }

  input.classList.toggle("campo-error", !esValido);
  if (errorTexto?.classList.contains("error-texto")) {
    errorTexto.classList.toggle("visible", !esValido);
  }
  return esValido;
}

formularios.forEach((form) => {
  form.querySelectorAll("input").forEach((input) => {
    input.addEventListener("blur", () => validarCampo(input));
    input.addEventListener("input", () => {
      if (input.classList.contains("campo-error")) validarCampo(input);
    });
  });
});

// ============================================
// Envío de cada formulario
// ============================================
formularios.forEach((form) => {
  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const inputs = [...form.querySelectorAll("input")];
    const todosValidos = inputs.map(validarCampo).every(Boolean);
    if (!todosValidos) return;

    const boton = form.querySelector("button.btn-primario");
    const mensaje = form.querySelector(".mensaje");
    const tipo = form.dataset.tipo;

    const formData = new FormData(form);
    const datos = { tipo };
    for (const [campo, valor] of formData.entries()) {
      datos[campo] = valor.trim();
    }

    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span> Enviando...';
    mensaje.className = "mensaje";

    try {
      const respuesta = await fetch("/api/solicitudes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });

      const resultado = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(resultado.error || "Error al enviar la solicitud");
      }

      mensaje.textContent = "✅ Solicitud enviada correctamente";
      mensaje.className = "mensaje exito";

      guardarUltimoPisoArea(datos.piso, datos.area);

      const piso = datos.piso;
      const area = datos.area;
      form.reset();
      // Mantenemos piso/área precargados aunque se resetee el resto
      form.querySelector('[name="piso"]').value = piso;
      form.querySelector('[name="area"]').value = area;
      inputs.forEach((i) => i.classList.remove("campo-error"));
    } catch (error) {
      mensaje.textContent = error.message;
      mensaje.className = "mensaje error";
    } finally {
      boton.disabled = false;
      boton.textContent = "Enviar solicitud";
    }
  });
});
