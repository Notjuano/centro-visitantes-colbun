"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import MiniMapaSelector from "@/components/admin/MiniMapaSelector";
import {
  AlertTriangle,
  XCircle,
  Box,
  CheckCircle2,
  Compass,
  ExternalLink,
  ImagePlus,
  Layers,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Tag,
  Trash2,
  Volume2,
  X,
  Eye,
  EyeOff,
  Mail,
} from "lucide-react";

import {
  guardarCategorias,
  guardarConfigMapa,
  guardarHitos,
  obtenerCategorias,
  obtenerConfigMapa,
  obtenerHitos,
  subirArchivoServidor,
  restaurarTodoOriginal,
  sincronizarHitoConBD,
  eliminarHitoDeBD,
  cargarHitosAngosturaDesdeAPI,
  type CategoriaItem,
  type ConfigMapa,
  type HitoExtendido,
  type ImagenGaleria,
  cargarCategoriasDesdeAPI,
  sincronizarCategoriaConBD,
  eliminarCategoriaDeBD,
} from "@/lib/hitosStore";

// Si tu portada usa MapaTerritorial3D, cambia solo este import.
const MapaTerritorialFondo = dynamic(
  () => import("@/components/mapa/MapaTerritorial"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-gradient-to-br from-[#dcebf7] via-[#eaf3fb] to-[#cfe5f5]" />
    ),
  }
);

const MapaFondoLogin = React.memo(function MapaFondoLogin() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <div className="h-full w-full scale-[1.04] saturate-[1.08]">
        <MapaTerritorialFondo modoFondo />
      </div>
      <div className="absolute inset-0 bg-gradient-to-br from-[#0f2238]/30 via-[#1e3a5f]/15 to-[#0f2238]/35" />
    </div>
  );
});

type SectorHito = "Santa Bárbara" | "Quilaco" | "Confluencia Biobío";
type TabAdmin = "hitos" | "categorias" | "ajustes";

interface FormularioHitoState {
  id_hito: string;
  titulo: string;
  sector: SectorHito;
  categoria: string;
  color_hex: string;
  icono: string;
  descripcion_corta: string;
  contenido_didactico: string;
  horario_acceso: string;
  estado_ruta: string;
  modelo_3d: string;
  longitud: string;
  latitud: string;
  imagenes: ImagenGaleria[];
  audio_url: string;
  audio_titulo: string;
}

export default function AdminDashboardPage() {
  const [tabActiva, setTabActiva] = useState<TabAdmin>("hitos");

  const [hitos, setHitos] = useState<HitoExtendido[]>([]);
  const [categorias, setCategorias] = useState<CategoriaItem[]>([]);
  const [configMapa, setConfigMapa] = useState<ConfigMapa>({
    subtitulo: "Colbún S.A. • Destino Biobío",
    tituloPrincipal: "Parque Angostura",
  });

  const [autorizado, setAutorizado] = useState(false);
  const [verificandoSesion, setVerificandoSesion] = useState(true);
  const [usuarioActivo, setUsuarioActivo] = useState<{
    nombre: string;
    correo: string;
    rol: string;
  } | null>(null);

  const [correoInput, setCorreoInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [iniciandoSesion, setIniciandoSesion] = useState(false);
  const [errorLogin, setErrorLogin] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!activo) return;
        if (res.ok) {
          const data = await res.json();
          setAutorizado(true);
          setUsuarioActivo(data.sesion);
          window.sessionStorage.setItem("admin_angostura_ok", "1");
        } else {
          window.sessionStorage.removeItem("admin_angostura_ok");
          setAutorizado(false);
        }
      })
      .catch(() => {
        if (activo) setAutorizado(false);
      })
      .finally(() => {
        if (activo) setVerificandoSesion(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const handleLoginAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorLogin(null);
    setIniciandoSesion(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          correo: correoInput.trim(),
          password: passwordInput,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorLogin(data.error || "No se pudo iniciar sesión.");
        return;
      }

      window.sessionStorage.setItem("admin_angostura_ok", "1");
      window.sessionStorage.setItem("angostura_jwt", data.token);
      setUsuarioActivo({
        nombre: data.nombre,
        correo: data.correo,
        rol: data.rol,
      });
      setAutorizado(true);
      setPasswordInput("");
    } catch {
      setErrorLogin("Error de conexión con el servidor de autenticación.");
    } finally {
      setIniciandoSesion(false);
    }
  };

  const handleCerrarSesion = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.sessionStorage.removeItem("admin_angostura_ok");
    window.sessionStorage.removeItem("angostura_jwt");
    setAutorizado(false);
    setUsuarioActivo(null);
    setPasswordInput("");
  };

  // Filtros de hitos
  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("Todas");
  const [filtroSector, setFiltroSector] = useState<string>("Todos");

  // Modal Hito
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [form, setForm] = useState<FormularioHitoState | null>(null);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [urlImagenInput, setUrlImagenInput] = useState("");
  const [errorForm, setErrorForm] = useState<string | null>(null);

