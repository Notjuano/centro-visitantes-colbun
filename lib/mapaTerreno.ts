export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;
export const INACTIVITY_LIMIT_MS = 180000; // 3 minutos (180 s) para retorno a portada

// Dimensiones del lienzo base pre-renderizado en memoria (Offscreen Canvas)
export const BAKE_MIN_X = -1100;
export const BAKE_MIN_Y = -900;
export const BAKE_WIDTH = 4600;
export const BAKE_HEIGHT = 3400;
export const BAKE_SCALE = 0.55;

// Etiquetas cortas para evitar colisiones visuales en pantallas táctiles
export const TOUCH_SHORT_LABELS: Record<string, string> = {
  "hito-01": "Centro Visitantes",
  "hito-02": "Central Angostura",
  "hito-03": "Mirador Huequecura",
  "hito-04": "San Sebastián",
  "hito-05": "Camping Los Notros",
  "hito-06": "Puente Colgante",
  "hito-07": "Espacio Arboretum",
  "hito-08": "Los Copihues",
  "hito-09": "Playa Quilaco",
  "hito-10": "Puente Biobío",
  "hito-11": "S/E Los Notros",
  "hito-12": "Artesanía y Ruca",
};

const GEO_BOUNDS = {
  minLon: -72.0,
  maxLon: -71.95,
  minLat: -37.772,
  maxLat: -37.74,
};

