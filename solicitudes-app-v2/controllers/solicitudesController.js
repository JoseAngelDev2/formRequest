import ExcelJS from "exceljs";
import Solicitud from "../models/Solicitud.js";

// Campos que se aceptan por tipo. Es una validación básica en el
// backend: nunca confiamos solo en lo que valide el frontend.
const CAMPOS_POR_TIPO = {
  retiro: ["nombre", "piso", "area", "cargo", "jefeInmediato"],
  entrega: ["nombre", "piso", "area", "cargo"],
  inventario: ["nombre", "piso", "area", "cargo", "correo"],
};

// Arma el filtro de Mongo a partir de los query params comunes
// a "listar" y "exportar", para no repetir esta lógica dos veces.
function construirFiltro({ tipo, nombre, desde, hasta }) {
  const filtro = {};

  if (tipo) {
    filtro.tipo = tipo;
  }

  if (nombre) {
    // 'i' = case-insensitive; permite buscar "juan" y encontrar "Juan Pérez"
    filtro.nombre = { $regex: nombre, $options: "i" };
  }

  if (desde || hasta) {
    filtro.createdAt = {};
    if (desde) filtro.createdAt.$gte = new Date(desde);
    if (hasta) {
      // Sumamos casi un día completo para incluir todo el día "hasta"
      const finDelDia = new Date(hasta);
      finDelDia.setHours(23, 59, 59, 999);
      filtro.createdAt.$lte = finDelDia;
    }
  }

  return filtro;
}

// POST /api/solicitudes
export async function crearSolicitud(req, res) {
  try {
    const { tipo } = req.body;

    if (!CAMPOS_POR_TIPO[tipo]) {
      return res.status(400).json({
        error: "El campo 'tipo' debe ser: retiro, entrega o inventario",
      });
    }

    const camposPermitidos = CAMPOS_POR_TIPO[tipo];
    const datosLimpios = { tipo };

    for (const campo of camposPermitidos) {
      if (req.body[campo] !== undefined) {
        datosLimpios[campo] = req.body[campo];
      }
    }

    const camposObligatorios = camposPermitidos.filter(
      (campo) => campo !== "jefeInmediato" && campo !== "correo"
    );
    const faltantes = camposObligatorios.filter((campo) => !datosLimpios[campo]);

    if (faltantes.length > 0) {
      return res.status(400).json({
        error: `Faltan campos requeridos: ${faltantes.join(", ")}`,
      });
    }

    const nuevaSolicitud = await Solicitud.create(datosLimpios);
    return res.status(201).json(nuevaSolicitud);
  } catch (error) {
    console.error("Error creando solicitud:", error);
    return res.status(500).json({ error: "Error interno al guardar la solicitud" });
  }
}

// GET /api/solicitudes?tipo=&nombre=&desde=&hasta=&page=&limit=
export async function listarSolicitudes(req, res) {
  try {
    const { tipo, nombre, desde, hasta } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);

    const filtro = construirFiltro({ tipo, nombre, desde, hasta });

    const [solicitudes, total, conteosPorTipo] = await Promise.all([
      Solicitud.find(filtro)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Solicitud.countDocuments(filtro),
      // Contadores por tipo, respetando los mismos filtros de búsqueda/fecha
      // (pero no el filtro de tipo, porque queremos ver los 3 conteos a la vez)
      Solicitud.aggregate([
        { $match: construirFiltro({ nombre, desde, hasta }) },
        { $group: { _id: "$tipo", total: { $sum: 1 } } },
      ]),
    ]);

    const contadores = { retiro: 0, entrega: 0, inventario: 0 };
    conteosPorTipo.forEach((c) => {
      contadores[c._id] = c.total;
    });

    return res.status(200).json({
      datos: solicitudes,
      paginacion: {
        page,
        limit,
        total,
        totalPaginas: Math.ceil(total / limit) || 1,
      },
      contadores,
    });
  } catch (error) {
    console.error("Error listando solicitudes:", error);
    return res.status(500).json({ error: "Error interno al listar solicitudes" });
  }
}