// Formulario Nueva / Editar Categoría
  const [nuevaCatNombre, setNuevaCatNombre] = useState("");
  const [nuevaCatColor, setNuevaCatColor] = useState("#FF8031");
  const [nuevaCatIcono, setNuevaCatIcono] = useState("✨");
  const [editandoCatId, setEditandoCatId] = useState<string | null>(null);

  useEffect(() => {
    cargarHitosAngosturaDesdeAPI().then(() => {
      setHitos(obtenerHitos());
    });
    cargarCategoriasDesdeAPI().then((cats) => {
      setCategorias(cats);
    });
  }, []);

  const [alerta, setAlerta] = useState<{
    tipo: "exito" | "advertencia" | "error";
    titulo: string;
    detalle: string;
  } | null>(null);

  const [confirmacion, setConfirmacion] = useState<{
    titulo: string;
    mensaje: string;
    textoConfirmar: string;
    peligroso?: boolean;
    onConfirmar: () => void;
  } | null>(null);

  const mostrarNotificacion = (
    titulo: string,
    tipo: "exito" | "advertencia" | "error" = "exito",
    detalle: string = ""
  ) => {
    setAlerta({ titulo, tipo, detalle });
  };

  const metricas = useMemo(() => {
    const total = hitos.length;
    const conModelo3D = hitos.filter((h) => Boolean(h.properties.modelo_3d)).length;
    const conFotos = hitos.filter((h) => (h.properties.imagenes?.length || 0) > 0).length;
    return { total, conModelo3D, conFotos, totalCategorias: categorias.length };
  }, [hitos, categorias]);

  const hitosFiltrados = useMemo(() => {
    return hitos.filter((h) => {
      const p = h.properties;
      const coincideTexto =
        p.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.id_hito.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.descripcion_corta.toLowerCase().includes(busqueda.toLowerCase());
      const coincideCat = filtroCategoria === "Todas" || p.categoria === filtroCategoria;
      const coincideSec = filtroSector === "Todos" || p.sector === filtroSector;
      return coincideTexto && coincideCat && coincideSec;
    });
  }, [hitos, busqueda, filtroCategoria, filtroSector]);

  // --- ACCIONES HITOS ---
  const abrirModalCrear = () => {
    const catDefault = categorias[0] || {
      nombre: "Turística",
      color_hex: "#FF8031",
      icono: "🏛️",
    };
    const siguienteNumero = String(hitos.length + 1).padStart(2, "0");
    setForm({
      id_hito: `hito-${siguienteNumero}`,
      titulo: "",
      sector: "Quilaco",
      categoria: catDefault.nombre,
      color_hex: catDefault.color_hex,
      icono: catDefault.icono,
      descripcion_corta: "",
      contenido_didactico: "",
      horario_acceso: "Martes a Domingo • 09:30 a 18:00 hrs",
      estado_ruta: "Habilitado Todo el Año",
      modelo_3d: "",
      longitud: "-71.9720",
      latitud: "-37.7580",
      imagenes: [],
      audio_url: "",
      audio_titulo: "",
    });
    setModoEdicion(false);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirModalEditar = (feature: HitoExtendido) => {
    const p = feature.properties;
    setForm({
      id_hito: p.id_hito,
      titulo: p.titulo,
      sector: p.sector,
      categoria: p.categoria,
      color_hex: p.color_hex,
      icono: p.icono,
      descripcion_corta: p.descripcion_corta,
      contenido_didactico: p.contenido_didactico,
      horario_acceso: p.horario_acceso,
      estado_ruta: p.estado_ruta || "Habilitado Todo el Año",
      modelo_3d: p.modelo_3d || "",
      longitud: String(feature.geometry.coordinates[0]),
      latitud: String(feature.geometry.coordinates[1]),
      imagenes: p.imagenes || [],
      audio_url: p.audio_url || "",
      audio_titulo: p.audio_titulo || "",
    });
    setModoEdicion(true);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleCategoriaHitoChange = (nombreCategoria: string) => {
    if (!form) return;
    const encontrada = categorias.find((c) => c.nombre === nombreCategoria);
    setForm({
      ...form,
      categoria: nombreCategoria,
      color_hex: encontrada ? encontrada.color_hex : form.color_hex,
      icono: !modoEdicion && encontrada ? encontrada.icono : form.icono,
    });
  };

  const handleSubirImagenes = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!form || !e.target.files) return;
    const archivos = Array.from(e.target.files);
    if (form.imagenes.length + archivos.length > 15) {
      setErrorForm("Puedes adjuntar un máximo de 15 fotografías por hito.");
      return;
    }

    setSubiendoImagen(true);
    setErrorForm(null);
    try {
      const procesadas = await Promise.all(
        archivos.map((file) => subirArchivoServidor(file, "imagen"))
      );
      const nuevas: ImagenGaleria[] = procesadas.map((url, idx) => ({
        url,
        titulo: `Fotografía ${String(form.imagenes.length + idx + 1).padStart(2, "0")}`,
        descripcion: "",
      }));
      setForm({
        ...form,
        imagenes: [...form.imagenes, ...nuevas].slice(0, 15),
      });
      mostrarNotificacion(
        archivos.length > 1 ? "Fotografías Añadidas" : "Fotografía Añadida",
        "exito",
        `Se cargaron ${archivos.length} imagen(es) en la galería de este hito.`
      );
    } catch (err) {
      setErrorForm(
        err instanceof Error
          ? err.message
          : "No se pudo subir una de las imágenes. Intenta con JPG o PNG."
      );
    } finally {
      setSubiendoImagen(false);
      e.target.value = "";
    }
  };

  const handleAgregarUrlImagen = () => {
    if (!form) return;
    const urlLimpia = urlImagenInput.trim();
    if (!urlLimpia) return;

    if (form.imagenes.length >= 15) {
      setErrorForm("Ya alcanzaste el máximo de 15 fotografías por hito.");
      return;
    }

    if (
      !urlLimpia.startsWith("http://") &&
      !urlLimpia.startsWith("https://") &&
      !urlLimpia.startsWith("/")
    ) {
      setErrorForm("Ingresa un enlace válido que comience con https:// o /");
      return;
    }

    setErrorForm(null);
    setForm({
      ...form,
      imagenes: [
        ...form.imagenes,
        {
          url: urlLimpia,
          titulo: `Fotografía ${String(form.imagenes.length + 1).padStart(2, "0")}`,
          descripcion: "",
        },
      ],
    });
    setUrlImagenInput("");
    mostrarNotificacion(
      "Enlace de Imagen Añadido",
      "exito",
      "La lámina externa quedó vinculada a la galería del hito."
    );
  };

  const actualizarMetaImagen = (
    index: number,
    campo: "titulo" | "descripcion" | "audio_url",
    valor: string
  ) => {
    if (!form) return;
    const actualizadas = form.imagenes.map((img, i) =>
      i === index ? { ...img, [campo]: valor } : img
    );
    setForm({ ...form, imagenes: actualizadas });
  };

  const handleSubirAudioImagen = async (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const urlAudio = await subirArchivoServidor(file, "audio");
      actualizarMetaImagen(index, "audio_url", urlAudio);
      mostrarNotificacion(
        "Audio de Lámina Cargado",
        "exito",
        `El relato sonoro quedó asociado a la fotografía #${String(index + 1).padStart(2, "0")}.`
      );
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : "No se pudo subir el audio de la imagen."
      );
    } finally {
      e.target.value = "";
    }
  };

  const quitarImagen = (indice: number) => {
    if (!form) return;
    setForm({
      ...form,
      imagenes: form.imagenes.filter((_, i) => i !== indice),
    });
    mostrarNotificacion(
      "Fotografía Removida",
      "advertencia",
      "La imagen fue quitada de la galería de este hito."
    );
  };

  const [subiendoAudio, setSubiendoAudio] = useState(false);

  const handleSubirAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!form || !e.target.files?.[0]) return;
    const archivo = e.target.files[0];
    setSubiendoAudio(true);
    setErrorForm(null);
    try {
      const urlAudio = await subirArchivoServidor(archivo, "audio");
      setForm({
        ...form,
        audio_url: urlAudio,
        audio_titulo: form.audio_titulo || archivo.name.replace(/\.[^/.]+$/, ""),
      });
      mostrarNotificacion(
        "Audioguía Principal Cargada",
        "exito",
        `El archivo "${archivo.name}" quedó listo para reproducirse en sala.`
      );
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : "No se pudo subir el archivo de audio."
      );
    } finally {
      setSubiendoAudio(false);
      e.target.value = "";
    }
  };

  const handleGuardarHito = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setErrorForm(null);

    const lon = parseFloat(form.longitud);
    const lat = parseFloat(form.latitud);

    if (!form.titulo.trim() || !form.descripcion_corta.trim() || !form.contenido_didactico.trim()) {
      setErrorForm("Completa el título, la descripción corta y el contenido didáctico.");
      return;
    }

    if (Number.isNaN(lon) || Number.isNaN(lat)) {
      setErrorForm("Las coordenadas deben ser números válidos (ej: -71.9720 y -37.7580).");
      return;
    }

    if (lon < -72.01 || lon > -71.94 || lat < -37.78 || lat > -37.73) {
      setErrorForm(
        "Coordenadas fuera del área visible del embalse (Lon: -72.00 a -71.95 | Lat: -37.772 a -37.740)."
      );
      return;
    }

    const nuevoFeature: HitoExtendido = {
      type: "Feature",
      properties: {
        id_hito: form.id_hito.trim() || `hito-${Date.now()}`,
        titulo: form.titulo.trim(),
        sector: form.sector,
        categoria: form.categoria,
        color_hex: form.color_hex,
        icono: form.icono.trim() || "📍",
        descripcion_corta: form.descripcion_corta.trim(),
        contenido_didactico: form.contenido_didactico.trim(),
        horario_acceso: form.horario_acceso.trim() || "Acceso Libre",
        estado_ruta: form.estado_ruta.trim() || "Habilitado Todo el Año",
        imagenes: form.imagenes,
        audio_url: form.audio_url.trim(),
        audio_titulo: form.audio_titulo.trim() || "Audioguía del Hito",
        ...(form.modelo_3d.trim() ? { modelo_3d: form.modelo_3d.trim() } : {}),
      },
      geometry: {
        type: "Point",
        coordinates: [lon, lat],
      },
    };

    let listaActualizada: HitoExtendido[];
    if (modoEdicion) {
      listaActualizada = hitos.map((h) =>
        h.properties.id_hito === nuevoFeature.properties.id_hito ? nuevoFeature : h
      );
    } else {
      if (hitos.some((h) => h.properties.id_hito === nuevoFeature.properties.id_hito)) {
        setErrorForm(`Ya existe un hito con el ID "${nuevoFeature.properties.id_hito}".`);
        return;
      }
      listaActualizada = [...hitos, nuevoFeature];
    }

    setHitos(listaActualizada);
    guardarHitos(listaActualizada);
    sincronizarHitoConBD(nuevoFeature);
    setModalAbierto(false);

    mostrarNotificacion(
      modoEdicion ? "Hito Territorial Actualizado" : "Nuevo Hito Publicado",
      "exito",
      modoEdicion
        ? `Los cambios de "${nuevoFeature.properties.titulo}" ya se reflejan en el mapa de Parque Angostura.`
        : `"${nuevoFeature.properties.titulo}" fue creado y ubicado correctamente en el catálogo territorial.`
    );
  };

  const handleEliminarHito = (id: string, titulo: string) => {
    setConfirmacion({
      titulo: "¿Eliminar Hito Territorial?",
      mensaje: `Estás a punto de eliminar "${titulo}". Esta acción lo quitará del mapa interactivo.`,
      textoConfirmar: "Sí, Eliminar Hito",
      peligroso: true,
      onConfirmar: () => {
        const listaActualizada = hitos.filter((h) => h.properties.id_hito !== id);
        setHitos(listaActualizada);
        guardarHitos(listaActualizada);
        eliminarHitoDeBD(id);
        setConfirmacion(null);
        mostrarNotificacion(
          "Hito Eliminado",
          "advertencia",
          `Se removió "${titulo}" del catálogo territorial.`
        );
      },
    });
  };

 // --- ACCIONES CATEGORÍAS ---
  const iniciarEdicionCategoria = (cat: CategoriaItem) => {
    setEditandoCatId(cat.id);
    setNuevaCatNombre(cat.nombre);
    setNuevaCatColor(cat.color_hex);
    setNuevaCatIcono(cat.icono);
  };

  const cancelarEdicionCategoria = () => {
    setEditandoCatId(null);
    setNuevaCatNombre("");
    setNuevaCatColor("#FF8031");
    setNuevaCatIcono("✨");
  };

