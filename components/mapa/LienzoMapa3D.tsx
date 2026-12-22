"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import {
  HITOS_ANGOSTURA_MOCK,
  COLORES_CATEGORIA_COLBUN,
  HitoFeature,
  CategoriaHito,
} from "@/data/hitosAngostura";
import {
  WORLD_WIDTH,
  BAKE_MIN_X,
  BAKE_MIN_Y,
  BAKE_WIDTH,
  BAKE_HEIGHT,
  TOUCH_SHORT_LABELS,
  MOUNTAINS_3D,
  SORTED_TREES_3D,
  CLOUDS_3D,
  projectGeoToCanvas,
  getTerrainBaseZ,
  buildStaticGroundCanvas,
} from "@/lib/mapaTerreno";
import type { EtiquetaMapa } from "@/types/mapaConfig";

export interface LienzoMapa3DHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  rotateLeft: () => void;
  rotateRight: () => void;
  setPerspective3D: (activa: boolean) => void;
  resetCamera: (esPortada: boolean) => void;
  focusPoint: (x: number, y: number, zoom?: number, pitch?: number) => void;
}

interface LienzoMapa3DProps {
  hitos?: HitoFeature[];
  etiquetas?: EtiquetaMapa[];
  modoReposo: boolean;
  categoriaActiva: CategoriaHito | "Todas";
  hitoSeleccionado: HitoFeature["properties"] | null;
  onSelectHito: (hito: HitoFeature["properties"]) => void;
  onEmptyClick: () => void;
  onActividad: () => void;
  onMoviendoMapa?: (moviendo: boolean) => void;
}

interface TouchRipple {
  x: number;
  y: number;
  startTime: number;
  isHit: boolean;
  color: string;
}

type BirdSpecies = "condor" | "garza" | "martin" | "tricahue";

interface WildlifeBird {
  species: BirdSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  scale: number;
  flapSpeed: number;
  phase: number;
  turnRate: number;
  age: number;
  maxAge: number;
}

type FishSpecies = "trucha" | "pejerrey" | "perca";

interface WildlifeFish {
  species: FishSpecies;
  mode: "jump" | "swim";
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  maxZ: number;
  age: number;
  duration: number;
  scale: number;
  phase: number;
  exitSplashDone: boolean;
  entrySplashDone: boolean;
}

interface WaterSplash {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
}

// Puntos verificados dentro del Embalse Angostura, Río Huequecura y Río Biobío
const RIVER_FISH_SPOTS = [
  { x: 815, y: 535, heading: 1.2 }, // Río Huequecura norte
  { x: 870, y: 660, heading: 1.15 }, // Río Huequecura medio
  { x: 930, y: 785, heading: 1.05 }, // Desembocadura Huequecura
  { x: 1045, y: 925, heading: -0.45 }, // Embalse cerca de la represa
  { x: 1200, y: 880, heading: -0.4 }, // Centro Embalse Angostura
  { x: 1295, y: 815, heading: -0.5 }, // Embalse sector península
  { x: 1375, y: 760, heading: -0.55 }, // Embalse frente a playa
  { x: 1460, y: 700, heading: -0.6 }, // Brazo hacia Biobío
  { x: 1625, y: 580, heading: -0.7 }, // Río Biobío sur
  { x: 1770, y: 440, heading: -0.75 }, // Río Biobío norte
  { x: 935, y: 1300, heading: 1.35 }, // Río Biobío aguas abajo
];

