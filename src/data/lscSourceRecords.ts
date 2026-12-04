
export type PermisoFuenteLSC =
| "por-verificar"
| "permitido"
| "no-permitido";

export type TipoMaterialFuenteLSC =
| "video"
| "imagen"
| "animacion"
| "dataset"
| "documento"
| "otro";

export type TipoUsoFuenteLSC =
  | "consulta"
  | "almacenamiento"
  | "adaptacion"
  | "entrenamiento-ia"
  | "publicacion"
  | "redistribucion";

export type PermisoPorUsoLSC = {
  estado: PermisoFuenteLSC;
  evidencia: string;
};

export type PermisosPorUsoLSC = Record<
  TipoUsoFuenteLSC,
  PermisoPorUsoLSC
>;

export type RegistroFuenteLSC = {
  nombreFuente: string;
  referenciaEspecifica: string;
  urlReferencia: string;
  tipoMaterial: TipoMaterialFuenteLSC;
  region: string;
  licencia: string;
  permisoUso: PermisoFuenteLSC;
  evidenciaPermiso: string;
  responsableRevision: string;
  fechaRevision: string;
  observaciones: string;
  permisosPorUso?: PermisosPorUsoLSC;
};

export type RegistrosFuenteLSC = Record<
string,
RegistroFuenteLSC
>;

const CLAVE_ALMACENAMIENTO =
"lsc-conecta-registros-fuentes-v1";

export function cargarRegistrosFuenteLSC(): RegistrosFuenteLSC {
try {
  const contenido = localStorage.getItem(
    CLAVE_ALMACENAMIENTO
  );

  if (!contenido) {
    return {};
  }

  const datos: unknown = JSON.parse(contenido);

  if (
    typeof datos !== "object" ||
    datos === null ||
    Array.isArray(datos)
  ) {
    return {};
  }

  return datos as RegistrosFuenteLSC;
} catch {
  return {};
}
}

export function guardarRegistrosFuenteLSC(
registros: RegistrosFuenteLSC
): boolean {
try {
  localStorage.setItem(
    CLAVE_ALMACENAMIENTO,
    JSON.stringify(registros)
  );

  return true;
} catch {
  return false;
}
}

export function diagnosticarPermisosMovimientoLSC(
  senaId: string
): {
  pendientes: string[];
  errores: string[];
} {
  const pendientes: string[] = [];
  const errores: string[] = [];

  const registro = cargarRegistrosFuenteLSC()[senaId];

  if (!registro) {
    pendientes.push(
      "No existe un expediente individual de procedencia para esta seña."
    );

    return { pendientes, errores };
  }

  if (!registro.nombreFuente.trim()) {
    pendientes.push("Falta identificar la fuente del material.");
  }

  if (!registro.referenciaEspecifica.trim()) {
    pendientes.push("Falta identificar el material específico.");
  }

  if (!/^https?:\/\/\S+$/i.test(registro.urlReferencia.trim())) {
    pendientes.push("Falta una URL válida de la fuente.");
  }

  if (!registro.licencia.trim()) {
    pendientes.push("Falta documentar la licencia.");
  }

  if (!registro.responsableRevision.trim()) {
    pendientes.push("Falta el responsable de revisión de la fuente.");
  }

  if (!registro.fechaRevision.trim()) {
    pendientes.push("Falta la fecha de revisión de la fuente.");
  }

  const usosNecesarios: {
    id: TipoUsoFuenteLSC;
    nombre: string;
  }[] = [
    { id: "consulta", nombre: "Consulta y visualización" },
    { id: "almacenamiento", nombre: "Almacenamiento" },
    { id: "adaptacion", nombre: "Modificación o adaptación" },
  ];

  for (const uso of usosNecesarios) {
    const permiso = registro.permisosPorUso?.[uso.id];

    if (permiso?.estado === "no-permitido") {
      errores.push(
        `La autorización para ${uso.nombre.toLowerCase()} está denegada.`
      );
      continue;
    }

    if (permiso?.estado !== "permitido") {
      pendientes.push(
        `Falta autorización confirmada para ${uso.nombre.toLowerCase()}.`
      );
      continue;
    }

    if (!permiso.evidencia.trim()) {
      pendientes.push(
        `Falta evidencia de autorización para ${uso.nombre.toLowerCase()}.`
      );
    }
  }

  return { pendientes, errores };
}

export function tienePermisoDeUsoFuenteLSC(
  senaId: string,
  uso: TipoUsoFuenteLSC
): boolean {
  const registros = cargarRegistrosFuenteLSC();
  const registro = registros[senaId];
  const permiso = registro?.permisosPorUso?.[uso];

  return Boolean(
    registro &&
    permiso?.estado === "permitido" &&
    permiso.evidencia.trim() &&
    registro.licencia.trim() &&
    registro.responsableRevision.trim() &&
    registro.fechaRevision.trim()
  );
}