const handleGuardarCategoria = (e: React.FormEvent) => {
    e.preventDefault();
    const nombreLimpio = nuevaCatNombre.trim();
    if (!nombreLimpio) return;

    const duplicada = categorias.some(
      (c) =>
        c.id !== editandoCatId &&
        c.nombre.toLowerCase() === nombreLimpio.toLowerCase()
    );
    if (duplicada) {
      mostrarNotificacion(
        "Categoría Duplicada",
        "error",
        `Ya existe una categoría llamada "${nombreLimpio}" en el sistema.`
      );
      return;
    }

    if (editandoCatId) {
      const catAnterior = categorias.find((c) => c.id === editandoCatId);
      const editada: CategoriaItem = {
        id: editandoCatId,
        nombre: nombreLimpio,
        color_hex: nuevaCatColor,
        icono: nuevaCatIcono.trim() || "📍",
      };

      const actualizadas = categorias.map((c) =>
        c.id === editandoCatId ? editada : c
      );
      setCategorias(actualizadas);
      guardarCategorias(actualizadas);
      sincronizarCategoriaConBD(editada);

      // Actualiza también los hitos que usaban la categoría anterior
      if (catAnterior) {
        const hitosActualizados = hitos.map((h) =>
          h.properties.categoria === catAnterior.nombre
            ? {
                ...h,
                properties: {
                  ...h.properties,
                  categoria: editada.nombre,
                  color_hex: editada.color_hex,
                  icono: editada.icono,
                },
              }
            : h
        );
        setHitos(hitosActualizados);
        guardarHitos(hitosActualizados);
      }

      cancelarEdicionCategoria();
      mostrarNotificacion(
        "Categoría Actualizada",
        "exito",
        `Se guardaron los cambios de "${nombreLimpio}".`
      );
      return;
    }

    const nueva: CategoriaItem = {
      id: `cat-${Date.now()}`,
      nombre: nombreLimpio,
      color_hex: nuevaCatColor,
      icono: nuevaCatIcono.trim() || "📍",
    };

    const actualizadas = [...categorias, nueva];
    setCategorias(actualizadas);
    guardarCategorias(actualizadas);
    sincronizarCategoriaConBD(nueva);
    cancelarEdicionCategoria();
    mostrarNotificacion(
      "Categoría Creada",
      "exito",
      `La categoría "${nombreLimpio}" ya está disponible para clasificar hitos.`
    );
  };
  
  const handleEliminarCategoria = (cat: CategoriaItem) => {
    if (categorias.length <= 1) {
      mostrarNotificacion(
        "Acción No Permitida",
        "error",
        "Debe existir al menos una categoría activa en el mapa."
      );
      return;
    }
    const enUso = hitos.filter((h) => h.properties.categoria === cat.nombre).length;
    if (enUso > 0) {
      mostrarNotificacion(
        "Categoría en Uso",
        "error",
        `No puedes eliminar "${cat.nombre}" porque hay ${enUso} hito(s) asignados a ella.`
      );
      return;
    }

    setConfirmacion({
      titulo: "¿Eliminar Categoría?",
      mensaje: `Se quitará "${cat.nombre}" de los filtros disponibles en el mapa y el panel.`,
      textoConfirmar: "Sí, Eliminar",
      peligroso: true,
      onConfirmar: () => {
        const actualizadas = categorias.filter((c) => c.id !== cat.id);
        setCategorias(actualizadas);
        guardarCategorias(actualizadas);
        eliminarCategoriaDeBD(cat.id);
        if (editandoCatId === cat.id) {
          cancelarEdicionCategoria();
        }
        setConfirmacion(null);
        mostrarNotificacion(
          "Categoría Eliminada",
          "advertencia",
          `Se eliminó "${cat.nombre}" correctamente.`
        );
      },
    });
  };

  // --- ACCIONES CONFIGURACIÓN ---
  const handleGuardarConfiguracion = (e: React.FormEvent) => {
    e.preventDefault();
    guardarConfigMapa(configMapa);
    mostrarNotificacion(
      "Identidad del Mapa Actualizada",
      "exito",
      "El título y subtítulo institucional de Parque Angostura fueron guardados."
    );
  };

  const handleRestaurarTodo = () => {
    setConfirmacion({
      titulo: "¿Restaurar Valores de Fábrica?",
      mensaje:
        "Se restablecerán los 12 hitos oficiales, las categorías base y los textos institucionales de Parque Angostura.",
      textoConfirmar: "Sí, Restaurar Base",
      peligroso: true,
      onConfirmar: () => {
        restaurarTodoOriginal();
        setHitos(obtenerHitos());
        setCategorias(obtenerCategorias());
        setConfigMapa(obtenerConfigMapa());
        setConfirmacion(null);
        mostrarNotificacion(
          "Base Territorial Restaurada",
          "exito",
          "Se cargaron nuevamente los datos originales de Parque Angostura."
        );
      },
    });
  };

  if (verificandoSesion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#CFDCE8] via-[#DCE5EE] to-[#C8D6E4] text-xs font-bold uppercase tracking-[0.25em] text-[#3662B2]">
        Verificando sesión...
      </div>
    );
  }

  if (!autorizado) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 text-[#1e3a5f]">
        <MapaFondoLogin />

        <form
          onSubmit={handleLoginAdmin}
          className="relative z-10 w-full max-w-md rounded-3xl border border-[#3662B2]/20 bg-white/95 p-8 shadow-[0_20px_60px_rgba(30,58,95,0.18)] backdrop-blur-md space-y-5"
        >
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#00B2E6]/30 bg-[#00B2E6]/10 text-[#00B2E6]">
              <Lock className="h-6 w-6" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#00B2E6]">
              Colbún S.A. • Acceso Restringido
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-[#1e3a5f]">
              Backoffice Territorial
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Inicia sesión con tu cuenta autorizada para gestionar hitos y contenidos.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1e3a5f]">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={correoInput}
                onChange={(e) => setCorreoInput(e.target.value)}
                placeholder="admin@angostura.local"
                className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] py-2.5 pl-10 pr-4 text-sm text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00B2E6]/20"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1e3a5f]">
              Contraseña
            </label>
            <div className="relative">
              <input
                type={mostrarPassword ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] py-2.5 pl-4 pr-10 text-sm text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00B2E6]/20"
                required
              />
              <button
                type="button"
                onClick={() => setMostrarPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-[#00B2E6]"
                tabIndex={-1}
              >
                {mostrarPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorLogin && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-600">
              {errorLogin}
            </div>
          )}

          <button
            type="submit"
            disabled={iniciandoSesion}
            className="w-full cursor-pointer rounded-xl bg-[#00B2E6] py-2.5 text-sm font-bold uppercase tracking-wider text-white shadow-md transition hover:bg-[#009BC9] disabled:opacity-60"
          >
            {iniciandoSesion ? "Verificando..." : "Ingresar al Panel"}
          </button>

          <div className="border-t border-[#3662B2]/25 pt-3 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 transition hover:text-[#00B2E6]"
            >
              ← Volver al Mapa Público (Vista Visitante)
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#CFDCE8] via-[#DCE5EE] to-[#C8D6E4] font-sans text-[#1e3a5f]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#3662B2]/25 bg-[#E8EFF6]/95 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#00B2E6]">
              Colbún S.A. • Panel de Administración Territorial
            </p>
            <h1 className="font-serif text-xl font-bold text-[#1e3a5f] md:text-2xl">
              Backoffice — {configMapa.tituloPrincipal}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRestaurarTodo}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#3662B2]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#1e3a5f] transition hover:border-[#00B2E6] hover:bg-[#DFE8F1]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#3662B2]" />
              Restaurar Base
            </button>

            {usuarioActivo?.correo && (
              <div className="hidden items-center gap-2 rounded-lg border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-1.5 text-xs sm:flex">
                <span className="h-2 w-2 rounded-full bg-[#8ABB2F]" />
                <span className="font-medium text-slate-600">{usuarioActivo.correo}</span>
                <span className="rounded bg-[#00B2E6]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#009BC9]">
                  {usuarioActivo.rol}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleCerrarSesion}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00B2E6] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-md transition hover:bg-[#009BC9]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir Mapa 3D
            </Link>
          </div>
        </div>

        {/* Navegación por Pestañas */}
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-6 pb-3">
          <button
            type="button"
            onClick={() => setTabActiva("hitos")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tabActiva === "hitos"
                ? "bg-[#00B2E6] text-white shadow-sm"
                : "text-slate-600 hover:bg-[#DFE8F1] hover:text-[#1e3a5f]"
            }`}
          >
            <MapPin className="h-4 w-4" />
            Hitos y Galerías ({hitos.length})
          </button>

          <button
            type="button"
            onClick={() => setTabActiva("categorias")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tabActiva === "categorias"
                ? "bg-[#00B2E6] text-white shadow-sm"
                : "text-slate-600 hover:bg-[#DFE8F1] hover:text-[#1e3a5f]"
            }`}
          >
            <Tag className="h-4 w-4" />
            Categorías del Mapa ({categorias.length})
          </button>

          <button
            type="button"
            onClick={() => setTabActiva("ajustes")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tabActiva === "ajustes"
                ? "bg-[#00B2E6] text-white shadow-sm"
                : "text-slate-600 hover:bg-[#DFE8F1] hover:text-[#1e3a5f]"
            }`}
          >
            <Settings className="h-4 w-4" />
            Ajustes Generales
          </button>
        </div>
      </header>

      {/* Alerta Central Institucional */}
      {alerta && (
        <div
          onClick={() => setAlerta(null)}
          className="animate-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`animate-modal-pop relative w-full max-w-md overflow-hidden rounded-3xl border bg-white p-7 text-center shadow-2xl ${
              alerta.tipo === "error"
                ? "border-rose-200"
                : alerta.tipo === "advertencia"
                ? "border-amber-200"
                : "border-[#00B2E6]/30"
            }`}
          >
            <div
              className={`absolute inset-x-0 top-0 h-1.5 ${
                alerta.tipo === "error"
                  ? "bg-gradient-to-r from-rose-500 via-red-400 to-rose-500"
                  : alerta.tipo === "advertencia"
                  ? "bg-gradient-to-r from-amber-400 via-[#FF8031] to-amber-400"
                  : "bg-gradient-to-r from-[#3662B2] via-[#00B2E6] to-[#8ABB2F]"
              }`}
            />

            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 ${
                alerta.tipo === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-500"
                  : alerta.tipo === "advertencia"
                  ? "border-amber-200 bg-amber-50 text-amber-500"
                  : "border-[#00B2E6]/30 bg-[#00B2E6]/10 text-[#00B2E6]"
              }`}
            >
              {alerta.tipo === "error" ? (
                <XCircle className="h-9 w-9" />
              ) : alerta.tipo === "advertencia" ? (
                <AlertTriangle className="h-9 w-9" />
              ) : (
                <CheckCircle2 className="h-9 w-9" />
              )}
            </div>

            <span
              className={`inline-block rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                alerta.tipo === "error"
                  ? "bg-rose-50 text-rose-600"
                  : alerta.tipo === "advertencia"
                  ? "bg-amber-50 text-amber-600"
                  : "bg-[#00B2E6]/10 text-[#009BC9]"
              }`}
            >
              {alerta.tipo === "error"
                ? "Acción No Permitida"
                : alerta.tipo === "advertencia"
                ? "Registro Actualizado"
                : "Operación Completada"}
            </span>

            <h3 className="mt-3 font-serif text-xl font-bold text-[#1e3a5f]">
              {alerta.titulo}
            </h3>

            {alerta.detalle && (
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {alerta.detalle}
              </p>
            )}

            <div className="mt-6">
              <button
                type="button"
                onClick={() => setAlerta(null)}
                className={`w-full cursor-pointer rounded-xl py-2.5 text-sm font-bold tracking-wide text-white transition ${
                  alerta.tipo === "error"
                    ? "bg-rose-600 hover:bg-rose-500"
                    : alerta.tipo === "advertencia"
                    ? "bg-amber-500 hover:bg-amber-600"
                    : "bg-[#00B2E6] hover:bg-[#009BC9]"
                }`}
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmación Estilizado */}
      {confirmacion && (
        <div
          onClick={() => setConfirmacion(null)}
          className="animate-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop relative w-full max-w-md overflow-hidden rounded-3xl border border-[#3662B2]/20 bg-white p-7 text-center shadow-2xl"
          >
            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 ${
                confirmacion.peligroso
                  ? "border-rose-200 bg-rose-50 text-rose-500"
                  : "border-[#00B2E6]/30 bg-[#00B2E6]/10 text-[#00B2E6]"
              }`}
            >
              <AlertTriangle className="h-9 w-9" />
            </div>

            <span className="inline-block rounded-full bg-[#00B2E6]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#009BC9]">
              Confirmar Acción
            </span>

            <h3 className="mt-3 font-serif text-xl font-bold text-[#1e3a5f]">
              {confirmacion.titulo}
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              {confirmacion.mensaje}
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmacion(null)}
                className="flex-1 cursor-pointer rounded-xl border border-[#3662B2]/25 bg-white py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-[#DFE8F1] hover:text-[#1e3a5f]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmacion.onConfirmar}
                className={`flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-bold text-white transition ${
                  confirmacion.peligroso
                    ? "bg-rose-600 hover:bg-rose-500"
                    : "bg-[#00B2E6] hover:bg-[#009BC9]"
                }`}
              >
                {confirmacion.textoConfirmar}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Tarjetas KPI */}
        <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#3662B2]">
                Hitos Activos
              </span>
              <MapPin className="h-5 w-5 text-[#00B2E6]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#1e3a5f]">{metricas.total}</p>
          </div>

          <div className="rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#3662B2]">
                Con Fotos Propias
              </span>
              <ImagePlus className="h-5 w-5 text-[#8ABB2F]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#1e3a5f]">{metricas.conFotos}</p>
          </div>

          <div className="rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#3662B2]">
                Con Modelo 3D
              </span>
              <Box className="h-5 w-5 text-[#00B2E6]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#1e3a5f]">{metricas.conModelo3D}</p>
          </div>

          <div className="rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#3662B2]">
                Categorías
              </span>
              <Layers className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#1e3a5f]">{metricas.totalCategorias}</p>
          </div>
        </section>

        {/* PESTAÑA 1: GESTIÓN DE HITOS E IMÁGENES */}
        {tabActiva === "hitos" && (
          <>
            <section className="flex flex-col gap-4 rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar hito por nombre, ID o descripción..."
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] py-2 pl-9 pr-4 text-sm text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00B2E6]/20"
                  />
                </div>

                <select
                  value={filtroCategoria}
                  onChange={(e) => setFiltroCategoria(e.target.value)}
                  className="rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] focus:border-[#00B2E6] focus:outline-none"
                >
                  <option value="Todas">Todas las categorías</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.nombre}>
                      {c.icono} {c.nombre}
                    </option>
                  ))}
                </select>

                <select
                  value={filtroSector}
                  onChange={(e) => setFiltroSector(e.target.value)}
                  className="rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] focus:border-[#00B2E6] focus:outline-none"
                >
                  <option value="Todos">Todos los sectores</option>
                  <option value="Santa Bárbara">Santa Bárbara</option>
                  <option value="Quilaco">Quilaco</option>
                  <option value="Confluencia Biobío">Confluencia Biobío</option>
                </select>
              </div>

              <button
                type="button"
                onClick={abrirModalCrear}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#00B2E6] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#009BC9]"
              >
                <Plus className="h-4 w-4" />
                Nuevo Hito Territorial
              </button>
            </section>

            <section className="mt-6 overflow-hidden rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-sm">
                  <thead className="border-b border-[#3662B2]/25 bg-[#DFE8F1] text-xs font-bold uppercase tracking-wider text-[#3662B2]">
                    <tr>
                      <th className="px-4 py-3.5">ID</th>
                      <th className="px-4 py-3.5">Hito</th>
                      <th className="px-4 py-3.5">Categoría</th>
                      <th className="px-4 py-3.5">Sector / Estado</th>
                      <th className="px-4 py-3.5">Galería</th>
                      <th className="px-4 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3662B2]/10">
                    {hitosFiltrados.map((feature) => {
                      const p = feature.properties;
                      const cantFotos = p.imagenes?.length || 0;
                      return (
                        <tr key={p.id_hito} className="transition hover:bg-[#DFE8F1]/70">
                          <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                            {p.id_hito}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-base"
                                style={{
                                  borderColor: p.color_hex,
                                  backgroundColor: `${p.color_hex}18`,
                                }}
                              >
                                {p.icono}
                              </span>
                              <div>
                                <p className="font-semibold text-[#1e3a5f]">{p.titulo}</p>
                                <p className="line-clamp-1 text-xs text-slate-500">
                                  {p.descripcion_corta}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                              style={{ backgroundColor: p.color_hex }}
                            >
                              {p.categoria}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-slate-600">{p.sector}</p>
                            <p className="text-[11px] font-medium text-[#6A991F]">
                              {p.estado_ruta || "Habilitado Todo el Año"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            {cantFotos > 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#8ABB2F]/30 bg-[#8ABB2F]/15 px-2.5 py-0.5 text-xs font-semibold text-[#5E881A]">
                                {cantFotos} foto(s)
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">Por defecto</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => abrirModalEditar(feature)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#3662B2]/20 bg-white px-3 py-1.5 text-xs font-medium text-[#1e3a5f] transition hover:border-[#00B2E6] hover:text-[#00B2E6]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Editar / Fotos
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEliminarHito(p.id_hito, p.titulo)}
                                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-500 transition hover:bg-rose-100"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* PESTAÑA 2: CATEGORÍAS PERSONALIZADAS DEL MAPA */}
        {tabActiva === "categorias" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleGuardarCategoria}
              className="h-fit space-y-4 rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center gap-2 border-b border-[#3662B2]/25 pb-3">
                <Palette className="h-5 w-5 text-[#00B2E6]" />
                <h2 className="font-serif text-lg font-bold text-[#1e3a5f]">
                  {editandoCatId ? "Editar Categoría" : "Crear Nueva Categoría"}
                </h2>
              </div>

              <p className="text-xs text-slate-500">
                {editandoCatId
                  ? "Modifica el nombre, color o ícono de la categoría seleccionada."
                  : "Las categorías creadas aquí aparecerán automáticamente como botones de filtro en la barra del Mapa 3D."}
              </p>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                  Nombre de la Categoría *
                </label>
                <input
                  type="text"
                  value={nuevaCatNombre}
                  onChange={(e) => setNuevaCatNombre(e.target.value)}
                  placeholder="Ej: Gastronomía, Cultura Pehuenche..."
                  className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                    Color Distintivo
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={nuevaCatColor}
                      onChange={(e) => setNuevaCatColor(e.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-lg border border-[#3662B2]/20 bg-white p-0.5"
                    />
                    <span className="font-mono text-xs text-slate-500">{nuevaCatColor}</span>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                    Ícono por defecto
                  </label>
                  <input
                    type="text"
                    value={nuevaCatIcono}
                    onChange={(e) => setNuevaCatIcono(e.target.value)}
                    maxLength={4}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-center text-lg text-[#1e3a5f] focus:border-[#00B2E6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 cursor-pointer rounded-xl bg-[#00B2E6] py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#009BC9]"
                >
                  {editandoCatId
                    ? "Guardar Cambios"
                    : "+ Agregar Categoría al Mapa"}
                </button>
                {editandoCatId && (
                  <button
                    type="button"
                    onClick={cancelarEdicionCategoria}
                    className="cursor-pointer rounded-xl border border-[#3662B2]/25 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-[#DFE8F1]"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-6 shadow-sm lg:col-span-7">
              <h2 className="mb-4 font-serif text-lg font-bold text-[#1e3a5f]">
                Categorías Activas en el Mapa
              </h2>
              <div className="space-y-3">
                {categorias.map((cat) => {
                  const cantidadHitos = hitos.filter(
                    (h) => h.properties.categoria === cat.nombre
                  ).length;
                  const estaEditando = editandoCatId === cat.id;
                  return (
                    <div
                      key={cat.id}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 transition ${
                        estaEditando
                          ? "border-[#00B2E6] bg-[#00B2E6]/10"
                          : "border-[#3662B2]/25 bg-[#DFE8F1]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-full text-lg text-white shadow-sm"
                          style={{ backgroundColor: cat.color_hex }}
                        >
                          {cat.icono}
                        </span>
                        <div>
                          <p className="font-bold text-[#1e3a5f]">{cat.nombre}</p>
                          <p className="text-xs text-slate-500">
                            {cantidadHitos} hito(s) asociados • Color {cat.color_hex}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => iniciarEdicionCategoria(cat)}
                          className="cursor-pointer rounded-lg border border-[#3662B2]/20 bg-white p-2 text-[#1e3a5f] transition hover:border-[#00B2E6] hover:text-[#00B2E6]"
                          title="Editar categoría"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarCategoria(cat)}
                          className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-500 transition hover:bg-rose-100"
                          title="Eliminar categoría"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 3: AJUSTES GENERALES DEL MAPA */}
        {tabActiva === "ajustes" && (
          <form
            onSubmit={handleGuardarConfiguracion}
            className="max-w-2xl space-y-5 rounded-2xl border border-[#3662B2]/25 bg-[#EEF3F8] p-6 shadow-sm"
          >
            <div className="flex items-center gap-2 border-b border-[#3662B2]/25 pb-3">
              <Compass className="h-5 w-5 text-[#00B2E6]" />
              <h2 className="font-serif text-lg font-bold text-[#1e3a5f]">
                Identidad y Textos del Mapa Interactivo
              </h2>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                Subtítulo Institucional (Cintillo superior)
              </label>
              <input
                type="text"
                value={configMapa.subtitulo}
                onChange={(e) => setConfigMapa({ ...configMapa, subtitulo: e.target.value })}
                className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] focus:border-[#00B2E6] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                Título Principal del Mapa
              </label>
              <input
                type="text"
                value={configMapa.tituloPrincipal}
                onChange={(e) =>
                  setConfigMapa({ ...configMapa, tituloPrincipal: e.target.value })
                }
                className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] focus:border-[#00B2E6] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#00B2E6] px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#009BC9]"
            >
              Guardar Ajustes del Mapa
            </button>
          </form>
        )}
      </main>

      {/* MODAL CREAR / EDITAR HITO + CARGA DE FOTOS */}
      {modalAbierto && form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#3662B2]/20 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#3662B2]/25 pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#00B2E6]">
                  {modoEdicion ? "Edición de Hito y Galería" : "Alta de Nuevo Punto Territorial"}
                </p>
                <h2 className="font-serif text-xl font-bold text-[#1e3a5f]">
                  {modoEdicion ? form.titulo : "Crear Hito en el Mapa"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                className="cursor-pointer rounded-lg border border-[#3662B2]/20 p-1.5 text-slate-500 hover:bg-[#DFE8F1] hover:text-[#1e3a5f]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarHito} className="mt-5 space-y-4">
              {errorForm && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-600">
                  {errorForm}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">ID Hito</label>
                  <input
                    type="text"
                    value={form.id_hito}
                    disabled={modoEdicion}
                    onChange={(e) => setForm({ ...form, id_hito: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">Categoría</label>
                  <select
                    value={form.categoria}
                    onChange={(e) => handleCategoriaHitoChange(e.target.value)}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f]"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.nombre}>
                        {c.icono} {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">Sector</label>
                  <select
                    value={form.sector}
                    onChange={(e) => setForm({ ...form, sector: e.target.value as SectorHito })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f]"
                  >
                    <option value="Santa Bárbara">Santa Bárbara</option>
                    <option value="Quilaco">Quilaco</option>
                    <option value="Confluencia Biobío">Confluencia Biobío</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                    Título del Hito *
                  </label>
                  <input
                    type="text"
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] focus:border-[#00B2E6] focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">Ícono</label>
                  <input
                    type="text"
                    value={form.icono}
                    onChange={(e) => setForm({ ...form, icono: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-center text-lg text-[#1e3a5f]"
                    maxLength={4}
                  />
                </div>
              </div>

              {/* SECCIÓN DE IMÁGENES DE GALERÍA */}
              <div className="space-y-3 rounded-xl border border-[#3662B2]/25 bg-[#DFE8F1] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#3662B2]">
                      Galería Multimedia del Hito ({form.imagenes.length} / 15)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Combina fotos subidas desde tu PC y enlaces directos de internet (URL).
                    </p>
                  </div>

                  {form.imagenes.length < 15 && (
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#00B2E6] bg-white px-3 py-1.5 text-xs font-bold text-[#009BC9] transition hover:bg-[#00B2E6] hover:text-white">
                      <ImagePlus className="h-4 w-4" />
                      {subiendoImagen ? "Procesando..." : "Subir desde PC"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleSubirImagenes}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {form.imagenes.length < 15 && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="url"
                        value={urlImagenInput}
                        onChange={(e) => setUrlImagenInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAgregarUrlImagen();
                          }
                        }}
                        placeholder="Pega aquí el enlace de una imagen (https://...)"
                        className="w-full rounded-lg border border-[#3662B2]/20 bg-white py-1.5 pl-8 pr-3 text-xs text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAgregarUrlImagen}
                      className="cursor-pointer rounded-lg border border-[#00B2E6]/40 bg-white px-3 py-1.5 text-xs font-bold text-[#009BC9] transition hover:bg-[#00B2E6] hover:text-white"
                    >
                      + Agregar Link
                    </button>
                  </div>
                )}

                {form.imagenes.length > 0 ? (
                  <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {form.imagenes.map((imgItem, idx) => {
                      const urlSegura =
                        typeof imgItem === "string" ? imgItem : imgItem?.url || "";
                      const tituloSeguro =
                        typeof imgItem === "string" ? "" : imgItem?.titulo || "";
                      const descSegura =
                        typeof imgItem === "string" ? "" : imgItem?.descripcion || "";
                      const audioImgSeguro =
                        typeof imgItem === "string" ? "" : imgItem?.audio_url || "";
                      const esLink =
                        urlSegura.startsWith("http") || urlSegura.startsWith("/");

                      return (
                        <div
                          key={idx}
                          className="flex flex-col gap-3 rounded-lg border border-[#3662B2]/25 bg-[#EEF3F8] p-2.5 sm:flex-row"
                        >
                          <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-md border border-[#3662B2]/25 bg-slate-100 sm:w-36">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={urlSegura}
                              alt={tituloSeguro || `Lámina ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute bottom-1 left-1 rounded bg-[#E8EFF6]/95 px-1.5 py-0.5 text-[9px] font-bold text-[#1e3a5f] shadow-sm">
                              #{String(idx + 1).padStart(2, "0")} • {esLink ? "URL" : "PC"}
                            </span>
                            <button
                              type="button"
                              onClick={() => quitarImagen(idx)}
                              className="absolute right-1 top-1 cursor-pointer rounded-full bg-rose-600 p-1 text-white hover:bg-rose-500"
                              title="Quitar foto"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="flex-1 space-y-2">
                            <input
                              type="text"
                              value={tituloSeguro}
                              onChange={(e) =>
                                actualizarMetaImagen(idx, "titulo", e.target.value)
                              }
                              placeholder={`Título de la imagen #${idx + 1}`}
                              className="w-full rounded border border-[#3662B2]/20 bg-[#DFE8F1] px-2.5 py-1 text-xs font-semibold text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:outline-none"
                            />
                            <textarea
                              rows={2}
                              value={descSegura}
                              onChange={(e) =>
                                actualizarMetaImagen(idx, "descripcion", e.target.value)
                              }
                              placeholder="Escribe aquí la descripción específica de esta fotografía..."
                              className="w-full rounded border border-[#3662B2]/20 bg-[#DFE8F1] px-2.5 py-1 text-xs text-slate-600 placeholder-slate-400 focus:border-[#00B2E6] focus:outline-none"
                            />

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#00B2E6]/40 bg-[#00B2E6]/10 px-2.5 py-1 text-[11px] font-semibold text-[#009BC9] transition hover:bg-[#00B2E6] hover:text-white">
                                <Volume2 className="h-3 w-3" />
                                {audioImgSeguro ? "Cambiar MP3" : "Audio de foto"}
                                <input
                                  type="file"
                                  accept="audio/*"
                                  onChange={(e) => handleSubirAudioImagen(idx, e)}
                                  className="hidden"
                                />
                              </label>
                              <input
                                type="text"
                                value={audioImgSeguro}
                                onChange={(e) =>
                                  actualizarMetaImagen(idx, "audio_url", e.target.value)
                                }
                                placeholder="O URL de audio para esta foto..."
                                className="min-w-[140px] flex-1 rounded border border-[#3662B2]/20 bg-[#DFE8F1] px-2 py-1 text-[11px] text-slate-600 placeholder-slate-400 focus:border-[#00B2E6] focus:outline-none"
                              />
                              {audioImgSeguro && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    actualizarMetaImagen(idx, "audio_url", "")
                                  }
                                  className="cursor-pointer rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-100"
                                >
                                  Quitar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-[#3662B2]/25 bg-white py-5 text-center text-xs text-slate-500">
                    Sin fotos personalizadas (el mapa mostrará las 3 láminas ilustrativas por defecto).
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                  Descripción Corta *
                </label>
                <input
                  type="text"
                  value={form.descripcion_corta}
                  onChange={(e) => setForm({ ...form, descripcion_corta: e.target.value })}
                  className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] focus:border-[#00B2E6] focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-[#1e3a5f]">
                  Contenido Didáctico *
                </label>

                <div className="space-y-3 rounded-xl border border-[#3662B2]/25 bg-[#DFE8F1] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3662B2]">
                        <Volume2 className="h-4 w-4 text-[#00B2E6]" />
                        Audioguía del Hito (Opcional)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Si lo dejas vacío, el hito no mostrará reproductor de audioguía en el mapa.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#00B2E6] bg-white px-3 py-1.5 text-xs font-bold text-[#009BC9] transition hover:bg-[#00B2E6] hover:text-white">
                        {subiendoAudio ? "Cargando..." : "Subir MP3"}
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={handleSubirAudio}
                          className="hidden"
                        />
                      </label>

                      {form.audio_url && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, audio_url: "", audio_titulo: "" })}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Quitar Audio
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={form.audio_titulo}
                      onChange={(e) => setForm({ ...form, audio_titulo: e.target.value })}
                      placeholder="Título del audio (ej: Audioguía de Sala)"
                      className="w-full rounded-lg border border-[#3662B2]/20 bg-white px-3 py-1.5 text-xs text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={form.audio_url}
                      onChange={(e) => setForm({ ...form, audio_url: e.target.value })}
                      placeholder="O pega ruta / URL del audio (/audios/hito.mp3 o https://...)"
                      className="w-full rounded-lg border border-[#3662B2]/20 bg-white px-3 py-1.5 text-xs text-[#1e3a5f] placeholder-slate-400 focus:border-[#00B2E6] focus:outline-none"
                    />
                  </div>

                  {form.audio_url && (
                    <audio controls src={form.audio_url} className="h-9 w-full rounded-lg" />
                  )}
                </div>

                <textarea
                  rows={3}
                  value={form.contenido_didactico}
                  onChange={(e) => setForm({ ...form, contenido_didactico: e.target.value })}
                  className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f] focus:border-[#00B2E6] focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                    Horario de Acceso
                  </label>
                  <input
                    type="text"
                    value={form.horario_acceso}
                    onChange={(e) => setForm({ ...form, horario_acceso: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                    Estado de Ruta
                  </label>
                  <select
                    value={form.estado_ruta}
                    onChange={(e) => setForm({ ...form, estado_ruta: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 text-sm text-[#1e3a5f]"
                  >
                    <option value="Habilitado Todo el Año">Habilitado Todo el Año</option>
                    <option value="Abierto en Temporada Estival">Abierto en Temporada Estival</option>
                    <option value="Acceso Guiado / Delegaciones">Acceso Guiado / Delegaciones</option>
                    <option value="En Mantención Temporal">En Mantención Temporal</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">Longitud</label>
                  <input
                    type="text"
                    value={form.longitud}
                    onChange={(e) => setForm({ ...form, longitud: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 font-mono text-sm text-[#1e3a5f]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">Latitud</label>
                  <input
                    type="text"
                    value={form.latitud}
                    onChange={(e) => setForm({ ...form, latitud: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 font-mono text-sm text-[#1e3a5f]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1e3a5f]">
                    Modelo 3D (.glb)
                  </label>
                  <input
                    type="text"
                    value={form.modelo_3d}
                    onChange={(e) => setForm({ ...form, modelo_3d: e.target.value })}
                    className="w-full rounded-xl border border-[#3662B2]/20 bg-[#DFE8F1] px-3 py-2 font-mono text-xs text-[#1e3a5f]"
                    placeholder="/uploads/modelos/..."
                  />
                </div>
              </div>

              <MiniMapaSelector
                latitud={form.latitud}
                longitud={form.longitud}
                titulo={form.titulo}
                colorHex={form.color_hex}
                icono={form.icono}
                hitosExistentes={hitos}
                idHitoActual={modoEdicion ? form.id_hito : undefined}
                onChangeCoordenadas={(lat, lon) =>
                  setForm({ ...form, latitud: lat, longitud: lon })
                }
              />

              <div className="flex items-center justify-end gap-3 border-t border-[#3662B2]/25 pt-4">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="cursor-pointer rounded-xl border border-[#3662B2]/25 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-[#DFE8F1] hover:text-[#1e3a5f]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-[#00B2E6] px-5 py-2 text-sm font-bold text-white shadow-md hover:bg-[#009BC9]"
                >
                  {modoEdicion ? "Guardar Cambios" : "Crear Hito"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}