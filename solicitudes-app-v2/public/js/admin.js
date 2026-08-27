const contenedor = document.getElementById("contenedor-tabla");
const botonesFiltroTipo = document.querySelectorAll("#filtros-tipo button");
const inputNombre = document.getElementById("filtro-nombre");
const inputDesde = document.getElementById("filtro-desde");
const inputHasta = document.getElementById("filtro-hasta");
const btnExportar = document.getElementById("btn-exportar");
const btnLogout = document.getElementById("btn-logout");
const contenedorContadores = document.getElementById("contadores");
const paginacionDiv = document.getElementById("paginacion");
const btnAnterior = document.getElementById("btn-anterior");
const btnSiguiente = document.getElementById("btn-siguiente");
const textoPagina = document.getElementById("texto-pagina");

const estadoFiltros = { tipo: "", nombre: "", desde: "", hasta: "", page: 1 };
let temporizadorBusqueda = null;

// ============================================
// Sesión: mostrar usuario, manejar logout
// ============================================
async function verificarSesion() {
  const respuesta = await fetch("/api/auth/estado");
  const datos = await respuesta.json();
  if (!datos.autenticado) {
    window.location.href = "/login.html";
    return;
  }
  document.getElementById("usuario-actual").textContent = `Sesión: ${datos.usuario}`;
}

btnLogout.addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/login.html";
});

// ============================================
// Construir query string a partir del estado de filtros
// ============================================
function construirQuery(incluirPaginacion = true) {
  const params = new URLSearchParams();
  if (estadoFiltros.tipo) params.set("tipo", estadoFiltros.tipo);
  if (estadoFiltros.nombre) params.set("nombre", estadoFiltros.nombre);
  if (estadoFiltros.desde) params.set("desde", estadoFiltros.desde);
  if (estadoFiltros.hasta) params.set("hasta", estadoFiltros.hasta);
  if (incluirPaginacion) params.set("page", estadoFiltros.page);
  return params.toString();
}

// ============================================
// Cargar solicitudes (tabla + contadores + paginación)
// ============================================
async function cargarSolicitudes() {
  contenedor.innerHTML = "<p class='vacio'>Cargando...</p>";

  const respuesta = await fetch(`/api/solicitudes?${construirQuery()}`);

  if (respuesta.status === 401) {
    window.location.href = "/login.html";
    return;
  }

  const resultado = await respuesta.json();

  if (!respuesta.ok) {
    contenedor.innerHTML = `<p class='vacio'>Error: ${resultado.error}</p>`;
    return;
  }

  renderContadores(resultado.contadores);
  renderTabla(resultado.datos);
  renderPaginacion(resultado.paginacion);
}

function renderContadores(contadores) {
  const etiquetas = { retiro: "Retiro", entrega: "Entrega", inventario: "Inventario" };
  contenedorContadores.innerHTML = Object.entries(contadores)
    .map(
      ([tipo, total]) => `
      <div class="contador-card">
        <span class="sello ${tipo}">${etiquetas[tipo]}</span>
        <span class="numero">${total}</span>
      </div>
    `
    )
    .join("");
}

function renderTabla(solicitudes) {
  if (solicitudes.length === 0) {
    contenedor.innerHTML = "<p class='vacio'>No hay solicitudes con estos filtros.</p>";
    return;
  }

  const filas = solicitudes
    .map(
      (s) => `
      <tr>
        <td><span class="sello ${s.tipo}">${capitalizar(s.tipo)}</span></td>
        <td>${s.nombre}</td>
        <td>${s.piso}</td>
        <td>${s.area}</td>
        <td>${s.cargo}</td>
        <td>${s.jefeInmediato || s.correo || "-"}</td>
        <td>${new Date(s.createdAt).toLocaleString("es-DO")}</td>
      </tr>
    `
    )
    .join("");

  contenedor.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Tipo</th><th>Nombre</th><th>Piso</th><th>Área</th>
          <th>Cargo</th><th>Jefe / Correo</th><th>Fecha</th>
        </tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
  `;
}

function renderPaginacion({ page, totalPaginas, total }) {
  if (total === 0) {
    paginacionDiv.style.display = "none";
    return;
  }
  paginacionDiv.style.display = "flex";
  textoPagina.textContent = `Página ${page} de ${totalPaginas} · ${total} solicitudes`;
  btnAnterior.disabled = page <= 1;
  btnSiguiente.disabled = page >= totalPaginas;
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// ============================================
// Eventos de filtros
// ============================================
botonesFiltroTipo.forEach((boton) => {
  boton.addEventListener("click", () => {
    botonesFiltroTipo.forEach((b) => b.classList.remove("activo"));
    boton.classList.add("activo");
    estadoFiltros.tipo = boton.dataset.tipo;
    estadoFiltros.page = 1;
    cargarSolicitudes();
  });
});

inputNombre.addEventListener("input", () => {
  clearTimeout(temporizadorBusqueda);
  // Debounce: esperamos a que la persona deje de escribir para no
  // disparar una petición por cada tecla presionada.
  temporizadorBusqueda = setTimeout(() => {
    estadoFiltros.nombre = inputNombre.value.trim();
    estadoFiltros.page = 1;
    cargarSolicitudes();
  }, 400);
});

[inputDesde, inputHasta].forEach((input, index) => {
  input.addEventListener("change", () => {
    estadoFiltros[index === 0 ? "desde" : "hasta"] = input.value;
    estadoFiltros.page = 1;
    cargarSolicitudes();
  });
});

btnAnterior.addEventListener("click", () => {
  estadoFiltros.page -= 1;
  cargarSolicitudes();
});
btnSiguiente.addEventListener("click", () => {
  estadoFiltros.page += 1;
  cargarSolicitudes();
});

btnExportar.addEventListener("click", () => {
  // El navegador descarga el archivo por el header Content-Disposition
  // que manda el backend. Reusamos los mismos filtros activos.
  window.location.href = `/api/solicitudes/exportar?${construirQuery(false)}`;
});

verificarSesion().then(cargarSolicitudes);
