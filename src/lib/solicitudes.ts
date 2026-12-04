import { supabase } from "./supabase";

export type DatosSolicitud = {
  nombre: string;
  correo: string;
  telefono?: string;
  empresa?: string;
  local_id?: string | number | null;
  mensaje: string;
};

export async function enviarSolicitud(datos: DatosSolicitud) {
  if (!supabase) {
    throw new Error("Supabase no está configurado.");
  }

  const nombre = datos.nombre.trim();
  const correo = datos.correo.trim().toLowerCase();
  const mensaje = datos.mensaje.trim();

  if (nombre.length < 2) {
    throw new Error("Ingresa tu nombre completo.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new Error("Ingresa un correo electrónico válido.");
  }

  if (mensaje.length < 5) {
    throw new Error("Escribe un mensaje válido.");
  }

  if (
    nombre.length > 150 ||
    correo.length > 254 ||
    mensaje.length > 2000
  ) {
    throw new Error("Los datos exceden la longitud permitida.");
  }

  const localId =
    datos.local_id == null
      ? null
      : Number(datos.local_id);

  if (
    localId !== null &&
    (!Number.isSafeInteger(localId) || localId <= 0)
  ) {
    throw new Error("El local seleccionado no es válido.");
  }

  const { error } = await supabase
    .from("leads")
    .insert({
      nombre,
      correo,
      telefono: datos.telefono?.trim() || null,
      empresa: datos.empresa?.trim() || null,
      local_id: localId,
      mensaje,
    });

  if (error) {
    console.error("Error al enviar solicitud:", error);
    throw new Error(
      "No se pudo enviar la solicitud. Intenta nuevamente."
    );
  }

  return true;
}