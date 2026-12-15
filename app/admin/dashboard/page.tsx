"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  procesarAudioArchivo,
  procesarImagenArchivo,
  restaurarTodoOriginal,
  sincronizarHitoConBD,
  eliminarHitoDeBD,
  cargarHitosAngosturaDesdeAPI,
  type CategoriaItem,
  type ConfigMapa,
  type HitoExtendido,
  type ImagenGaleria,
} from "@/lib/hitosStore";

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

  // Formulario Nueva Categoría
  const [nuevaCatNombre, setNuevaCatNombre] = useState("");
  const [nuevaCatColor, setNuevaCatColor] = useState("#FF8031");
  const [nuevaCatIcono, setNuevaCatIcono] = useState("✨");


  useEffect(() => {
    // Cargar hitos desde la BD (tabla hito_angostura) y sincronizar localStorage
    cargarHitosAngosturaDesdeAPI().then(() => {
      setHitos(obtenerHitos());
    });
    setCategorias(obtenerCategorias());
    setConfigMapa(obtenerConfigMapa());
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
      const procesadas = await Promise.all(archivos.map((file) => procesarImagenArchivo(file)));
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
    } catch {
      setErrorForm("No se pudo procesar una de las imágenes. Intenta con JPG o PNG.");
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
      const dataUrl = await procesarAudioArchivo(file);
      actualizarMetaImagen(index, "audio_url", dataUrl);
      mostrarNotificacion(
        "Audio de Lámina Cargado",
        "exito",
        `El relato sonoro quedó asociado a la fotografía #${String(index + 1).padStart(2, "0")}.`
      );
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : "No se pudo cargar el audio de la imagen."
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
      const dataUrl = await procesarAudioArchivo(archivo);
      setForm({
        ...form,
        audio_url: dataUrl,
        audio_titulo: form.audio_titulo || archivo.name.replace(/\.[^/.]+$/, ""),
      });
      mostrarNotificacion(
        "Audioguía Principal Cargada",
        "exito",
        `El archivo "${archivo.name}" quedó listo para reproducirse en sala.`
      );
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : "No se pudo procesar el archivo de audio."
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
  const handleCrearCategoria = (e: React.FormEvent) => {
    e.preventDefault();
    const nombreLimpio = nuevaCatNombre.trim();
    if (!nombreLimpio) return;

    if (categorias.some((c) => c.nombre.toLowerCase() === nombreLimpio.toLowerCase())) {
      mostrarNotificacion(
        "Categoría Duplicada",
        "error",
        `Ya existe una categoría llamada "${nombreLimpio}" en el sistema.`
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
    setNuevaCatNombre("");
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
      <div className="flex min-h-screen items-center justify-center bg-[#0a111a] text-xs uppercase tracking-[0.25em] text-[#00B2E6]">
        Verificando sesión...
      </div>
    );
  }

  if (!autorizado) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a111a] px-4 text-slate-100">
        <form
          onSubmit={handleLoginAdmin}
          className="w-full max-w-md rounded-2xl border border-[#00B2E6]/40 bg-[#0b111c] p-8 shadow-2xl space-y-5"
        >
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#00B2E6] bg-[#00B2E6]/15 text-[#00B2E6] mb-3">
              <Lock className="h-6 w-6" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#00B2E6]">
              Colbún S.A. • Acceso Restringido
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-white">
              Backoffice Territorial
            </h1>
            <p className="mt-1 text-xs text-[#706F6F]">
              Inicia sesión con tu cuenta autorizada para gestionar hitos y contenidos.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#706F6F] mb-1.5">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#706F6F]" />
              <input
                type="email"
                value={correoInput}
                onChange={(e) => setCorreoInput(e.target.value)}
                placeholder="admin@angostura.local"
                className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#706F6F] mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <input
                type={mostrarPassword ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] py-2.5 pl-4 pr-10 text-sm text-white placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setMostrarPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#706F6F] hover:text-[#00B2E6] cursor-pointer"
                tabIndex={-1}
              >
                {mostrarPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorLogin && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-3.5 py-2 text-xs text-red-300">
              {errorLogin}
            </div>
          )}

          <button
            type="submit"
            disabled={iniciandoSesion}
            className="w-full rounded-lg bg-[#00B2E6] py-2.5 text-sm font-bold uppercase tracking-wider text-[#0a111a] hover:bg-[#3662B2] disabled:opacity-60 transition cursor-pointer"
          >
            {iniciandoSesion ? "Verificando..." : "Ingresar al Panel"}
          </button>

          <div className="pt-2 text-center border-t border-[#3662B2]">
            <Link href="/" className="text-xs text-[#706F6F] hover:text-[#00B2E6] transition">
              ← Volver al Mapa Público (Vista Visitante)
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a111a] text-white font-sans">
      {/* Header */}
      <header className="border-b border-[#3662B2]/50 bg-[#0b111c]/95 sticky top-0 z-20 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#00B2E6]">
              Colbún S.A. • Panel de Administración Territorial
            </p>
            <h1 className="font-serif text-xl md:text-2xl font-bold text-white">
              Backoffice — {configMapa.tituloPrincipal}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRestaurarTodo}
              className="inline-flex items-center gap-2 rounded-lg border border-[#3662B2] bg-[#0a111a] px-3.5 py-2 text-xs font-semibold text-[#706F6F] hover:border-[#00B2E6] hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar Base
            </button>

            {usuarioActivo?.correo && (
              <div className="hidden sm:flex items-center gap-2 rounded-lg border border-[#00B2E6]/30 bg-[#0a111a] px-3 py-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-[#8ABB2F]" />
                <span className="text-[#706F6F] font-medium">{usuarioActivo.correo}</span>
                <span className="rounded bg-[#00B2E6]/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#00B2E6]">
                  {usuarioActivo.rol}
                </span>
              </div>
            )}
            
            <button
              type="button"
              onClick={handleCerrarSesion}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-900/40 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00B2E6] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0a111a] hover:bg-[#3662B2] transition shadow-lg"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir Mapa 3D
            </Link>
          </div>
        </div>

        {/* Navegación por Pestañas */}
        <div className="mx-auto flex max-w-7xl gap-2 px-6 pb-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTabActiva("hitos")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              tabActiva === "hitos"
                ? "bg-[#00B2E6]/20 text-white border border-[#00B2E6]"
                : "text-[#706F6F] hover:text-white hover:bg-[#3662B2]/20"
            }`}
          >
            <MapPin className="h-4 w-4" />
            Hitos y Galerías ({hitos.length})
          </button>

          <button
            type="button"
            onClick={() => setTabActiva("categorias")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              tabActiva === "categorias"
                ? "bg-[#00B2E6]/20 text-white border border-[#00B2E6]"
                : "text-[#706F6F] hover:text-white hover:bg-[#3662B2]/20"
            }`}
          >
            <Tag className="h-4 w-4" />
            Categorías del Mapa ({categorias.length})
          </button>

          <button
            type="button"
            onClick={() => setTabActiva("ajustes")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              tabActiva === "ajustes"
                ? "bg-[#00B2E6]/20 text-white border border-[#00B2E6]"
                : "text-[#706F6F] hover:text-white hover:bg-[#3662B2]/20"
            }`}
          >
            <Settings className="h-4 w-4" />
            Ajustes Generales
          </button>
        </div>
      </header>

{/* Alerta Central Institucional (Estilo SweetAlert) */}
      {alerta && (
        <div
          onClick={() => setAlerta(null)}
          className="animate-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`animate-modal-pop relative w-full max-w-md overflow-hidden rounded-3xl border bg-gradient-to-b from-[#0b111c] via-[#0a111a] to-[#0a111a] p-7 text-center shadow-[0_25px_70px_rgba(0,0,0,0.9)] ${
              alerta.tipo === "error"
                ? "border-red-500/60"
                : alerta.tipo === "advertencia"
                ? "border-[#FFCD00]/60"
                : "border-[#00B2E6]/70"
            }`}
          >
            {/* Franja superior luminosa */}
            <div
              className={`absolute inset-x-0 top-0 h-1.5 ${
                alerta.tipo === "error"
                  ? "bg-gradient-to-r from-red-600 via-rose-400 to-red-600"
                  : alerta.tipo === "advertencia"
                  ? "bg-gradient-to-r from-[#FFCD00] via-[#FF8031] to-[#FFCD00]"
                  : "bg-gradient-to-r from-[#3662B2] via-[#00B2E6] to-[#8ABB2F]"
              }`}
            />

            {/* Ícono central grande con halo */}
            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-lg ${
                alerta.tipo === "error"
                  ? "border-red-500/50 bg-red-500/15 text-red-400 shadow-red-500/20"
                  : alerta.tipo === "advertencia"
                  ? "border-[#FFCD00]/50 bg-[#FFCD00]/15 text-[#FFCD00] shadow-[#FFCD00]/25"
                  : "border-[#00B2E6]/60 bg-[#00B2E6]/15 text-[#00B2E6] shadow-[#00B2E6]/25"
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

            {/* Etiqueta de estado */}
            <span
              className={`inline-block rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                alerta.tipo === "error"
                  ? "bg-red-500/20 text-red-300"
                  : alerta.tipo === "advertencia"
                  ? "bg-[#FFCD00]/20 text-[#FFCD00]"
                  : "bg-[#00B2E6]/20 text-[#00B2E6]"
              }`}
            >
              {alerta.tipo === "error"
                ? "Acción No Permitida"
                : alerta.tipo === "advertencia"
                ? "Registro Actualizado"
                : "Operación Completada"}
            </span>

            {/* Título y descripción */}
            <h3 className="mt-3 font-serif text-xl font-bold text-white">
              {alerta.titulo}
            </h3>

            {alerta.detalle && (
              <p className="mt-2 text-sm leading-relaxed text-[#706F6F]">
                {alerta.detalle}
              </p>
            )}

            {/* Botón Continuar */}
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setAlerta(null)}
                className={`w-full rounded-xl py-2.5 text-sm font-bold tracking-wide transition cursor-pointer ${
                  alerta.tipo === "error"
                    ? "bg-red-600 text-white hover:bg-red-500"
                    : alerta.tipo === "advertencia"
                    ? "bg-[#FFCD00] text-[#0a111a] hover:bg-[#FF8031]"
                    : "bg-[#00B2E6] text-[#0a111a] hover:bg-[#3662B2]"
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
          className="animate-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop relative w-full max-w-md overflow-hidden rounded-3xl border border-[#00B2E6]/50 bg-gradient-to-b from-[#0b111c] to-[#0a111a] p-7 text-center shadow-[0_25px_70px_rgba(0,0,0,0.9)]"
          >
            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-lg ${
                confirmacion.peligroso
                  ? "border-red-500/50 bg-red-500/15 text-red-400 shadow-red-500/20"
                  : "border-[#00B2E6]/50 bg-[#00B2E6]/15 text-[#00B2E6]"
              }`}
            >
              <AlertTriangle className="h-9 w-9" />
            </div>

            <span className="inline-block rounded-full bg-[#00B2E6]/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#00B2E6]">
              Confirmar Acción
            </span>

            <h3 className="mt-3 font-serif text-xl font-bold text-white">
              {confirmacion.titulo}
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-[#706F6F]">
              {confirmacion.mensaje}
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmacion(null)}
                className="flex-1 rounded-xl border border-[#3662B2] py-2.5 text-sm font-semibold text-[#706F6F] transition hover:bg-[#3662B2]/20 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmacion.onConfirmar}
                className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition cursor-pointer ${
                  confirmacion.peligroso
                    ? "bg-red-600 text-white hover:bg-red-500"
                    : "bg-[#00B2E6] text-[#0a111a] hover:bg-[#3662B2]"
                }`}
              >
                {confirmacion.textoConfirmar}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmación Estilizado */}
      {confirmacion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#00B2E6]/50 bg-[#0b111c] p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                  confirmacion.peligroso
                    ? "border-red-500/50 bg-red-500/15 text-red-400"
                    : "border-[#00B2E6]/50 bg-[#00B2E6]/15 text-[#00B2E6]"
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-white">
                  {confirmacion.titulo}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#706F6F]">
                  {confirmacion.mensaje}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#3662B2] pt-4">
              <button
                type="button"
                onClick={() => setConfirmacion(null)}
                className="rounded-lg border border-[#3662B2] px-4 py-2 text-xs font-semibold text-[#706F6F] hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmacion.onConfirmar}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  confirmacion.peligroso
                    ? "bg-red-600 text-white hover:bg-red-500"
                    : "bg-[#00B2E6] text-[#0a111a] hover:bg-[#3662B2]"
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
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4 mb-8">
          <div className="rounded-xl border border-[#00B2E6]/25 bg-[#0b111c] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#706F6F]">Hitos Activos</span>
              <MapPin className="h-5 w-5 text-[#00B2E6]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-white">{metricas.total}</p>
          </div>

          <div className="rounded-xl border border-[#8ABB2F]/25 bg-[#0b111c] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#706F6F]">Con Fotos Propias</span>
              <ImagePlus className="h-5 w-5 text-[#8ABB2F]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-white">{metricas.conFotos}</p>
          </div>

          <div className="rounded-xl border border-[#3662B2]/25 bg-[#0b111c] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#706F6F]">Con Modelo 3D</span>
              <Box className="h-5 w-5 text-[#00B2E6]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-white">{metricas.conModelo3D}</p>
          </div>

          <div className="rounded-xl border border-[#FFCD00]/25 bg-[#0b111c] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#706F6F]">Categorías</span>
              <Layers className="h-5 w-5 text-[#FFCD00]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-white">{metricas.totalCategorias}</p>
          </div>
        </section>

        {/* ========================================================= */}
        {/* PESTAÑA 1: GESTIÓN DE HITOS E IMÁGENES                    */}
        {/* ========================================================= */}
        {tabActiva === "hitos" && (
          <>
            <section className="flex flex-col gap-4 rounded-xl border border-[#3662B2] bg-[#0b111c] p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#706F6F]" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar hito por nombre, ID o descripción..."
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] py-2 pl-9 pr-4 text-sm text-white placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                  />
                </div>

                <select
                  value={filtroCategoria}
                  onChange={(e) => setFiltroCategoria(e.target.value)}
                  className="rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white focus:border-[#00B2E6] focus:outline-none"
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
                  className="rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white focus:border-[#00B2E6] focus:outline-none"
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
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00B2E6] px-5 py-2.5 text-sm font-bold text-[#0a111a] hover:bg-[#3662B2] transition cursor-pointer shadow-lg"
              >
                <Plus className="h-4 w-4" />
                Nuevo Hito Territorial
              </button>
            </section>

            <section className="mt-6 overflow-hidden rounded-xl border border-[#3662B2] bg-[#0b111c] shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-sm">
                  <thead className="border-b border-[#3662B2] bg-[#0a111a] text-xs uppercase tracking-wider text-[#00B2E6]">
                    <tr>
                      <th className="px-4 py-3.5">ID</th>
                      <th className="px-4 py-3.5">Hito</th>
                      <th className="px-4 py-3.5">Categoría</th>
                      <th className="px-4 py-3.5">Sector / Estado</th>
                      <th className="px-4 py-3.5">Galería</th>
                      <th className="px-4 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3662B2]/50">
                    {hitosFiltrados.map((feature) => {
                      const p = feature.properties;
                      const cantFotos = p.imagenes?.length || 0;
                      return (
                        <tr key={p.id_hito} className="hover:bg-[#3662B2]/10 transition">
                          <td className="px-4 py-3.5 font-mono text-xs text-[#706F6F]">{p.id_hito}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-base"
                                style={{
                                  borderColor: p.color_hex,
                                  backgroundColor: `${p.color_hex}22`,
                                }}
                              >
                                {p.icono}
                              </span>
                              <div>
                                <p className="font-semibold text-white">{p.titulo}</p>
                                <p className="line-clamp-1 text-xs text-[#706F6F]">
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
                            <p className="text-[#706F6F]">{p.sector}</p>
                            <p className="text-[11px] text-[#8ABB2F]">
                              {p.estado_ruta || "Habilitado Todo el Año"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            {cantFotos > 0 ? (
                              <span className="inline-flex items-center gap-1 rounded bg-[#8ABB2F]/15 px-2.5 py-0.5 text-xs font-medium text-[#8ABB2F] border border-[#8ABB2F]/30">
                                {cantFotos} foto(s)
                              </span>
                            ) : (
                              <span className="text-xs text-[#706F6F]">Por defecto</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => abrirModalEditar(feature)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-1.5 text-xs font-medium text-[#706F6F] hover:border-[#00B2E6] hover:text-[#00B2E6] transition cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Editar / Fotos
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEliminarHito(p.id_hito, p.titulo)}
                                className="inline-flex items-center justify-center rounded-lg border border-[#3662B2] bg-[#0a111a] p-1.5 text-[#706F6F] hover:border-red-500 hover:text-red-400 transition cursor-pointer"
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

        {/* ========================================================= */}
        {/* PESTAÑA 2: CATEGORÍAS PERSONALIZADAS DEL MAPA             */}
        {/* ========================================================= */}
        {tabActiva === "categorias" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCrearCategoria}
              className="lg:col-span-5 rounded-xl border border-[#00B2E6]/30 bg-[#0b111c] p-6 space-y-4 h-fit"
            >
              <div className="flex items-center gap-2 border-b border-[#3662B2] pb-3">
                <Palette className="h-5 w-5 text-[#00B2E6]" />
                <h2 className="font-serif text-lg font-bold text-white">Crear Nueva Categoría</h2>
              </div>

              <p className="text-xs text-[#706F6F]">
                Las categorías creadas aquí aparecerán automáticamente como botones de filtro en la
                barra superior del Mapa 3D.
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                  Nombre de la Categoría *
                </label>
                <input
                  type="text"
                  value={nuevaCatNombre}
                  onChange={(e) => setNuevaCatNombre(e.target.value)}
                  placeholder="Ej: Gastronomía, Cultura Pehuenche..."
                  className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                    Color Distintivo
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={nuevaCatColor}
                      onChange={(e) => setNuevaCatColor(e.target.value)}
                      className="h-10 w-14 cursor-pointer rounded border border-[#3662B2] bg-[#0a111a]"
                    />
                    <span className="font-mono text-xs text-[#706F6F]">{nuevaCatColor}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                    Ícono por defecto
                  </label>
                  <input
                    type="text"
                    value={nuevaCatIcono}
                    onChange={(e) => setNuevaCatIcono(e.target.value)}
                    maxLength={4}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-center text-lg text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#00B2E6] py-2.5 text-sm font-bold text-[#0a111a] hover:bg-[#3662B2] transition cursor-pointer"
              >
                + Agregar Categoría al Mapa
              </button>
            </form>

            <div className="lg:col-span-7 rounded-xl border border-[#3662B2] bg-[#0b111c] p-6">
              <h2 className="font-serif text-lg font-bold text-white mb-4">
                Categorías Activas en el Mapa
              </h2>
              <div className="space-y-3">
                {categorias.map((cat) => {
                  const cantidadHitos = hitos.filter(
                    (h) => h.properties.categoria === cat.nombre
                  ).length;
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between rounded-xl border border-[#3662B2] bg-[#0a111a] px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-full text-lg text-white shadow"
                          style={{ backgroundColor: cat.color_hex }}
                        >
                          {cat.icono}
                        </span>
                        <div>
                          <p className="font-bold text-white">{cat.nombre}</p>
                          <p className="text-xs text-[#706F6F]">
                            {cantidadHitos} hito(s) asociados • Color {cat.color_hex}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEliminarCategoria(cat)}
                        className="rounded-lg border border-[#3662B2] p-2 text-[#706F6F] hover:border-red-500 hover:text-red-400 transition cursor-pointer"
                        title="Eliminar categoría"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PESTAÑA 3: AJUSTES GENERALES DEL MAPA                     */}
        {/* ========================================================= */}
        {tabActiva === "ajustes" && (
          <form
            onSubmit={handleGuardarConfiguracion}
            className="max-w-2xl rounded-xl border border-[#00B2E6]/30 bg-[#0b111c] p-6 space-y-5"
          >
            <div className="flex items-center gap-2 border-b border-[#3662B2] pb-3">
              <Compass className="h-5 w-5 text-[#00B2E6]" />
              <h2 className="font-serif text-lg font-bold text-white">
                Identidad y Textos del Mapa Interactivo
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                Subtítulo Institucional (Cintillo superior)
              </label>
              <input
                type="text"
                value={configMapa.subtitulo}
                onChange={(e) => setConfigMapa({ ...configMapa, subtitulo: e.target.value })}
                className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                Título Principal del Mapa
              </label>
              <input
                type="text"
                value={configMapa.tituloPrincipal}
                onChange={(e) =>
                  setConfigMapa({ ...configMapa, tituloPrincipal: e.target.value })
                }
                className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-[#00B2E6] px-6 py-2.5 text-sm font-bold text-[#0a111a] hover:bg-[#3662B2] transition cursor-pointer"
            >
              Guardar Ajustes del Mapa
            </button>
          </form>
        )}
      </main>

      {/* ========================================================= */}
      {/* MODAL CREAR / EDITAR HITO + CARGA DE FOTOS                */}
      {/* ========================================================= */}
      {modalAbierto && form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#00B2E6]/50 bg-[#0b111c] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#3662B2] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#00B2E6]">
                  {modoEdicion ? "Edición de Hito y Galería" : "Alta de Nuevo Punto Territorial"}
                </p>
                <h2 className="font-serif text-xl font-bold text-white">
                  {modoEdicion ? form.titulo : "Crear Hito en el Mapa"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                className="rounded-lg border border-[#3662B2] p-1.5 text-[#706F6F] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarHito} className="mt-5 space-y-4">
              {errorForm && (
                <div className="rounded-lg border border-red-500/50 bg-red-950/50 px-4 py-2.5 text-xs text-red-200">
                  {errorForm}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">ID Hito</label>
                  <input
                    type="text"
                    value={form.id_hito}
                    disabled={modoEdicion}
                    onChange={(e) => setForm({ ...form, id_hito: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">Categoría</label>
                  <select
                    value={form.categoria}
                    onChange={(e) => handleCategoriaHitoChange(e.target.value)}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.nombre}>
                        {c.icono} {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">Sector</label>
                  <select
                    value={form.sector}
                    onChange={(e) => setForm({ ...form, sector: e.target.value as SectorHito })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
                  >
                    <option value="Santa Bárbara">Santa Bárbara</option>
                    <option value="Quilaco">Quilaco</option>
                    <option value="Confluencia Biobío">Confluencia Biobío</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                    Título del Hito *
                  </label>
                  <input
                    type="text"
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">Ícono</label>
                  <input
                    type="text"
                    value={form.icono}
                    onChange={(e) => setForm({ ...form, icono: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-center text-lg text-white"
                    maxLength={4}
                  />
                </div>
              </div>

              {/* SECCIÓN DE IMÁGENES DE GALERÍA (MÁX. 15: LOCALES + LINKS) */}
              <div className="rounded-xl border border-[#00B2E6]/30 bg-[#0a111a] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#00B2E6]">
                      Galería Multimedia del Hito ({form.imagenes.length} / 15)
                    </p>
                    <p className="text-[11px] text-[#706F6F]">
                      Combina fotos subidas desde tu PC y enlaces directos de internet (URL).
                    </p>
                  </div>

                  {form.imagenes.length < 15 && (
                    <label className="inline-flex items-center gap-2 rounded-lg bg-[#00B2E6]/20 border border-[#00B2E6] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#00B2E6] hover:text-[#0a111a] transition cursor-pointer">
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

                {/* Input para agregar imagen por Link (URL) */}
                {form.imagenes.length < 15 && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#706F6F]" />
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
                        className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] py-1.5 pl-8 pr-3 text-xs text-white placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAgregarUrlImagen}
                      className="rounded-lg border border-[#00B2E6]/50 bg-[#0a111a] px-3 py-1.5 text-xs font-bold text-[#00B2E6] hover:bg-[#00B2E6] hover:text-[#0a111a] transition cursor-pointer"
                    >
                      + Agregar Link
                    </button>
                  </div>
                )}

                {form.imagenes.length > 0 ? (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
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
                          className="flex flex-col sm:flex-row gap-3 rounded-lg border border-[#3662B2] bg-[#0a111a] p-2.5"
                        >
                          <div className="relative h-24 w-full sm:w-36 shrink-0 overflow-hidden rounded-md border border-[#3662B2] bg-black">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={urlSegura}
                              alt={tituloSeguro || `Lámina ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute bottom-1 left-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold text-[#00B2E6]">
                              #{String(idx + 1).padStart(2, "0")} • {esLink ? "URL" : "PC"}
                            </span>
                            <button
                              type="button"
                              onClick={() => quitarImagen(idx)}
                              className="absolute top-1 right-1 rounded-full bg-red-600 p-1 text-white hover:bg-red-500 cursor-pointer"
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
                              className="w-full rounded border border-[#3662B2] bg-[#0b111c] px-2.5 py-1 text-xs font-semibold text-white placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                            />
                            <textarea
                      rows={2}
                      value={descSegura}
                      onChange={(e) =>
                        actualizarMetaImagen(idx, "descripcion", e.target.value)
                      }
                      placeholder="Escribe aquí la descripción específica de esta fotografía..."
                      className="w-full rounded border border-[#3662B2] bg-[#0b111c] px-2.5 py-1 text-xs text-[#706F6F] placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <label className="inline-flex items-center gap-1.5 rounded border border-[#00B2E6]/60 bg-[#00B2E6]/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00B2E6] hover:text-[#0a111a] cursor-pointer transition">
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
                        className="flex-1 min-w-[140px] rounded border border-[#3662B2] bg-[#0b111c] px-2 py-1 text-[11px] text-[#706F6F] placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                      />
                      {audioImgSeguro && (
                        <button
                          type="button"
                          onClick={() =>
                            actualizarMetaImagen(idx, "audio_url", "")
                          }
                          className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1 text-[11px] text-red-400 hover:bg-red-600 hover:text-white cursor-pointer"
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
                  <div className="rounded-lg border border-dashed border-[#3662B2] py-5 text-center text-xs text-[#706F6F]">
                    Sin fotos personalizadas (el mapa mostrará las 3 láminas ilustrativas por defecto).
                  </div>
                )}

              </div>

              <div>
                <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                  Descripción Corta *
                </label>
                <input
                  type="text"
                  value={form.descripcion_corta}
                  onChange={(e) => setForm({ ...form, descripcion_corta: e.target.value })}
                  className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                  Contenido Didáctico *
                </label>
                
                {/* SECCIÓN DE AUDIOGUÍA DEL HITO */}
              <div className="rounded-xl border border-[#00B2E6]/30 bg-[#0a111a] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#00B2E6] flex items-center gap-1.5">
                      <Volume2 className="h-4 w-4" />
                      Audioguía del Hito (Opcional)
                    </p>
                    <p className="text-[11px] text-[#706F6F]">
                      Si lo dejas vacío, el hito no mostrará reproductor de audioguía en el mapa.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-lg bg-[#00B2E6]/20 border border-[#00B2E6] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#00B2E6] hover:text-[#0a111a] transition cursor-pointer">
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
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white transition cursor-pointer"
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
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-1.5 text-xs text-white placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={form.audio_url}
                    onChange={(e) => setForm({ ...form, audio_url: e.target.value })}
                    placeholder="O pega ruta / URL del audio (/audios/hito.mp3 o https://...)"
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-1.5 text-xs text-white placeholder-[#706F6F] focus:border-[#00B2E6] focus:outline-none"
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
                  className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                    Horario de Acceso
                  </label>
                  <input
                    type="text"
                    value={form.horario_acceso}
                    onChange={(e) => setForm({ ...form, horario_acceso: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                    Estado de Ruta
                  </label>
                  <select
                    value={form.estado_ruta}
                    onChange={(e) => setForm({ ...form, estado_ruta: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 text-sm text-white"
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
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">Longitud</label>
                  <input
                    type="text"
                    value={form.longitud}
                    onChange={(e) => setForm({ ...form, longitud: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">Latitud</label>
                  <input
                    type="text"
                    value={form.latitud}
                    onChange={(e) => setForm({ ...form, latitud: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#706F6F] mb-1">
                    Modelo 3D (.glb)
                  </label>
                  <input
                    type="text"
                    value={form.modelo_3d}
                    onChange={(e) => setForm({ ...form, modelo_3d: e.target.value })}
                    className="w-full rounded-lg border border-[#3662B2] bg-[#0a111a] px-3 py-2 font-mono text-xs text-white"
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

              <div className="flex items-center justify-end gap-3 border-t border-[#3662B2] pt-4">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="rounded-lg border border-[#3662B2] px-4 py-2 text-sm font-medium text-[#706F6F] hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#00B2E6] px-5 py-2 text-sm font-bold text-[#0a111a] hover:bg-[#3662B2] cursor-pointer"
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