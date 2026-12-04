import { supabase } from "./supabase";

export type TablaAdmin =
  | "tiendas"
  | "restaurantes"
  | "servicios"
  | "promociones"
  | "locales"
  | "leads";

export type RegistroAdmin = Record<string, unknown>;

// Verificar permisos administrativos
async function verificarAdministrador() {
  if (!supabase) {
    throw new Error("Supabase no está configurado.");
  }

  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new Error("Debes iniciar sesión.");
  }

  const { data: perfil, error: errorPerfil } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  if (errorPerfil || perfil?.role !== "admin") {
    throw new Error("No tienes permisos administrativos.");
  }

  return supabase;
}

// Consultar registros
export async function consultarRegistros(tabla: TablaAdmin) {
  const client = await verificarAdministrador();

  const { data, error } = await client
    .from(tabla)
    .select("*")
    .order("id", { ascending: true });

  if (error) throw error;

  return data ?? [];
}

// Consultar todos los módulos administrativos
export async function cargarAdministracion() {
  const client = await verificarAdministrador();

  const tablas = [
    "tiendas",
    "restaurantes",
    "servicios",
    "promociones",
    "locales",
    "leads",
  ] as const;

  const resultados = await Promise.all(
    tablas.map((tabla) =>
      client.from(tabla).select("*").order("id")
    )
  );

  resultados.forEach((resultado, index) => {
    if (resultado.error) {
      throw new Error(
        `Error en ${tablas[index]}: ${resultado.error.message}`
      );
    }
  });

  return {
    tiendas: resultados[0].data ?? [],
    restaurantes: resultados[1].data ?? [],
    servicios: resultados[2].data ?? [],
    promociones: resultados[3].data ?? [],
    locales: resultados[4].data ?? [],
    solicitudes: resultados[5].data ?? [],
  };
}

// Agregar un registro
export async function agregarRegistro(
  tabla: TablaAdmin,
  datos: RegistroAdmin
) {
  const client = await verificarAdministrador();

  const registro = { ...datos };
  delete registro.id;
  delete registro.created_at;

  const { data, error } = await client
    .from(tabla)
    .insert(registro)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Actualizar un registro
export async function actualizarRegistro(
  tabla: TablaAdmin,
  id: string | number,
  datos: RegistroAdmin
) {
  const client = await verificarAdministrador();

  const registro = { ...datos };
  delete registro.id;
  delete registro.created_at;

  const { data, error } = await client
    .from(tabla)
    .update(registro)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Desactivar u ocultar un registro del catálogo
export async function ocultarRegistro(
  tabla: Exclude<TablaAdmin, "leads">,
  id: string | number
) {
  const campos = {
    tiendas: "activa",
    restaurantes: "activo",
    servicios: "activo",
    promociones: "publicada",
    locales: "publicado",
  };

  return actualizarRegistro(tabla, id, {
    [campos[tabla]]: false,
  });
}

// Eliminar definitivamente un registro
export async function eliminarRegistro(
  tabla: TablaAdmin,
  id: string | number
) {
  const client = await verificarAdministrador();

  const { error } = await client
    .from(tabla)
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw error;

  return true;
}

// Actualizar el estado de una solicitud
export async function actualizarSolicitud(
  id: string,
  estado: "pendiente" | "en_revision" | "contactado" | "cerrado"
) {
  return actualizarRegistro("leads", id, { estado });
}