export function projectGeoToCanvas(lon: number, lat: number) {
  const x =
    ((lon - GEO_BOUNDS.minLon) / (GEO_BOUNDS.maxLon - GEO_BOUNDS.minLon)) *
      (WORLD_WIDTH * 0.65) +
    WORLD_WIDTH * 0.175;
  const y =
    ((GEO_BOUNDS.maxLat - lat) / (GEO_BOUNDS.maxLat - GEO_BOUNDS.minLat)) *
      (WORLD_HEIGHT * 0.65) +
    WORLD_HEIGHT * 0.175;
  return { x, y };
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export const MOUNTAINS_3D: Array<{
  x: number;
  y: number;
  r: number;
  h: number;
  label?: string;
}> = [
  { x: -120, y: 120, r: 300, h: 260 },
  { x: 220, y: -110, r: 280, h: 245 },
  { x: 1180, y: -130, r: 300, h: 275 },
  { x: 1620, y: -100, r: 280, h: 255 },
  { x: 2420, y: 180, r: 310, h: 270 },
  { x: 2520, y: 680, r: 300, h: 250 },
  { x: 2460, y: 1180, r: 290, h: 235 },
  { x: 2180, y: 1580, r: 280, h: 220 },
  { x: 1580, y: 1680, r: 270, h: 205 },
  { x: 320, y: 1620, r: 280, h: 210 },
  { x: -140, y: 1180, r: 290, h: 225 },
  { x: -180, y: 640, r: 280, h: 230 },

  { x: 390, y: 275, r: 185, h: 195, label: "QUILLAILEO" },
  { x: 545, y: 135, r: 160, h: 215 },
  { x: 1155, y: 165, r: 205, h: 235, label: "LAS QUINIENTAS" },
  { x: 1435, y: 175, r: 220, h: 250 },
  { x: 1690, y: 190, r: 185, h: 215, label: "SALTOS DE NEWENKO" },
  { x: 2075, y: 495, r: 235, h: 245, label: "CERRO VAQUECHA" },
  { x: 2085, y: 835, r: 235, h: 230, label: "CERRO EL TREN" },
  { x: 1955, y: 1265, r: 220, h: 200 },
  { x: 1560, y: 1395, r: 215, h: 175, label: "CERRO EL PADRE" },
  { x: 520, y: 1330, r: 215, h: 170 },
  { x: 295, y: 720, r: 215, h: 185 },
];

function isInsideWaterOrStructures(x: number, y: number): boolean {
  if (distToSegment(x, y, 680, -500, 845, 200) < 92) return true;
  if (distToSegment(x, y, 845, 200, 790, 440) < 98) return true;
  if (distToSegment(x, y, 790, 440, 895, 710) < 108) return true;
  if (distToSegment(x, y, 895, 710, 1045, 1040) < 138) return true;

  if (distToSegment(x, y, 2550, -350, 1950, 240) < 142) return true;
  if (distToSegment(x, y, 1950, 240, 1790, 430) < 148) return true;
  if (distToSegment(x, y, 1790, 430, 1690, 535) < 115) return true;
  if (distToSegment(x, y, 1690, 535, 1390, 775) < 178) return true;
  if (distToSegment(x, y, 1390, 775, 1045, 1040) < 172) return true;

  if (distToSegment(x, y, 1045, 1040, 915, 1395) < 118) return true;
  if (distToSegment(x, y, 915, 1395, 760, 2100) < 118) return true;

  if (distToSegment(x, y, 2450, 720, 1890, 1060) < 55) return true;
  if (distToSegment(x, y, 1890, 1060, 1220, 1950) < 55) return true;

  const clearZones = [
    { x: 1420, y: 935, r: 75 },
    { x: 1045, y: 1045, r: 100 },
    { x: 1155, y: 720, r: 60 },
    { x: 1385, y: 585, r: 85 },
    { x: 1585, y: 805, r: 95 },
    { x: 1135, y: 1270, r: 80 },
    { x: 1655, y: 1085, r: 70 },
    { x: 1855, y: 455, r: 70 },
    { x: 885, y: 980, r: 55 },
    { x: 640, y: 560, r: 55 },
    { x: 840, y: 320, r: 75 },
    { x: 1365, y: 1135, r: 70 },
    { x: 650, y: 1140, r: 70 },
    { x: 1215, y: 480, r: 65 },
  ];
  for (const cz of clearZones) {
    if (Math.hypot(x - cz.x, y - cz.y) < cz.r) return true;
  }

  for (const m of MOUNTAINS_3D) {
    if (Math.hypot(x - m.x, y - m.y) < m.r * 0.88) return true;
  }

  return false;
}

export function getTerrainBaseZ(x: number, y: number): number {
  if (x >= 910 && x <= 1580 && y >= 240 && y <= 775) {
    const dHueq = distToSegment(x, y, 845, 220, 1020, 950);
    const dBio = distToSegment(x, y, 1880, 290, 1060, 980);
    if (dHueq > 75 && dBio > 105) return 24;
  }
  if (x >= 420 && x <= 920 && y >= 390 && y <= 1020) {
    const dHueq = distToSegment(x, y, 790, 420, 1045, 1040);
    if (dHueq > 80) return 18;
  }
  return 0;
}

function treeHash(seed: number): number {
  const n = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return n - Math.floor(n);
}

export const SORTED_TREES_3D = Array.from({ length: 340 }, (_, i) => {
  const rx = treeHash(i * 3.17 + 1.23);
  const ry = treeHash(i * 7.91 + 4.56);
  const rVar = treeHash(i * 13.37 + 9.81);

  const x = -50 + Math.floor(rx * 2550);
  const y = -50 + Math.floor(ry * 1750);

  return {
    x,
    y,
    baseZ: getTerrainBaseZ(x, y),
    radius: 11 + Math.floor(rVar * 7),
    height: 26 + Math.floor(rx * 16),
    type: i % 4 === 0 ? "araucaria" : "nativo",
    colorTop: i % 3 === 0 ? "#22c55e" : i % 2 === 0 ? "#16a34a" : "#15803d",
    colorSide: "#14532d",
  };
})
  .filter((t) => !isInsideWaterOrStructures(t.x, t.y))
  .sort((a, b) => a.y - b.y);

export const CLOUDS_3D = [
  { x: 550, y: 460, w: 320, h: 105, speed: 0.22 },
  { x: 1520, y: 390, w: 360, h: 120, speed: 0.16 },
  { x: 1120, y: 1080, w: 340, h: 105, speed: 0.2 },
];

export function buildStaticGroundCanvas(): HTMLCanvasElement {
  const offscreen = document.createElement("canvas");
  offscreen.width = Math.round(BAKE_WIDTH * BAKE_SCALE);
  offscreen.height = Math.round(BAKE_HEIGHT * BAKE_SCALE);
  const ctx = offscreen.getContext("2d")!;

  ctx.save();
  ctx.scale(BAKE_SCALE, BAKE_SCALE);
  ctx.translate(-BAKE_MIN_X, -BAKE_MIN_Y);

  ctx.fillStyle = "#132d21";
  ctx.fillRect(BAKE_MIN_X, BAKE_MIN_Y, BAKE_WIDTH, BAKE_HEIGHT);

  const cols = 18;
  const rows = 14;
  const stepX = BAKE_WIDTH / cols;
  const stepY = BAKE_HEIGHT / rows;
  const palette = ["#183b2b", "#1c4331", "#153325", "#1f4935", "#132d21", "#22503a"];

  const grid: Array<Array<{ x: number; y: number }>> = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts: Array<{ x: number; y: number }> = [];
    for (let c = 0; c <= cols; c++) {
      const jx = Math.sin(r * 7.3 + c * 13.1) * 48;
      const jy = Math.cos(r * 11.7 + c * 5.9) * 42;
      rowPts.push({
        x: BAKE_MIN_X + c * stepX + jx,
        y: BAKE_MIN_Y + r * stepY + jy,
      });
    }
    grid.push(rowPts);
  }

  ctx.strokeStyle = "rgba(110, 231, 183, 0.06)";
  ctx.lineWidth = 1.5;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p00 = grid[r][c];
      const p10 = grid[r][c + 1];
      const p01 = grid[r + 1][c];
      const p11 = grid[r + 1][c + 1];

      ctx.fillStyle = palette[(r * 3 + c * 5) % palette.length];
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = palette[(r * 7 + c * 2 + 1) % palette.length];
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(p01.x, p01.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  const valleyGlow = ctx.createRadialGradient(1220, 780, 120, 1220, 780, 1350);
  valleyGlow.addColorStop(0, "rgba(40, 94, 68, 0.85)");
  valleyGlow.addColorStop(0.6, "rgba(28, 67, 49, 0.45)");
  valleyGlow.addColorStop(1, "rgba(17, 41, 30, 0)");
  ctx.fillStyle = valleyGlow;
  ctx.fillRect(BAKE_MIN_X, BAKE_MIN_Y, BAKE_WIDTH, BAKE_HEIGHT);

  const lowPolyFields = [
    {
      pts: [
        { x: 1180, y: 1060 },
        { x: 1410, y: 970 },
        { x: 1490, y: 1130 },
        { x: 1240, y: 1210 },
      ],
      color: "rgba(132, 169, 92, 0.26)",
    },
    {
      pts: [
        { x: 1425, y: 965 },
        { x: 1620, y: 890 },
        { x: 1710, y: 1030 },
        { x: 1510, y: 1120 },
      ],
      color: "rgba(180, 154, 90, 0.22)",
    },
    {
      pts: [
        { x: 540, y: 1050 },
        { x: 820, y: 990 },
        { x: 855, y: 1170 },
        { x: 590, y: 1220 },
      ],
      color: "rgba(168, 146, 88, 0.24)",
    },
    {
      pts: [
        { x: 1790, y: 420 },
        { x: 1940, y: 375 },
        { x: 1965, y: 515 },
        { x: 1810, y: 555 },
      ],
      color: "rgba(176, 152, 94, 0.25)",
    },
  ];
  lowPolyFields.forEach((field) => {
    ctx.fillStyle = field.color;
    ctx.strokeStyle = "rgba(167, 243, 208, 0.15)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    field.pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  const beachQuilacoGrad = ctx.createLinearGradient(1480, 740, 1680, 880);
  beachQuilacoGrad.addColorStop(0, "#fde047");
  beachQuilacoGrad.addColorStop(0.6, "#facc15");
  beachQuilacoGrad.addColorStop(1, "#ca8a04");
  ctx.fillStyle = beachQuilacoGrad;
  ctx.beginPath();
  ctx.moveTo(1465, 845);
  ctx.quadraticCurveTo(1545, 730, 1665, 715);
  ctx.quadraticCurveTo(1685, 825, 1605, 885);
  ctx.quadraticCurveTo(1525, 905, 1465, 845);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(254, 240, 138, 0.65)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.moveTo(1315, 640);
  ctx.bezierCurveTo(1345, 590, 1395, 545, 1450, 530);
  ctx.bezierCurveTo(1475, 565, 1460, 620, 1410, 655);
  ctx.bezierCurveTo(1370, 675, 1330, 665, 1315, 640);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(980, 1045);
  ctx.lineTo(1100, 1045);
  ctx.lineTo(840, 2100);
  ctx.lineTo(680, 2100);
  ctx.closePath();
  ctx.fill();

  const waterGrad = ctx.createLinearGradient(600, 0, 1900, 1600);
  waterGrad.addColorStop(0, "#0369a1");
  waterGrad.addColorStop(0.4, "#0284c7");
  waterGrad.addColorStop(0.75, "#0ea5e9");
  waterGrad.addColorStop(1, "#0284c7");

  ctx.save();
  ctx.shadowColor = "rgba(14, 165, 233, 0.45)";
  ctx.shadowBlur = 20;
  ctx.fillStyle = waterGrad;

  ctx.beginPath();
  ctx.moveTo(640, -600);
  ctx.bezierCurveTo(710, -250, 825, 40, 805, 205);
  ctx.bezierCurveTo(785, 310, 710, 390, 735, 495);
  ctx.bezierCurveTo(765, 615, 845, 725, 905, 865);
  ctx.bezierCurveTo(945, 955, 975, 1015, 995, 1050);
  ctx.lineTo(1105, 1050);
  ctx.bezierCurveTo(1085, 965, 1025, 855, 965, 715);
  ctx.bezierCurveTo(905, 585, 825, 475, 825, 385);
  ctx.bezierCurveTo(825, 315, 875, 265, 890, 205);
  ctx.bezierCurveTo(910, 40, 790, -250, 730, -600);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(2580, -450);
  ctx.bezierCurveTo(2280, -140, 2040, 95, 1885, 235);
  ctx.bezierCurveTo(1755, 295, 1685, 375, 1655, 465);
  ctx.bezierCurveTo(1635, 515, 1585, 555, 1515, 605);
  ctx.bezierCurveTo(1385, 705, 1245, 765, 1145, 815);
  ctx.bezierCurveTo(1065, 865, 1015, 955, 995, 1050);
  ctx.lineTo(1105, 1050);
  ctx.bezierCurveTo(1235, 985, 1365, 945, 1485, 865);
  ctx.bezierCurveTo(1615, 775, 1715, 645, 1785, 545);
  ctx.bezierCurveTo(1865, 465, 1935, 395, 1995, 285);
  ctx.bezierCurveTo(2160, 140, 2410, -110, 2710, -410);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(995, 1055);
  ctx.bezierCurveTo(945, 1220, 825, 1580, 700, 2100);
  ctx.lineTo(835, 2100);
  ctx.bezierCurveTo(965, 1580, 1055, 1220, 1090, 1055);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(2550, 680);
  ctx.quadraticCurveTo(1850, 1120, 1180, 1950);
  ctx.lineTo(1240, 1950);
  ctx.quadraticCurveTo(1900, 1150, 2590, 720);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(186, 230, 253, 0.48)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.ellipse(968, 1235, 20, 58, 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1f4e37";
  ctx.beginPath();
  ctx.ellipse(968, 1235, 13, 44, 0.26, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(1525, 795);
  ctx.rotate(-0.55);
  ctx.fillStyle = "#78350f";
  ctx.strokeStyle = "#fcd34d";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-9, -36, 18, 72, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(1455, 615);
  ctx.rotate(0.65);
  ctx.fillStyle = "#78350f";
  ctx.strokeStyle = "#fcd34d";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-8, -28, 16, 56, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
  return offscreen;
}