const LienzoMapa3D = forwardRef<LienzoMapa3DHandle, LienzoMapa3DProps>(
  function LienzoMapa3D(
    {
      hitos = HITOS_ANGOSTURA_MOCK.features,
      etiquetas = [],
      modoReposo,
      categoriaActiva,
      hitoSeleccionado,
      onSelectHito,
      onEmptyClick,
      onActividad,
      onMoviendoMapa,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const groundCacheRef = useRef<HTMLCanvasElement | null>(null);
    const pinchDistRef = useRef<number | null>(null);
    const movingNotifiedRef = useRef<boolean>(false);
    const wheelTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const ripplesRef = useRef<TouchRipple[]>([]);

    // Etiquetas dinámicas desde BD sin reiniciar la animación del canvas
    const etiquetasRef = useRef<EtiquetaMapa[]>(etiquetas);
    useEffect(() => {
      etiquetasRef.current = etiquetas;
    }, [etiquetas]);

    // Fauna dinámica persistente entre cambios de estado sin provocar re-renders
    const birdsRef = useRef<WildlifeBird[]>([]);
    const fishRef = useRef<WildlifeFish[]>([]);
    const splashesRef = useRef<WaterSplash[]>([]);
    const nextBirdTimerRef = useRef<number>(1.8);
    const nextFishTimerRef = useRef<number>(2.4);

    const camRef = useRef({
      x: 1220,
      y: 790,
      zoom: 1.0,
      pitch: 0.64,
      yaw: -0.1,
      targetX: 1220,
      targetY: 790,
      targetZoom: 1.0,
      targetPitch: 0.64,
      targetYaw: -0.1,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
      pointerMoved: false,
    });

    const spawnRipple = useCallback(
      (x: number, y: number, isHit: boolean, color = "#00B2E6") => {
        ripplesRef.current.push({
          x,
          y,
          startTime: performance.now(),
          isHit,
          color,
        });
        if (ripplesRef.current.length > 12) {
          ripplesRef.current.shift();
        }
      },
      []
    );

    const notificarMovimiento = useCallback(
      (moviendo: boolean) => {
        if (movingNotifiedRef.current !== moviendo) {
          movingNotifiedRef.current = moviendo;
          onMoviendoMapa?.(moviendo);
        }
      },
      [onMoviendoMapa]
    );

    useEffect(() => {
      return () => {
        if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
      };
    }, []);

    const obtenerZoomBase = useCallback((esPortada: boolean) => {
      if (typeof window === "undefined") return 1.0;
      const esMovil = window.innerWidth < 768;
      if (esMovil) {
        return esPortada ? 0.64 : 0.78;
      }
      return esPortada ? 1.05 : 1.22;
    }, []);

    const focusPoint = useCallback(
      (x: number, y: number, zoom?: number, pitch?: number) => {
        onActividad();
        const esMovil = typeof window !== "undefined" && window.innerWidth < 768;
        const yaw = camRef.current.yaw;
        const offsetX = esMovil ? 0 : 130;
        const offsetY = esMovil ? 110 : 0;

        // Mantiene el hito centrado a la izquierda del panel respetando la rotación actual
        const cos = Math.cos(-yaw);
        const sin = Math.sin(-yaw);
        camRef.current.targetX = x + (offsetX * cos - offsetY * sin);
        camRef.current.targetY = y + (offsetX * sin + offsetY * cos);

        camRef.current.targetZoom =
          zoom ?? Math.max(camRef.current.targetZoom, esMovil ? 1.05 : 1.48);

        // Solo cambia 2D/3D si se pide explícitamente; si no, respeta cómo lo dejó el usuario
        if (pitch !== undefined) {
          camRef.current.targetPitch = pitch;
        }
      },
      [onActividad]
    );

    const resetCamera = useCallback(
      (esPortada: boolean) => {
        camRef.current.targetX = 1220;
        camRef.current.targetY = esPortada ? 790 : 800;
        camRef.current.targetZoom = obtenerZoomBase(esPortada);
        camRef.current.targetPitch = esPortada ? 0.64 : 0.62;
        camRef.current.targetYaw = -0.1;
      },
      [obtenerZoomBase]
    );

    useImperativeHandle(
      ref,
      () => ({
        zoomIn: () => {
          onActividad();
          camRef.current.targetZoom *= 1.2;
        },
        zoomOut: () => {
          onActividad();
          camRef.current.targetZoom *= 0.8;
        },
        rotateLeft: () => {
          onActividad();
          camRef.current.targetYaw -= 0.25;
        },
        rotateRight: () => {
          onActividad();
          camRef.current.targetYaw += 0.25;
        },
        // Cambia solo la inclinación 2D/3D sin perder el ángulo de giro actual del usuario
        setPerspective3D: (activa: boolean) => {
          onActividad();
          camRef.current.targetPitch = activa ? 0.62 : 0.96;
        },
        resetCamera,
        focusPoint,
      }),
      [onActividad, resetCamera, focusPoint]
    );

    useEffect(() => {
      const zInicial = obtenerZoomBase(true);
      camRef.current.zoom = zInicial;
      camRef.current.targetZoom = zInicial;
    }, [obtenerZoomBase]);

    useEffect(() => {
      if (!groundCacheRef.current) {
        groundCacheRef.current = buildStaticGroundCanvas();
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;

      // Obtiene el nombre real de Montserrat cargado por next/font/google para Canvas 2D
      const montserratFamily =
        typeof window !== "undefined"
          ? getComputedStyle(document.body).fontFamily ||
            "Montserrat, Arial, sans-serif"
          : "Montserrat, Arial, sans-serif";

      let animationFrameId: number;
      let time = 0;
      let lastFrameMs = performance.now();

      const spawnRegionalBird = () => {
        if (birdsRef.current.length >= 6) return;

        const roll = Math.random();
        const species: BirdSpecies =
          roll < 0.28
            ? "condor"
            : roll < 0.56
            ? "tricahue"
            : roll < 0.8
            ? "garza"
            : "martin";

        const fromLeft = Math.random() > 0.5;
        const startX = fromLeft
          ? 420 + Math.random() * 140
          : 1840 + Math.random() * 140;
        const startY = 380 + Math.random() * 760;

        const targetX = fromLeft ? 1960 : 380;
        const targetY = 420 + Math.random() * 720;
        const baseAngle = Math.atan2(targetY - startY, targetX - startX);

        const speed =
          species === "condor"
            ? 56 + Math.random() * 16
            : species === "garza"
            ? 72 + Math.random() * 18
            : species === "tricahue"
            ? 92 + Math.random() * 20
            : 112 + Math.random() * 22;

        const baseZ =
          species === "condor"
            ? 185 + Math.random() * 30
            : species === "garza"
            ? 105 + Math.random() * 25
            : species === "tricahue"
            ? 115 + Math.random() * 25
            : 58 + Math.random() * 18;

        const flockCount =
          species === "tricahue" ? (Math.random() > 0.45 ? 3 : 2) : 1;

        for (let i = 0; i < flockCount; i++) {
          const spreadBack = i * -26;
          const spreadSide = (i === 1 ? 1 : i === 2 ? -1 : 0) * 20;
          const cosA = Math.cos(baseAngle);
          const sinA = Math.sin(baseAngle);

          birdsRef.current.push({
            species,
            x: startX + cosA * spreadBack - sinA * spreadSide,
            y: startY + sinA * spreadBack + cosA * spreadSide,
            vx: cosA * speed,
            vy: sinA * speed,
            z: baseZ + (i === 0 ? 0 : (Math.random() - 0.5) * 10),
            scale:
              species === "condor"
                ? 1.35
                : species === "garza"
                ? 1.12
                : species === "tricahue"
                ? 0.88
                : 0.82,
            flapSpeed:
              species === "condor"
                ? 2.1
                : species === "garza"
                ? 5.2
                : species === "tricahue"
                ? 11.0
                : 12.5,
            phase: Math.random() * Math.PI * 2,
            turnRate:
              species === "condor"
                ? (Math.random() - 0.5) * 0.14
                : (Math.random() - 0.5) * 0.05,
            age: 0,
            maxAge: 28,
          });
        }
      };

      const spawnRiverFish = () => {
        if (fishRef.current.length >= 3) return;

        const spot =
          RIVER_FISH_SPOTS[Math.floor(Math.random() * RIVER_FISH_SPOTS.length)];
        const roll = Math.random();
        const species: FishSpecies =
          roll < 0.42 ? "trucha" : roll < 0.74 ? "pejerrey" : "perca";
        const mode: "jump" | "swim" =
          species === "perca"
            ? "swim"
            : species === "trucha"
            ? Math.random() < 0.75
              ? "jump"
              : "swim"
            : Math.random() < 0.55
            ? "jump"
            : "swim";

        const dir =
          spot.heading +
          (Math.random() > 0.5 ? 0 : Math.PI) +
          (Math.random() - 0.5) * 0.35;
        const travel =
          mode === "jump" ? 36 + Math.random() * 20 : 54 + Math.random() * 26;
        const jitterX = (Math.random() - 0.5) * 20;
        const jitterY = (Math.random() - 0.5) * 16;

        const startX = spot.x + jitterX - Math.cos(dir) * (travel * 0.45);
        const startY = spot.y + jitterY - Math.sin(dir) * (travel * 0.45);
        const endX = startX + Math.cos(dir) * travel;
        const endY = startY + Math.sin(dir) * travel;

        fishRef.current.push({
          species,
          mode,
          startX,
          startY,
          endX,
          endY,
          maxZ:
            mode === "jump"
              ? species === "trucha"
                ? 28 + Math.random() * 10
                : 20 + Math.random() * 8
              : 0,
          age: 0,
          duration:
            mode === "jump"
              ? 1.05 + Math.random() * 0.25
              : 3.2 + Math.random() * 1.1,
          scale: species === "trucha" ? 1.05 : species === "perca" ? 0.98 : 0.86,
          phase: Math.random() * Math.PI * 2,
          exitSplashDone: false,
          entrySplashDone: false,
        });
      };

      const handleResize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      handleResize();
      window.addEventListener("resize", handleResize);

      const render = () => {
        const nowMs = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
        lastFrameMs = nowMs;

        time += 0.025;
        const width = window.innerWidth;
        const height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        const cam = camRef.current;

        // Temporizadores suaves para fauna local (de vez en cuando)
        nextBirdTimerRef.current -= dt;
        if (nextBirdTimerRef.current <= 0) {
          spawnRegionalBird();
          nextBirdTimerRef.current = 5.5 + Math.random() * 6.5;
        }

        nextFishTimerRef.current -= dt;
        if (nextFishTimerRef.current <= 0) {
          spawnRiverFish();
          nextFishTimerRef.current = 3.2 + Math.random() * 4.5;
        }

        if (modoReposo) {
          cam.targetYaw = -0.1 + Math.sin(time * 0.12) * 0.06;
        }

        cam.x += (cam.targetX - cam.x) * 0.1;
        cam.y += (cam.targetY - cam.y) * 0.1;
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.1;
        cam.pitch += (cam.targetPitch - cam.pitch) * 0.1;
        cam.yaw += (cam.targetYaw - cam.yaw) * 0.1;

        const minAllowedZoom = width < 768 ? 0.52 : Math.max(0.88, width / 2200);
        cam.targetZoom = Math.max(minAllowedZoom, Math.min(2.3, cam.targetZoom));
        cam.targetX = Math.max(580, Math.min(1860, cam.targetX));
        cam.targetY = Math.max(420, Math.min(1240, cam.targetY));

        const sinYaw = Math.sin(cam.yaw);
        const cosYaw = Math.cos(cam.yaw);
        const zFactorBase = (1 - cam.pitch * 0.45) / cam.pitch;

        const elevate = (x: number, y: number, z: number) => {
          const fz = z * zFactorBase;
          return {
            x: x - sinYaw * fz,
            y: y - cosYaw * fz,
          };
        };

        const drawMapLabel = (
          text: string,
          wx: number,
          wy: number,
          wz = 0,
          font = `600 12px ${montserratFamily}`,
          color = "rgba(255, 255, 255, 0.62)",
          withBadge = false,
          rotacionGrados = 0
        ) => {
          const pt = elevate(wx, wy, wz);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(-cam.yaw + (rotacionGrados * Math.PI) / 180);
          ctx.scale(1, 1 / cam.pitch);
          ctx.font = font;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          if (withBadge) {
            const tw = ctx.measureText(text).width;
            ctx.fillStyle = "rgba(15, 29, 22, 0.62)";
            ctx.beginPath();
            ctx.roundRect(-tw / 2 - 7, -8.5, tw + 14, 17, 5);
            ctx.fill();
          } else {
            // Halo cartográfico sutil: garantiza lectura sobre nieve/agua sin usar caja
            ctx.lineJoin = "round";
            ctx.lineWidth = 3;
            ctx.strokeStyle = "rgba(11, 26, 20, 0.72)";
            ctx.strokeText(text, 0, 0.5);
          }

          ctx.fillStyle = color;
          ctx.fillText(text, 0, 0.5);
          ctx.restore();
        };

        const drawExtrudedBox = (
          cx: number,
          cy: number,
          w: number,
          d: number,
          zBase: number,
          zTop: number,
          colorTop: string,
          colorFront: string,
          colorSide: string
        ) => {
          const hw = w / 2;
          const hd = d / 2;
          const b1 = elevate(cx - hw, cy - hd, zBase);
          const b2 = elevate(cx + hw, cy - hd, zBase);
          const b3 = elevate(cx + hw, cy + hd, zBase);
          const b4 = elevate(cx - hw, cy + hd, zBase);

          const t1 = elevate(cx - hw, cy - hd, zTop);
          const t2 = elevate(cx + hw, cy - hd, zTop);
          const t3 = elevate(cx + hw, cy + hd, zTop);
          const t4 = elevate(cx - hw, cy + hd, zTop);

          const faces = [
            { depth: cosYaw, color: colorFront, pts: [b4, b3, t3, t4] },
            { depth: -cosYaw, color: colorFront, pts: [b1, b2, t2, t1] },
            { depth: -sinYaw, color: colorSide, pts: [b2, b3, t3, t2] },
            { depth: sinYaw, color: colorSide, pts: [b1, b4, t4, t1] },
          ];

          faces
            .sort((a, b) => a.depth - b.depth)
            .forEach((f) => {
              if (f.depth < -0.15) return;
              ctx.fillStyle = f.color;
              ctx.beginPath();
              ctx.moveTo(f.pts[0].x, f.pts[0].y);
              ctx.lineTo(f.pts[1].x, f.pts[1].y);
              ctx.lineTo(f.pts[2].x, f.pts[2].y);
              ctx.lineTo(f.pts[3].x, f.pts[3].y);
              ctx.closePath();
              ctx.fill();
            });

          ctx.fillStyle = colorTop;
          ctx.beginPath();
          ctx.moveTo(t1.x, t1.y);
          ctx.lineTo(t2.x, t2.y);
          ctx.lineTo(t3.x, t3.y);
          ctx.lineTo(t4.x, t4.y);
          ctx.closePath();
          ctx.fill();
        };

        const drawBird = (b: WildlifeBird) => {
          const angle = Math.atan2(b.vy, b.vx);
          const groundZ = getTerrainBaseZ(b.x, b.y);
          const shadowPos = elevate(b.x, b.y, groundZ);
          const bodyPos = elevate(b.x, b.y, b.z);

          const flap = Math.sin(b.age * b.flapSpeed + b.phase);
          const fadeIn = Math.min(1, b.age / 1.2);
          const fadeOut = Math.min(1, (b.maxAge - b.age) / 1.5);
          const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));

          // Sombra orgánica suave en el terreno/agua
          ctx.save();
          ctx.translate(shadowPos.x, shadowPos.y);
          ctx.rotate(angle);
          ctx.fillStyle = "rgba(5, 14, 10, 0.22)";
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5 * b.scale, 12.5 * b.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Ave dibujada con silueta orgánica real (cabeza + cuello + alas curvadas + cola)
          ctx.save();
          ctx.translate(bodyPos.x, bodyPos.y);
          ctx.rotate(angle);
          ctx.scale(b.scale, b.scale);
          ctx.globalAlpha = alpha;

          if (b.species === "condor") {
            const glide = flap * 1.4;
            const span = 19 + glide;

            // Cola en abanico
            ctx.fillStyle = "#18181b";
            ctx.beginPath();
            ctx.moveTo(-5, 0);
            ctx.lineTo(-13.5, -4.2);
            ctx.quadraticCurveTo(-15, 0, -13.5, 4.2);
            ctx.closePath();
            ctx.fill();

            // Alas anchas y redondeadas con puntas separadas ("dedos" característicos del cóndor)
            for (const dir of [-1, 1]) {
              ctx.fillStyle = "#18181b";
              ctx.beginPath();
              ctx.moveTo(4.5, dir * 1.6);
              ctx.bezierCurveTo(
                5.5,
                dir * (span * 0.45),
                3.5,
                dir * (span * 0.85),
                0.5,
                dir * span
              );
              ctx.lineTo(-4.8, dir * (span * 0.9));
              ctx.bezierCurveTo(
                -5.8,
                dir * (span * 0.5),
                -4.2,
                dir * (span * 0.22),
                -5.5,
                dir * 1.8
              );
              ctx.closePath();
              ctx.fill();

              // Plumas primarias abiertas en las puntas
              ctx.strokeStyle = "#18181b";
              ctx.lineWidth = 1.35;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(0.8, dir * (span * 0.92));
              ctx.lineTo(2.4, dir * (span + 2.6));
              ctx.moveTo(-1.2, dir * (span * 0.92));
              ctx.lineTo(-0.5, dir * (span + 2.8));
              ctx.moveTo(-3.2, dir * (span * 0.88));
              ctx.lineTo(-3.6, dir * (span + 2.0));
              ctx.stroke();

              // Parche gris-blanco suave en el dorso de las alas
              ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
              ctx.beginPath();
              ctx.ellipse(
                -0.2,
                dir * (span * 0.5),
                2.2,
                span * 0.28,
                dir * -0.12,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }

            // Cuerpo ovalado
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.ellipse(0, 0, 7.2, 2.8, 0, 0, Math.PI * 2);
            ctx.fill();

            // Collar blanco de plumas alrededor del cuello
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.ellipse(5.8, 0, 1.9, 2.6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Cabeza pequeña oscura y pico ganchudo
            ctx.fillStyle = "#3f3f46";
            ctx.beginPath();
            ctx.ellipse(8.6, 0, 2.3, 1.4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#d4d4d8";
            ctx.beginPath();
            ctx.moveTo(10.5, -0.7);
            ctx.lineTo(12.6, 0);
            ctx.lineTo(10.5, 0.7);
            ctx.closePath();
            ctx.fill();
          } else if (b.species === "garza") {
            const span = 15 + flap * 3.8;
            const sweep = -2.2 - Math.abs(flap) * 3.2;

            // Patas finas extendidas hacia atrás
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-6, -0.9);
            ctx.lineTo(-14.5, -1.4);
            ctx.moveTo(-6, 0.9);
            ctx.lineTo(-14.5, 1.4);
            ctx.stroke();

            // Alas blancas curvadas y elegantes
            for (const dir of [-1, 1]) {
              ctx.fillStyle = "#f8fafc";
              ctx.beginPath();
              ctx.moveTo(3.5, dir * 1.4);
              ctx.bezierCurveTo(
                3.2,
                dir * (span * 0.55),
                sweep + 2,
                dir * (span * 0.92),
                sweep - 1.5,
                dir * span
              );
              ctx.bezierCurveTo(
                sweep - 4.5,
                dir * (span * 0.65),
                -4.5,
                dir * (span * 0.28),
                -5.5,
                dir * 1.4
              );
              ctx.closePath();
              ctx.fill();
            }

            // Cuerpo y cuello alargado blanco
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(0, 0, 6.2, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.1;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(4.5, 0);
            ctx.lineTo(9.8, 0);
            ctx.stroke();

            // Pico amarillo afilado
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.moveTo(9.8, -0.9);
            ctx.lineTo(14.5, 0);
            ctx.lineTo(9.8, 0.9);
            ctx.closePath();
            ctx.fill();
          } else if (b.species === "tricahue") {
            const span = 11.5 + flap * 3.8;
            const sweep = -2.5 - Math.abs(flap) * 3.0;

            // Cola larga y puntiaguda de loro
            ctx.fillStyle = "#15803d";
            ctx.beginPath();
            ctx.moveTo(-4.5, -1.2);
            ctx.lineTo(-14, 0);
            ctx.lineTo(-4.5, 1.2);
            ctx.closePath();
            ctx.fill();

            // Alas verdes puntiagudas
            for (const dir of [-1, 1]) {
              ctx.fillStyle = "#22c55e";
              ctx.beginPath();
              ctx.moveTo(3.2, dir * 1.3);
              ctx.bezierCurveTo(
                2.5,
                dir * (span * 0.55),
                sweep + 1,
                dir * (span * 0.9),
                sweep - 2.2,
                dir * span
              );
              ctx.bezierCurveTo(
                sweep - 4.2,
                dir * (span * 0.55),
                -3.2,
                dir * (span * 0.25),
                -4.5,
                dir * 1.3
              );
              ctx.closePath();
              ctx.fill();
            }

            // Cuerpo verde oliva con toque amarillo-rojo
            ctx.fillStyle = "#16a34a";
            ctx.beginPath();
            ctx.ellipse(0.5, 0, 5.5, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.ellipse(-0.5, 0, 3.0, 1.3, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.arc(-2.2, 0, 1.0, 0, Math.PI * 2);
            ctx.fill();

            // Cabeza y pico corto
            ctx.fillStyle = "#15803d";
            ctx.beginPath();
            ctx.arc(6.2, 0, 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.moveTo(7.6, -0.7);
            ctx.lineTo(9.4, 0);
            ctx.lineTo(7.6, 0.7);
            ctx.closePath();
            ctx.fill();
          } else {
            // Martín pescador: vuelo rápido, azul pizarra, collar blanco y pico largo
            const span = 10.5 + flap * 3.5;
            const sweep = -2.2 - Math.abs(flap) * 2.8;

            // Cola corta
            ctx.fillStyle = "#0369a1";
            ctx.beginPath();
            ctx.moveTo(-4.5, -1.4);
            ctx.lineTo(-9.5, -2.0);
            ctx.lineTo(-9.5, 2.0);
            ctx.lineTo(-4.5, 1.4);
            ctx.closePath();
            ctx.fill();

            // Alas azuladas curvadas
            for (const dir of [-1, 1]) {
              ctx.fillStyle = "#0284c7";
              ctx.beginPath();
              ctx.moveTo(3.0, dir * 1.2);
              ctx.bezierCurveTo(
                2.2,
                dir * (span * 0.55),
                sweep + 1.2,
                dir * (span * 0.9),
                sweep - 1.8,
                dir * span
              );
              ctx.bezierCurveTo(
                sweep - 3.8,
                dir * (span * 0.55),
                -3.0,
                dir * (span * 0.25),
                -4.2,
                dir * 1.2
              );
              ctx.closePath();
              ctx.fill();
            }

            // Cuerpo con lomo azul y detalle rojizo
            ctx.fillStyle = "#0369a1";
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.2, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ea580c";
            ctx.beginPath();
            ctx.ellipse(0.6, 0, 2.6, 1.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Collar blanco y cabeza grande con pico largo
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(3.6, -1.6, 1.3, 3.2);

            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.arc(6.0, 0, 2.0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.moveTo(7.6, -0.7);
            ctx.lineTo(12.2, 0);
            ctx.lineTo(7.6, 0.7);
            ctx.closePath();
            ctx.fill();
          }

          ctx.restore();
        };

        const drawFish = (f: WildlifeFish) => {
          const p = Math.min(1, f.age / f.duration);
          const fx = f.startX + (f.endX - f.startX) * p;
          const fy = f.startY + (f.endY - f.startY) * p;

          const bodyColor =
            f.species === "trucha"
              ? "#cbd5e1"
              : f.species === "pejerrey"
              ? "#e2e8f0"
              : "#a3b86c";
          const stripeColor =
            f.species === "trucha"
              ? "#f472b6"
              : f.species === "pejerrey"
              ? "#7dd3fc"
              : "#eab308";

          if (f.mode === "swim") {
            const wave = Math.sin(f.age * 7 + f.phase);
            const heading = Math.atan2(f.endY - f.startY, f.endX - f.startX);
            const alpha = Math.sin(p * Math.PI) * 0.62;

            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(heading);
            ctx.scale(f.scale, f.scale);
            ctx.globalAlpha = alpha;

            // Cuerpo alargado nadando justo bajo el agua
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.ellipse(0, 0, 11, 3.6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Franja lateral característica
            ctx.strokeStyle = stripeColor;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-6, 0);
            ctx.lineTo(6, 0);
            ctx.stroke();

            // Cola en movimiento
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.moveTo(-9, 0);
            ctx.lineTo(-15.5, -3.5 + wave * 2.2);
            ctx.lineTo(-15.5, 3.5 + wave * 2.2);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
            return;
          }

          // Modo salto parabólico fuera del río
          const fz = Math.sin(p * Math.PI) * f.maxZ;
          const posNow = elevate(fx, fy, fz);

          const pNext = Math.min(1, p + 0.03);
          const nx = f.startX + (f.endX - f.startX) * pNext;
          const ny = f.startY + (f.endY - f.startY) * pNext;
          const nz = Math.sin(pNext * Math.PI) * f.maxZ;
          const posNext = elevate(nx, ny, nz);

          const arcAngle = Math.atan2(posNext.y - posNow.y, posNext.x - posNow.x);
          const tailWag = Math.sin(f.age * 24 + f.phase) * 2.2;
          const alpha = Math.min(1, Math.sin(p * Math.PI) * 3.2);

          // Pequeña sombra en la superficie del agua
          ctx.save();
          ctx.fillStyle = "rgba(8, 47, 73, 0.3)";
          ctx.globalAlpha = alpha * 0.85;
          ctx.beginPath();
          ctx.ellipse(fx, fy, 8 * f.scale, 3 * f.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Pez saltando
          ctx.save();
          ctx.translate(posNow.x, posNow.y);
          ctx.rotate(arcAngle);
          ctx.scale(f.scale, f.scale);
          ctx.globalAlpha = alpha;

          ctx.fillStyle = bodyColor;
          ctx.beginPath();
          ctx.ellipse(0, 0, 11.5, 3.9, 0, 0, Math.PI * 2);
          ctx.fill();

          // Destello dorsal y franja lateral
          ctx.strokeStyle = stripeColor;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-6, 0.3);
          ctx.lineTo(6.5, 0.3);
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(2, -1.5, 5, 1, 0, 0, Math.PI * 2);
          ctx.fill();

          // Aleta caudal
          ctx.fillStyle = bodyColor;
          ctx.beginPath();
          ctx.moveTo(-9.5, 0);
          ctx.lineTo(-16, -4 + tailWag);
          ctx.lineTo(-16, 4 + tailWag);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        };

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        ctx.translate(width / 2, height / 2);
        ctx.scale(cam.zoom, cam.zoom * cam.pitch);
        ctx.rotate(cam.yaw);
        ctx.translate(-cam.x, -cam.y);

        if (groundCacheRef.current) {
          ctx.drawImage(
            groundCacheRef.current,
            BAKE_MIN_X,
            BAKE_MIN_Y,
            BAKE_WIDTH,
            BAKE_HEIGHT
          );
        }

        const centralPeninsula = [
          { x: 935, y: 215 },
          { x: 1590, y: 225 },
          { x: 1540, y: 455 },
          { x: 1340, y: 635 },
          { x: 1155, y: 780 },
          { x: 985, y: 690 },
          { x: 880, y: 465 },
        ];
        ctx.fillStyle = "#273746";
        ctx.beginPath();
        centralPeninsula.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#2b6649";
        ctx.beginPath();
        centralPeninsula.forEach((p, i) => {
          const top = elevate(p.x, p.y, 24);
          if (i === 0) ctx.moveTo(top.x, top.y);
          else ctx.lineTo(top.x, top.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(167, 243, 208, 0.32)";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const westMeseta = [
          { x: 420, y: 410 },
          { x: 715, y: 410 },
          { x: 805, y: 680 },
          { x: 925, y: 965 },
          { x: 755, y: 1020 },
          { x: 410, y: 880 },
        ];
        ctx.fillStyle = "#1e3a2f";
        ctx.beginPath();
        westMeseta.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#265940";
        ctx.beginPath();
        westMeseta.forEach((p, i) => {
          const top = elevate(p.x, p.y, 18);
          if (i === 0) ctx.moveTo(top.x, top.y);
          else ctx.lineTo(top.x, top.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(167, 243, 208, 0.26)";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Etiquetas geográficas dinámicas desde PostgreSQL (con fallback por si la BD aún no carga)
        if (!modoReposo) {
          if (etiquetasRef.current.length > 0) {
            etiquetasRef.current
              .filter((e) => e.activa)
              .forEach((et) => {
                const pos = projectGeoToCanvas(Number(et.lng), Number(et.lat));
                let wz = getTerrainBaseZ(pos.x, pos.y);

                if (et.tipo === "montana") {
                  const cerroCercano = MOUNTAINS_3D.find(
                    (m) => Math.hypot(m.x - pos.x, m.y - pos.y) < 130
                  );
                  wz = cerroCercano ? cerroCercano.h + 8 : 185;
                }

                const fontSpec =
                  et.tamano === "lg"
                    ? `800 17px ${montserratFamily}`
                    : et.tamano === "sm"
                    ? `600 10.5px ${montserratFamily}`
                    : `600 12px ${montserratFamily}`;

                const textoFinal =
                  et.tipo === "montana" && !et.texto.startsWith("▲")
                    ? `▲ ${et.texto}`
                    : et.texto;

                drawMapLabel(
                  textoFinal,
                  pos.x,
                  pos.y,
                  wz,
                  fontSpec,
                  et.color_hex || "rgba(255, 255, 255, 0.72)",
                  false,
                  Number(et.rotacion) || 0
                );
              });
          } else {
            drawMapLabel(
              "EMBALSE ANGOSTURA",
              1255,
              825,
              0,
              `800 17px ${montserratFamily}`,
              "rgba(255, 255, 255, 0.74)"
            );
            drawMapLabel(
              "RÍO HUEQUECURA",
              825,
              595,
              0,
              `600 11.5px ${montserratFamily}`,
              "rgba(224, 242, 254, 0.62)"
            );
            drawMapLabel(
              "RÍO BIOBÍO",
              1685,
              595,
              0,
              `600 11.5px ${montserratFamily}`,
              "rgba(224, 242, 254, 0.62)"
            );
            drawMapLabel(
              "LONCOPANGUE",
              1910,
              398,
              0,
              `600 11px ${montserratFamily}`,
              "rgba(226, 232, 240, 0.55)"
            );
            drawMapLabel(
              "PENÍNSULA SAN SEBASTIÁN",
              1215,
              480,
              24,
              `600 11px ${montserratFamily}`,
              "rgba(226, 240, 234, 0.58)"
            );
            drawMapLabel(
              "COMUNA DE SANTA BÁRBARA",
              650,
              1140,
              0,
              `600 11px ${montserratFamily}`,
              "rgba(226, 240, 234, 0.54)"
            );
            drawMapLabel(
              "COMUNA DE QUILACO",
              1365,
              1135,
              0,
              `600 11px ${montserratFamily}`,
              "rgba(226, 240, 234, 0.54)"
            );
          }
        }

        const waveSpots = [
          { x: 810, y: 540 },
          { x: 930, y: 780 },
          { x: 1030, y: 940 },
          { x: 1210, y: 880 },
          { x: 1340, y: 780 },
          { x: 1480, y: 690 },
          { x: 1640, y: 570 },
          { x: 1810, y: 380 },
          { x: 935, y: 1310 },
        ];
        ctx.strokeStyle = "rgba(224, 242, 254, 0.34)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        waveSpots.forEach((ws, i) => {
          const wx = ws.x + Math.sin(time * 1.5 + i) * 14;
          const wy = ws.y + Math.cos(time * 1.1 + i) * 6;
          ctx.moveTo(wx - 22, wy);
          ctx.quadraticCurveTo(wx, wy - 6, wx + 22, wy);
        });
        ctx.stroke();

        // =========================================================
        // PECES LOCALES Y ONDAS DE SALPICADURA EN RÍOS Y EMBALSE
        // =========================================================
        if (splashesRef.current.length > 0) {
          const nextSplashes: WaterSplash[] = [];
          for (let i = 0; i < splashesRef.current.length; i++) {
            const s = splashesRef.current[i];
            s.age += dt;
            if (s.age >= s.duration) continue;
            nextSplashes.push(s);

            const prog = s.age / s.duration;
            const r = 4 + prog * s.maxRadius;
            ctx.save();
            ctx.strokeStyle = "rgba(240, 249, 255, 0.85)";
            ctx.lineWidth = 2 * (1 - prog * 0.6);
            ctx.globalAlpha = 1 - prog;
            ctx.beginPath();
            ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
            ctx.stroke();

            if (prog > 0.15) {
              ctx.beginPath();
              ctx.arc(s.x, s.y, r * 0.55, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          }
          splashesRef.current = nextSplashes;
        }

        if (fishRef.current.length > 0) {
          const nextFish: WildlifeFish[] = [];
          for (let i = 0; i < fishRef.current.length; i++) {
            const f = fishRef.current[i];
            f.age += dt;
            if (f.age >= f.duration) continue;
            nextFish.push(f);

            const p = f.age / f.duration;
            if (f.mode === "jump") {
              if (!f.exitSplashDone && p >= 0.04) {
                f.exitSplashDone = true;
                splashesRef.current.push({
                  x: f.startX,
                  y: f.startY,
                  age: 0,
                  duration: 0.75,
                  maxRadius: 20,
                });
              }
              if (!f.entrySplashDone && p >= 0.92) {
                f.entrySplashDone = true;
                splashesRef.current.push({
                  x: f.endX,
                  y: f.endY,
                  age: 0,
                  duration: 0.9,
                  maxRadius: 26,
                });
              }
            }

            drawFish(f);
          }
          fishRef.current = nextFish;
        }

        const umbrellas = [
          { x: 1555, y: 835 },
          { x: 1595, y: 805 },
          { x: 1625, y: 765 },
          { x: 1370, y: 590 },
        ];
        umbrellas.forEach((u) => {
          const topU = elevate(u.x, u.y, 18);
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(u.x, u.y);
          ctx.lineTo(topU.x, topU.y);
          ctx.stroke();

          ctx.save();
          ctx.translate(topU.x, topU.y);
          ctx.rotate(-cam.yaw);
          ctx.fillStyle = "#FF8031";
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 11, 0, Math.PI / 2);
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 11, Math.PI, Math.PI * 1.5);
          ctx.fill();
          ctx.restore();
        });

        const kayaks = [
          { baseX: 1245, baseY: 845, phase: 0 },
          { baseX: 1445, baseY: 715, phase: 2.1 },
          { baseX: 965, baseY: 855, phase: 4.2 },
          { baseX: 1795, baseY: 395, phase: 1.4 },
        ];
        kayaks.forEach((k) => {
          const kx = k.baseX + Math.sin(time * 0.8 + k.phase) * 24;
          const ky = k.baseY + Math.cos(time * 0.6 + k.phase) * 10;
          ctx.save();
          ctx.translate(kx, ky);
          ctx.rotate(-0.35 + Math.sin(time + k.phase) * 0.08);
          ctx.fillStyle = "#FFCD00";
          ctx.beginPath();
          ctx.ellipse(0, 0, 17, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FF8031";
          ctx.beginPath();
          ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        const dikeSegments = [
          { x: 1115, y: 1035 },
          { x: 1175, y: 1002 },
          { x: 1235, y: 974 },
          { x: 1295, y: 952 },
          { x: 1355, y: 936 },
        ];
        dikeSegments.forEach((seg) => {
          drawExtrudedBox(seg.x, seg.y, 64, 24, 0, 34, "#cbd5e1", "#64748b", "#475569");
        });

        const damX = 1045;
        const damY = 1045;

        const drawDamSpillways = () => {
          [-30, 0, 30].forEach((spillX, idx) => {
            const topSpill1 = elevate(damX + spillX - 10, damY + 18, 42);
            const topSpill2 = elevate(damX + spillX + 10, damY + 18, 42);

            ctx.fillStyle = "#7dd3fc";
            ctx.beginPath();
            ctx.moveTo(topSpill1.x, topSpill1.y);
            ctx.lineTo(topSpill2.x, topSpill2.y);
            ctx.lineTo(damX + spillX + 12, damY + 52);
            ctx.lineTo(damX + spillX - 12, damY + 52);
            ctx.closePath();
            ctx.fill();

            const foamR = 13 + Math.sin(time * 3.8 + idx) * 4;
            ctx.fillStyle = "rgba(240, 249, 255, 0.85)";
            ctx.beginPath();
            ctx.arc(damX + spillX, damY + 50, foamR, 0, Math.PI * 2);
            ctx.fill();
          });
        };

        if (cosYaw < 0) drawDamSpillways();

        drawExtrudedBox(damX - 74, damY, 34, 48, 0, 62, "#f1f5f9", "#94a3b8", "#64748b");
        drawExtrudedBox(damX + 74, damY, 34, 48, 0, 62, "#f1f5f9", "#94a3b8", "#64748b");
        drawExtrudedBox(damX, damY, 136, 44, 0, 54, "#e2e8f0", "#94a3b8", "#475569");

        [-45, -15, 15, 45].forEach((offsetX) => {
          drawExtrudedBox(damX + offsetX, damY + 8, 12, 32, 0, 60, "#f8fafc", "#cbd5e1", "#475569");
        });

        if (cosYaw >= 0) drawDamSpillways();

        const bridgeStart = elevate(damX - 85, damY, 61);
        const bridgeEnd = elevate(damX + 85, damY, 61);
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(bridgeStart.x, bridgeStart.y);
        ctx.lineTo(bridgeEnd.x, bridgeEnd.y);
        ctx.stroke();

        drawExtrudedBox(785, 320, 14, 14, 0, 42, "#f59e0b", "#d97706", "#92400e");
        drawExtrudedBox(895, 320, 14, 14, 0, 42, "#f59e0b", "#d97706", "#92400e");
        const suspLeft = elevate(785, 320, 22);
        const suspRight = elevate(895, 320, 22);
        const towerLeft = elevate(785, 320, 42);
        const towerRight = elevate(895, 320, 42);
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(suspLeft.x, suspLeft.y);
        ctx.lineTo(suspRight.x, suspRight.y);
        ctx.stroke();
        ctx.strokeStyle = "#FFCD00";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(towerLeft.x, towerLeft.y);
        ctx.quadraticCurveTo(
          (suspLeft.x + suspRight.x) / 2,
          (suspLeft.y + suspRight.y) / 2 + 6 * cosYaw,
          towerRight.x,
          towerRight.y
        );
        ctx.stroke();

        drawExtrudedBox(1665, 515, 16, 16, 0, 32, "#cbd5e1", "#64748b", "#334155");
        drawExtrudedBox(1765, 585, 16, 16, 0, 32, "#cbd5e1", "#64748b", "#334155");
        const bioBridge1 = elevate(1625, 485, 32);
        const bioBridge2 = elevate(1815, 615, 32);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(bioBridge1.x, bioBridge1.y);
        ctx.lineTo(bioBridge2.x, bioBridge2.y);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = "#FFCD00";
        ctx.lineWidth = 4.5;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        const sArb = elevate(640, 560, 18);
        const sCop = elevate(695, 765, 18);
        const sMir = elevate(885, 980, 18);
        ctx.moveTo(sArb.x, sArb.y);
        ctx.quadraticCurveTo(650, 670, sCop.x, sCop.y);
        ctx.quadraticCurveTo(775, 890, sMir.x, sMir.y);
        ctx.stroke();
        ctx.restore();

        drawExtrudedBox(1420, 935, 54, 36, 0, 32, "#FF8031", "#d97706", "#92400e");
        drawExtrudedBox(885, 980, 44, 32, 18, 38, "#b45309", "#78350f", "#451a03");
        drawExtrudedBox(1155, 720, 42, 42, 24, 44, "#f8fafc", "#cbd5e1", "#64748b");
        drawExtrudedBox(1155, 720, 16, 16, 44, 62, "#FFCD00", "#d97706", "#92400e");
        drawExtrudedBox(640, 560, 48, 32, 18, 42, "#7dd3fc", "#00B2E6", "#3662B2");
        drawExtrudedBox(1135, 1270, 62, 42, 0, 18, "#94a3b8", "#64748b", "#334155");
        drawExtrudedBox(1118, 1270, 18, 22, 18, 36, "#00B2E6", "#3662B2", "#1e3a8a");
        drawExtrudedBox(1152, 1270, 18, 22, 18, 36, "#00B2E6", "#3662B2", "#1e3a8a");
        drawExtrudedBox(1855, 445, 28, 22, 0, 22, "#FF8031", "#cbd5e1", "#94a3b8");
        drawExtrudedBox(1655, 1085, 48, 34, 0, 30, "#a16207", "#713f12", "#422006");

        const cullRadiusX = (width / cam.zoom) * 0.85 + 280;
        const cullRadiusY = (height / (cam.zoom * cam.pitch)) * 0.85 + 280;

        const rightX = cosYaw;
        const rightY = -sinYaw;

        type RenderQueueItem =
          | { kind: "mountain"; depth: number; m: (typeof MOUNTAINS_3D)[number] }
          | { kind: "tree"; depth: number; t: (typeof SORTED_TREES_3D)[number] };

        const depthQueue: RenderQueueItem[] = [];

        for (let i = 0; i < MOUNTAINS_3D.length; i++) {
          const m = MOUNTAINS_3D[i];
          if (
            Math.abs(m.x - cam.x) > cullRadiusX + m.r ||
            Math.abs(m.y - cam.y) > cullRadiusY + m.r
          ) {
            continue;
          }
          depthQueue.push({
            kind: "mountain",
            depth: m.x * sinYaw + m.y * cosYaw,
            m,
          });
        }

        for (let i = 0; i < SORTED_TREES_3D.length; i++) {
          const t = SORTED_TREES_3D[i];
          if (
            Math.abs(t.x - cam.x) > cullRadiusX ||
            Math.abs(t.y - cam.y) > cullRadiusY
          ) {
            continue;
          }
          depthQueue.push({
            kind: "tree",
            depth: t.x * sinYaw + t.y * cosYaw,
            t,
          });
        }

        depthQueue.sort((a, b) => a.depth - b.depth);

        for (let i = 0; i < depthQueue.length; i++) {
          const item = depthQueue[i];

          if (item.kind === "mountain") {
            const { m } = item;
            const peak = elevate(m.x, m.y, m.h);

            const bN = { x: m.x, y: m.y - m.r * 0.68 };
            const bS = { x: m.x, y: m.y + m.r * 0.72 };
            const bW = { x: m.x - m.r * 0.95, y: m.y + m.r * 0.12 };
            const bE = { x: m.x + m.r * 0.95, y: m.y + m.r * 0.12 };

            const mountainFaces = [
              {
                p1: bW,
                p2: bN,
                color: "#142e24",
                snowColor: "rgba(148, 163, 184, 0.74)",
                depth: -sinYaw * 0.7 - cosYaw * 0.7,
              },
              {
                p1: bN,
                p2: bE,
                color: "#1c3d30",
                snowColor: "rgba(203, 213, 225, 0.8)",
                depth: sinYaw * 0.7 - cosYaw * 0.7,
              },
              {
                p1: bW,
                p2: bS,
                color: "#11261d",
                snowColor: "rgba(148, 163, 184, 0.72)",
                depth: -sinYaw * 0.7 + cosYaw * 0.7,
              },
              {
                p1: bS,
                p2: bE,
                color: "#285741",
                snowColor: "rgba(241, 245, 249, 0.86)",
                depth: sinYaw * 0.7 + cosYaw * 0.7,
              },
            ].sort((a, b) => a.depth - b.depth);

            for (let f = 0; f < mountainFaces.length; f++) {
              const face = mountainFaces[f];
              ctx.fillStyle = face.color;
              ctx.beginPath();
              ctx.moveTo(peak.x, peak.y);
              ctx.lineTo(face.p1.x, face.p1.y);
              ctx.lineTo(face.p2.x, face.p2.y);
              ctx.closePath();
              ctx.fill();

              if (m.h >= 195) {
                const s1x = peak.x + (face.p1.x - peak.x) * 0.35;
                const s1y = peak.y + (face.p1.y - peak.y) * 0.35;
                const s2x = peak.x + (face.p2.x - peak.x) * 0.35;
                const s2y = peak.y + (face.p2.y - peak.y) * 0.35;

                ctx.fillStyle = face.snowColor;
                ctx.beginPath();
                ctx.moveTo(peak.x, peak.y);
                ctx.lineTo(s1x, s1y);
                ctx.lineTo(s2x, s2y);
                ctx.closePath();
                ctx.fill();
              }
            }

            // Fallback de etiquetas topográficas solo si la BD aún no trae etiquetas
            if (m.label && !modoReposo && etiquetasRef.current.length === 0) {
              drawMapLabel(
                `▲ ${m.label}`,
                m.x,
                m.y,
                m.h + 8,
                `600 9.5px ${montserratFamily}`,
                "rgba(226, 238, 245, 0.72)",
                false
              );
            }
          } else {
            const { t } = item;
            const ground = elevate(t.x, t.y, t.baseZ);
            const canopyMid = elevate(t.x, t.y, t.baseZ + t.height * 0.62);
            const canopyPeak = elevate(t.x, t.y, t.baseZ + t.height);
            const trunkTop =
              t.type === "araucaria"
                ? elevate(t.x, t.y, t.baseZ + t.height * 0.88)
                : canopyMid;

            ctx.fillStyle = "rgba(5, 14, 10, 0.38)";
            ctx.beginPath();
            ctx.ellipse(
              ground.x + 5 * rightX,
              ground.y + 5 * rightY,
              t.radius * 0.85,
              t.radius * 0.5,
              -cam.yaw,
              0,
              Math.PI * 2
            );
            ctx.fill();

            ctx.strokeStyle = "#5c2808";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(ground.x, ground.y);
            ctx.lineTo(trunkTop.x, trunkTop.y);
            ctx.stroke();

            if (t.type === "araucaria") {
              ctx.fillStyle = "#15803d";
              ctx.beginPath();
              ctx.ellipse(
                canopyMid.x,
                canopyMid.y,
                t.radius * 1.15,
                t.radius * 0.5,
                -cam.yaw,
                Math.PI,
                0
              );
              ctx.fill();

              ctx.fillStyle = "#22c55e";
              ctx.beginPath();
              ctx.ellipse(
                canopyPeak.x,
                canopyPeak.y,
                t.radius * 1.4,
                t.radius * 0.65,
                -cam.yaw,
                Math.PI,
                0
              );
              ctx.fill();
            } else {
              ctx.fillStyle = t.colorSide;
              ctx.beginPath();
              ctx.arc(canopyMid.x, canopyMid.y, t.radius, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = t.colorTop;
              ctx.beginPath();
              ctx.arc(canopyPeak.x, canopyPeak.y, t.radius * 0.78, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // =========================================================
        // AVES LOCALES VOLANDO SOBRE EL TERRITORIO
        // =========================================================
        if (birdsRef.current.length > 0) {
          const nextBirds: WildlifeBird[] = [];
          for (let i = 0; i < birdsRef.current.length; i++) {
            const b = birdsRef.current[i];
            b.age += dt;

            // Giro suave para el planeo del cóndor o leve curva de vuelo
            if (b.turnRate !== 0) {
              const turn = b.turnRate * dt;
              const cosT = Math.cos(turn);
              const sinT = Math.sin(turn);
              const nvx = b.vx * cosT - b.vy * sinT;
              const nvy = b.vx * sinT + b.vy * cosT;
              b.vx = nvx;
              b.vy = nvy;
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            const outOfBounds =
              b.x < 240 || b.x > 2180 || b.y < 140 || b.y > 1520;
            if (b.age >= b.maxAge || outOfBounds) continue;

            nextBirds.push(b);
            drawBird(b);
          }
          birdsRef.current = nextBirds;
        }

        // =========================================================
        // PINES DE HITOS EN PALETA CORPORATIVA COLBÚN
        // =========================================================
        if (!modoReposo) {
          const hitosFiltrados = hitos
            .filter(
              (f) =>
                categoriaActiva === "Todas" ||
                f.properties.categoria === categoriaActiva
            )
            .map((feature) => {
              const rawPos = projectGeoToCanvas(
                feature.geometry.coordinates[0],
                feature.geometry.coordinates[1]
              );
              return {
                feature,
                rawPos,
                depth: rawPos.x * sinYaw + rawPos.y * cosYaw,
              };
            })
            .sort((a, b) => a.depth - b.depth);

          hitosFiltrados.forEach(({ feature, rawPos }) => {
            const props = feature.properties;
            // Garantiza colores Colbún incluso si PostgreSQL trae registros con colores previos
            const pinColor =
              COLORES_CATEGORIA_COLBUN[props.categoria] || props.color_hex;

            const baseZ = getTerrainBaseZ(rawPos.x, rawPos.y);
            const groundPos = elevate(rawPos.x, rawPos.y, baseZ);

            const isSelected = hitoSeleccionado?.id_hito === props.id_hito;

            const floatZ =
              baseZ +
              (isSelected ? 116 : 90) +
              Math.sin(time * 2.4 + rawPos.x) * 5;
            const topPos = elevate(rawPos.x, rawPos.y, floatZ);

            const pulseR = (isSelected ? 30 : 24) + Math.sin(time * 2.5) * 4;
            ctx.beginPath();
            ctx.arc(groundPos.x, groundPos.y, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = isSelected ? "#00B2E6" : pinColor;
            ctx.lineWidth = isSelected ? 3.5 : 2;
            ctx.globalAlpha = isSelected ? 0.95 : 0.6;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(groundPos.x, groundPos.y, isSelected ? 11 : 8, 0, Math.PI * 2);
            ctx.fillStyle = isSelected ? "#00B2E6" : pinColor;
            ctx.fill();
            ctx.globalAlpha = 1;

            ctx.strokeStyle = isSelected ? "#00B2E6" : pinColor;
            ctx.lineWidth = isSelected ? 4 : 2.5;
            ctx.beginPath();
            ctx.moveTo(groundPos.x, groundPos.y);
            ctx.lineTo(topPos.x, topPos.y);
            ctx.stroke();

            ctx.save();
            ctx.translate(topPos.x, topPos.y);
            ctx.rotate(-cam.yaw);
            ctx.scale(1, 1 / cam.pitch);

            const baseRadius = isSelected ? 32 : 25;

            // Halo exterior limpio
            ctx.fillStyle = isSelected
              ? "rgba(0, 178, 230, 0.32)"
              : "rgba(255, 255, 255, 0.28)";
            ctx.beginPath();
            ctx.arc(0, 0, baseRadius + 7, 0, Math.PI * 2);
            ctx.fill();

            // Triángulo puntero superior
            ctx.fillStyle = isSelected ? "#00B2E6" : pinColor;
            ctx.beginPath();
            ctx.moveTo(0, -baseRadius - 8);
            ctx.lineTo(7, -baseRadius + 2);
            ctx.lineTo(-7, -baseRadius + 2);
            ctx.closePath();
            ctx.fill();

            // Aro exterior blanco institucional
            ctx.beginPath();
            ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
            ctx.lineWidth = isSelected ? 3.5 : 2.5;
            ctx.strokeStyle = isSelected ? "#00B2E6" : pinColor;
            ctx.stroke();

            // Núcleo con color corporativo de categoría
            ctx.beginPath();
            ctx.arc(0, 0, baseRadius - 5, 0, Math.PI * 2);
            ctx.fillStyle = pinColor;
            ctx.fill();

            ctx.font = `${isSelected ? 22 : 17}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(props.icono, 0, 1);

            const labelText = isSelected
              ? props.titulo
              : TOUCH_SHORT_LABELS[props.id_hito] || props.titulo;

            const labelY = -baseRadius - 20;
            ctx.font = isSelected
              ? `800 12px ${montserratFamily}`
              : `700 11px ${montserratFamily}`;
            const textWidth = ctx.measureText(labelText).width;

            // Etiqueta flotante con sombra real para diferenciarse como botón táctil
            ctx.save();
            ctx.fillStyle = isSelected
              ? "#3662B2"
              : "rgba(255, 255, 255, 0.95)";
            ctx.strokeStyle = isSelected ? "#00B2E6" : pinColor;
            ctx.lineWidth = isSelected ? 2 : 1.5;
            ctx.shadowColor = "rgba(16, 38, 84, 0.3)";
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 3;

            ctx.beginPath();
            ctx.roundRect(
              -textWidth / 2 - 10,
              labelY - 10.5,
              textWidth + 20,
              21,
              7
            );
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = isSelected ? "#ffffff" : "#3662B2";
            ctx.fillText(labelText, 0, labelY + 0.5);

            // Aviso naranja Colbún bajo el pin seleccionado para invitar al doble toque (galería)
            if (isSelected) {
              const hintText = "Toca de nuevo para galería";
              const hintY = baseRadius + 17;
              ctx.font = `700 9.5px ${montserratFamily}`;
              const hintWidth = ctx.measureText(hintText).width;

              ctx.fillStyle = "#FF8031";
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.roundRect(
                -hintWidth / 2 - 9,
                hintY - 9,
                hintWidth + 18,
                18,
                6
              );
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = "#ffffff";
              ctx.fillText(hintText, 0, hintY + 0.5);
            }

            ctx.restore();
          });
        }

        CLOUDS_3D.forEach((c, idx) => {
          const driftX =
            ((c.x + time * 16 * c.speed) % (WORLD_WIDTH - 400)) + 200;
          const cloudPos = elevate(driftX, c.y, 160);
          ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
          ctx.beginPath();
          ctx.ellipse(
            cloudPos.x,
            cloudPos.y,
            c.w,
            c.h + Math.sin(time + idx) * 6,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        });

        ctx.restore();

        // Viñeta azul institucional suave en modo reposo para resaltar la portada clara
        if (modoReposo) {
          const vignette = ctx.createRadialGradient(
            width / 2,
            height / 2,
            Math.min(width, height) * 0.28,
            width / 2,
            height / 2,
            Math.max(width, height) * 0.82
          );
          vignette.addColorStop(0, "rgba(54, 98, 178, 0.04)");
          vignette.addColorStop(1, "rgba(54, 98, 178, 0.42)");
          ctx.fillStyle = vignette;
          ctx.fillRect(0, 0, width, height);
        }

        // =========================================================
        // ONDAS EXPANSIVAS DE CONFIRMACIÓN TÁCTIL (AZUL COLBÚN)
        // =========================================================
        if (ripplesRef.current.length > 0) {
          const now = performance.now();
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const remaining: TouchRipple[] = [];
          for (let i = 0; i < ripplesRef.current.length; i++) {
            const r = ripplesRef.current[i];
            const duration = r.isHit ? 650 : 420;
            const progress = (now - r.startTime) / duration;
            if (progress >= 1) continue;

            remaining.push(r);
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const alpha = 1 - progress;

            if (r.isHit) {
              // Onda principal Azul Colbún + anillo interior del color de categoría del hito
              const outerRadius = 14 + easeOut * 66;
              const innerRadius = 8 + easeOut * 42;

              ctx.beginPath();
              ctx.arc(r.x, r.y, outerRadius, 0, Math.PI * 2);
              ctx.strokeStyle = "#00B2E6";
              ctx.lineWidth = 3.5 * (1 - progress * 0.6);
              ctx.globalAlpha = alpha * 0.92;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(r.x, r.y, innerRadius, 0, Math.PI * 2);
              ctx.strokeStyle = r.color;
              ctx.lineWidth = 2.5 * (1 - progress * 0.5);
              ctx.globalAlpha = alpha * 0.88;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(r.x, r.y, innerRadius * 0.75, 0, Math.PI * 2);
              ctx.fillStyle = "#00B2E6";
              ctx.globalAlpha = alpha * 0.22;
              ctx.fill();
            } else {
              // Onda limpia celeste-blanca al tocar cualquier punto del mapa
              const radius = 10 + easeOut * 44;

              ctx.beginPath();
              ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
              ctx.strokeStyle = "#00B2E6";
              ctx.lineWidth = 2.5 * (1 - progress * 0.5);
              ctx.globalAlpha = alpha * 0.8;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(r.x, r.y, radius * 0.45, 0, Math.PI * 2);
              ctx.fillStyle = "#ffffff";
              ctx.globalAlpha = alpha * 0.24;
              ctx.fill();
            }
          }

          ctx.globalAlpha = 1;
          ctx.restore();
          ripplesRef.current = remaining;
        }

        animationFrameId = requestAnimationFrame(render);
      };

      animationFrameId = requestAnimationFrame(render);

      return () => {
        cancelAnimationFrame(animationFrameId);
        window.removeEventListener("resize", handleResize);
      };
    }, [modoReposo, categoriaActiva, hitoSeleccionado, hitos]);

    const screenToWorld = (clientX: number, clientY: number) => {
      const cam = camRef.current;
      const width = window.innerWidth;
      const height = window.innerHeight;

      const sx = (clientX - width / 2) / cam.zoom;
      const sy = (clientY - height / 2) / (cam.zoom * cam.pitch);

      const cos = Math.cos(-cam.yaw);
      const sin = Math.sin(-cam.yaw);

      const worldX = sx * cos - sy * sin + cam.x;
      const worldY = sx * sin + sy * cos + cam.y;
      return { worldX, worldY };
    };

    const buscarHitoEnPuntoTactil = (clientX: number, clientY: number) => {
      if (modoReposo) return null;
      const cam = camRef.current;
      const { worldX, worldY } = screenToWorld(clientX, clientY);

      const hitosVisibles = hitos.filter(
        (f) =>
          categoriaActiva === "Todas" ||
          f.properties.categoria === categoriaActiva
      );

      for (const feature of hitosVisibles) {
        const groundPos = projectGeoToCanvas(
          feature.geometry.coordinates[0],
          feature.geometry.coordinates[1]
        );
        const baseZ = getTerrainBaseZ(groundPos.x, groundPos.y);
        const factorZ = ((baseZ + 95) * (1 - cam.pitch * 0.45)) / cam.pitch;

        const topPos = {
          x: groundPos.x - Math.sin(cam.yaw) * factorZ,
          y: groundPos.y - Math.cos(cam.yaw) * factorZ,
        };

        const distTop = Math.hypot(worldX - topPos.x, worldY - topPos.y);
        const distGround = Math.hypot(worldX - groundPos.x, worldY - groundPos.y);

        if (distTop < 58 || distGround < 48) {
          return { feature, groundPos };
        }
      }
      return null;
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (modoReposo) return;
      onActividad();
      camRef.current.isDragging = true;
      camRef.current.pointerMoved = false;
      camRef.current.dragStartX = e.clientX;
      camRef.current.dragStartY = e.clientY;

      // Feedback táctil inmediato justo bajo el dedo en Azul Colbún / categoría
      const rect = e.currentTarget.getBoundingClientRect();
      const hit = buscarHitoEnPuntoTactil(e.clientX, e.clientY);
      const hitColor = hit
        ? COLORES_CATEGORIA_COLBUN[hit.feature.properties.categoria] ||
          hit.feature.properties.color_hex
        : "#00B2E6";
      spawnRipple(
        e.clientX - rect.left,
        e.clientY - rect.top,
        Boolean(hit),
        hitColor
      );
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (modoReposo || pinchDistRef.current !== null) return;
      const cam = camRef.current;

      if (cam.isDragging) {
        onActividad();
        const dx = e.clientX - cam.dragStartX;
        const dy = e.clientY - cam.dragStartY;
        if (Math.hypot(dx, dy) > 6) {
          cam.pointerMoved = true;
          notificarMovimiento(true);
        }

        const cos = Math.cos(-cam.yaw);
        const sin = Math.sin(-cam.yaw);
        const scaledDx = dx / cam.zoom;
        const scaledDy = dy / (cam.zoom * cam.pitch);

        cam.targetX -= scaledDx * cos - scaledDy * sin;
        cam.targetY -= scaledDx * sin + scaledDy * cos;

        cam.dragStartX = e.clientX;
        cam.dragStartY = e.clientY;
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (modoReposo) return;
      onActividad();
      const cam = camRef.current;
      cam.isDragging = false;
      notificarMovimiento(false);

      if (!cam.pointerMoved && pinchDistRef.current === null) {
        const hit = buscarHitoEnPuntoTactil(e.clientX, e.clientY);
        if (hit) {
          const yaSeleccionado =
            hitoSeleccionado?.id_hito === hit.feature.properties.id_hito;
          onSelectHito(hit.feature.properties);
          if (!yaSeleccionado) {
            focusPoint(hit.groundPos.x, hit.groundPos.y);
          }
        } else if (hitoSeleccionado) {
          onEmptyClick();
        }
      }
    };

    const handlePointerCancel = () => {
      camRef.current.isDragging = false;
      pinchDistRef.current = null;
      notificarMovimiento(false);
    };

    const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchDistRef.current = d;
        camRef.current.pointerMoved = true;
        notificarMovimiento(true);
      }
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (e.touches.length === 2 && pinchDistRef.current !== null) {
        onActividad();
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const ratio = d / pinchDistRef.current;
        camRef.current.targetZoom *= ratio;
        pinchDistRef.current = d;
      }
    };

    const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (e.touches.length < 2) {
        pinchDistRef.current = null;
        if (!camRef.current.isDragging) {
          notificarMovimiento(false);
        }
      }
    };

    const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (modoReposo) return;
      onActividad();
      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
      camRef.current.targetZoom *= zoomFactor;

      notificarMovimiento(true);
      if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
      wheelTimeoutRef.current = setTimeout(() => {
        notificarMovimiento(false);
      }, 350);
    };

    return (
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        className="w-full h-full touch-none cursor-default active:cursor-grabbing"
      />
    );
  }
);

export default LienzoMapa3D;