// GET /api/solicitudes/sugerencias?campo=area
// Devuelve valores únicos ya usados, para autocompletar el formulario
// y reducir inconsistencias como "Contabilidad" vs "contabilidad".
export async function obtenerSugerencias(req, res) {
  try {
    const { campo } = req.query;
    const camposPermitidos = ["area", "cargo", "piso"];

    if (!camposPermitidos.includes(campo)) {
      return res.status(400).json({ error: "Campo de sugerencia inválido" });
    }

    const valores = await Solicitud.distinct(campo);
    return res.status(200).json(valores.filter(Boolean).sort());
  } catch (error) {
    console.error("Error obteniendo sugerencias:", error);
    return res.status(500).json({ error: "Error interno al obtener sugerencias" });
  }
}

// GET /api/solicitudes/exportar?tipo=&nombre=&desde=&hasta=
// Si vienen filtros, exporta solo lo filtrado (en una sola hoja).
// Si no vienen filtros, exporta todo, separado en 3 hojas.
const HOJAS = {
  retiro: {
    nombreHoja: "Retiro",
    columnas: [
      { header: "Nombre", key: "nombre", width: 25 },
      { header: "Piso", key: "piso", width: 12 },
      { header: "Área", key: "area", width: 20 },
      { header: "Cargo", key: "cargo", width: 20 },
      { header: "Jefe inmediato", key: "jefeInmediato", width: 25 },
      { header: "Fecha", key: "createdAt", width: 20 },
    ],
  },
  entrega: {
    nombreHoja: "Entrega",
    columnas: [
      { header: "Nombre", key: "nombre", width: 25 },
      { header: "Piso", key: "piso", width: 12 },
      { header: "Área", key: "area", width: 20 },
      { header: "Cargo", key: "cargo", width: 20 },
      { header: "Fecha", key: "createdAt", width: 20 },
    ],
  },
  inventario: {
    nombreHoja: "Inventario",
    columnas: [
      { header: "Nombre", key: "nombre", width: 25 },
      { header: "Piso", key: "piso", width: 12 },
      { header: "Área", key: "area", width: 20 },
      { header: "Cargo", key: "cargo", width: 20 },
      { header: "Correo", key: "correo", width: 28 },
      { header: "Fecha", key: "createdAt", width: 20 },
    ],
  },
};

function estilizarEncabezado(hoja) {
  hoja.getRow(1).font = { bold: true, color: { argb: "FF6F4E37" } };
  hoja.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE4D4C3" },
  };
}

export async function exportarExcel(req, res) {
  try {
    const { tipo, nombre, desde, hasta } = req.query;
    const hayFiltros = Boolean(tipo || nombre || desde || hasta);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Sistema de Solicitudes";
    workbook.created = new Date();

    const tiposAExportar = hayFiltros && tipo ? [tipo] : Object.keys(HOJAS);

    for (const tipoActual of tiposAExportar) {
      const config = HOJAS[tipoActual];
      const hoja = workbook.addWorksheet(config.nombreHoja);
      hoja.columns = config.columnas;
      estilizarEncabezado(hoja);

      const filtro = construirFiltro({ tipo: tipoActual, nombre, desde, hasta });
      const registros = await Solicitud.find(filtro).sort({ createdAt: -1 });

      registros.forEach((registro) => {
        hoja.addRow({
          ...registro.toObject(),
          createdAt: registro.createdAt.toLocaleString("es-DO"),
        });
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const sufijo = hayFiltros ? "filtrado" : "completo";

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=solicitudes_${sufijo}_${Date.now()}.xlsx`
    );
    return res.status(200).send(Buffer.from(buffer));
  } catch (error) {
    console.error("Error exportando Excel:", error);
    return res.status(500).json({ error: "Error interno al generar el Excel" });
  }
}
