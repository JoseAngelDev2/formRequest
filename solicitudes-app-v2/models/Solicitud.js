import mongoose from "mongoose";

const solicitudSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ["retiro", "entrega", "inventario"],
      required: true,
    },
    nombre: { type: String, required: true, trim: true },
    piso: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    cargo: { type: String, required: true, trim: true },

    // Solo aplica a "retiro"
    jefeInmediato: { type: String, trim: true },

    // Solo aplica a "inventario"
    correo: { type: String, trim: true },
  },
  {
    timestamps: true, // createdAt / updatedAt automáticos
  }
);

export default mongoose.model("Solicitud", solicitudSchema);
