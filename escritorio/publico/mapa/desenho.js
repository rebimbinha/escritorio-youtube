// O escritório visto de cima: piso aberto, cada área no seu tapete, parede só no fundo e na cabine de voz.
// Bonecos, plantas, fogo e objetos vêm dos assets; móveis e telas são desenhados aqui.
// O miolo (0,0 até L,A) fica sempre no centro da tela; as alas dos lados e o alto da parede preenchem o que sobrar.
export const L = 1290,
  A = 960,
  ALA = 800,
  ALTO = 360,
  BAIXO = 260;
let COR = "#19a583"; // a cor do canal
const T = "#1b1a26"; // contorno, igual ao dos bonecos
export const POSTOS = {
  // x do centro e y dos pés
  pauta: [150, 262],
  inserts: [330, 262],
  roteiro: [510, 262],
  narracao: [1130, 258],
  encaixe: [810, 262],
  montagem: [150, 580],
  motion: [330, 580],
  personagem: [510, 580],
  som: [690, 580],
  thumb: [940, 580],
  publicacao: [1000, 866],
  depois: [1200, 866],
};
export const QUADRO = [600, 14, 128, 62];
export const CABINE = [1004, 22, 262, 286],
  TELAO = [886, 664, 232, 116];
export const JANELAS = [
  [36, 14, 84],
  [206, 14, 84],
  [386, 14, 84],
  [872, 14, 84],
  [-330, 14, 70],
  [-500, 14, 84],
  [-680, 14, 84],
  [1690, 14, 84],
  [1860, 14, 84],
  [2030, 14, 60],
];
export const AQUARIO = [1330, 60, 214, 92];
export const LAREIRA = [-170, 120];
const img = {},
  medidas = {},
  feitos = {};
const FIGURA = {
  cafe: "☕",
  cha: "🍵",
  maca: "🍎",
  rosquinha: "🍩",
  biscoito: "🍪",
  sanduiche: "🥪",
  lamen: "🍜",
  bolo: "🍰",
  pizza: "🍕",
  croissant: "🥐",
  lanche: "🍔",
  duvida: "❓",
  balao: "💬",
  nota: "🎵",
  nota2: "🎶",
  estrela: "⭐",
  coracao: "❤️",
  joinha: "👍",
  sono: "💤",
  trofeu: "🏆",
  trofeu2: "🏆",
  moeda: "🪙",
  lupa: "🔍",
  bau: "📦",
  pergaminho: "📰",
  tesoura: "✂️",
  livro_v: "📗",
  livro_a: "📘",
  livro_p: "📖",
  lampiao: "🕯️",
  peixe1: "🐠",
  peixe2: "🐟",
  peixe3: "🐡",
  peixe4: "🐠",
  pato: "🦆",
  fantoche: "🧸",
  mao: "👋",
};
function figura(n) {
  if (feitos[n]) return feitos[n];
  const k = document.createElement("canvas");
  k.width = k.height = 22;
  const x = k.getContext("2d");
  x.font = '16px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(FIGURA[n], 11, 12);
  return (feitos[n] = k);
}
export const item = (ctx, n, x, y, q = 24) => {
  if (!FIGURA[n]) return;
  const s = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(figura(n), x - q / 2, y - q / 2, q, q);
  ctx.imageSmoothingEnabled = s;
}; // x e y do centro
const carrega = (n, src) =>
  new Promise((ok) => {
    const i = new Image();
    i.onload = () => {
      img[n] = i;
      ok();
    };
    i.onerror = ok;
    i.src = src;
  });
const BONECOS = [
  "mestre",
  "pauta",
  "inserts",
  "roteiro",
  "encaixe",
  "montagem",
  "motion",
  "personagem",
  "som",
  "thumb",
  "depois",
  "dono1",
  "dono2",
  "dono3",
  "dono4",
];
export async function carregar() {
  Object.assign(medidas, await (await fetch("/assets/bonecos/medidas.json")).json());
  await Promise.all(BONECOS.map((b) => carrega(b, `/assets/bonecos/${b}.png`)));
  vestir("dono1");
  montar();
}
export function vestir(qual) {
  img.dono = img[qual] || img.dono1;
  medidas.dono = medidas[qual] || medidas.dono1;
}
export function pintarCor(cor) {
  if (cor === COR) return;
  COR = cor;
  moveis.length = 0;
  bloqueios.length = 0;
  livre = null;
  montar();
}

let c; // contexto em uso
const r = (x, y, w, h, cor) => {
  c.fillStyle = cor;
  c.fillRect(x, y, w, h);
};
const cx = (x, y, w, h, cor, luz, b = 3) => {
  r(x, y, w, h, T);
  r(x + b, y + b, w - 2 * b, h - 2 * b, cor);
  if (luz) r(x + b, y + b, w - 2 * b, 3, luz);
};
const sombra = (x, y, w, h = 10) => {
  c.fillStyle = "#0000002b";
  c.beginPath();
  c.ellipse(x + w / 2, y, w / 2, h, 0, 0, 7);
  c.fill();
};

function planta(x, y, k = 0) {
  sombra(x - 18, y, 36, 7);
  cx(x - 13, y - 20, 26, 21, k ? "#e8e0d0" : "#c8643c", k ? "#fff" : "#e08a5c");
  const folhas = k
    ? [
        [-13, -30, 11, 9],
        [13, -31, 11, 9],
        [-8, -42, 11, 10],
        [9, -43, 11, 10],
        [0, -53, 11, 11],
        [0, -34, 13, 11],
      ]
    : [
        [-14, -32, 7, 16, -0.9],
        [14, -32, 7, 16, 0.9],
        [-8, -40, 7, 19, -0.4],
        [8, -40, 7, 19, 0.4],
        [0, -44, 7, 21, 0],
      ];
  const f = k ? ["#2c6f5a", "#3a8f6d", "#57b184"] : ["#2f7d52", "#3f9c63", "#59b979"];
  for (const [cor, m] of [
    [T, 3],
    [null, 0],
  ])
    folhas.forEach(([a, b, p, q, g = 0], i) => {
      c.fillStyle = cor || f[i % 3];
      c.beginPath();
      c.ellipse(x + a, y + b, p + m, q + m, g, 0, 7);
      c.fill();
      if (!cor) {
        c.fillStyle = "#9be0a8";
        c.beginPath();
        c.ellipse(x + a - 2, y + b - q / 3, p / 3, q / 4, g, 0, 7);
        c.fill();
      }
    });
}
function estante(x, y, w = 76) {
  cx(x, y, w, 100, "#8a5a37", "#b27d50");
  const cores = ["#d8574a", "#e9b949", "#5a9bd0", "#6fae72", "#efe4cd", "#9a6fc0"];
  for (let p = 0; p < 3; p++) {
    r(x + 7, y + 9 + p * 30, w - 14, 24, "#4f3222");
    for (let i = 0, a = x + 9; a < x + w - 15; i++, a += 8) {
      const h = 14 + ((i * 7 + p * 5) % 8);
      r(a, y + 33 + p * 30 - h, 6, h, cores[(i * 5 + p * 2) % 6]);
    }
  }
}
function mesa(x, y, w, tampo = "#f3ead8", frente = "#cbb898") {
  // x do centro, y de cima
  sombra(x - w / 2, y + 62, w, 9);
  cx(x - w / 2, y, w, 40, tampo, "#ffffffaa");
  cx(x - w / 2 + 6, y + 37, w - 12, 24, frente);
  r(x - w / 2 + 20, y + 47, 34, 4, "#00000030");
  r(x + w / 2 - 54, y + 47, 34, 4, "#00000030");
}
function monitor(x, y, w = 92, h = 60) {
  r(x - 8, y + h - 2, 16, 14, T);
  cx(x - 20, y + h + 8, 40, 9, "#8c93a3");
  cx(x - w / 2, y, w, h, "#2b2f3d", "#4a5068", 3);
}
function teclado(x, y) {
  cx(x - 24, y, 48, 13, "#e5e7ee", null, 2);
  for (let i = 0; i < 5; i++) r(x - 19 + i * 8, y + 5, 5, 3, "#9aa1b3");
}
function caneca(x, y, cor) {
  cx(x, y, 13, 14, cor, "#ffffff80", 2);
  r(x + 13, y + 4, 4, 6, T);
}
function sofa(x, y, w, cor, luz) {
  sombra(x, y + 50, w, 9);
  cx(x, y, w, 30, cor, luz);
  cx(x, y + 22, w, 28, cor, luz);
  cx(x - 8, y + 12, 18, 38, cor, luz);
  cx(x + w - 10, y + 12, 18, 38, cor, luz);
  r(x + w / 2 - 1, y + 25, 3, 22, T);
}
function quadrinho(x, y, w, h, cor, f) {
  cx(x, y, w, h, "#d9a441", "#f6d27e");
  r(x + 6, y + 6, w - 12, h - 12, cor);
  f?.(x + 6, y + 6, w - 12, h - 12);
}
function tapete(x, y, w, h, cor, borda) {
  r(x, y, w, h, borda);
  r(x + 6, y + 6, w - 12, h - 12, cor);
  for (let i = x + 4; i < x + w - 4; i += 12) {
    r(i, y - 4, 5, 4, borda);
    r(i, y + h, 5, 4, borda);
  }
}

const bar = (x, y, w, h, n, f, cor) => {
  const p = w / n;
  for (let i = 0; i < n; i++) {
    const a = Math.max(2, Math.round(f(i) * h));
    r(x + i * p, y + h - a, p - 2, a, typeof cor === "function" ? cor(i) : cor);
  }
};
const onda = (x, y, w, h, t, cor) => {
  for (let i = 0; i < w; i += 4) {
    const a = Math.abs(Math.sin(i * 0.31 + t * 0.9) * Math.sin(i * 0.09 + t * 0.3)) * h;
    r(x + i, y + (h - a) / 2, 2, Math.max(2, a), cor);
  }
};
const TELAS = {
  // desenho dentro de cada monitor: x, y, w, h, tempo
  pauta(x, y, w, h, t) {
    r(x, y, w, h, "#0f3326");
    c.strokeStyle = "#2f8f5e";
    c.lineWidth = 2;
    for (const q of [10, 20, 29]) {
      c.beginPath();
      c.arc(x + w / 2, y + h / 2, q, 0, 7);
      c.stroke();
    }
    const a = t * 0.35;
    c.strokeStyle = "#8dffb0";
    c.beginPath();
    c.moveTo(x + w / 2, y + h / 2);
    c.lineTo(x + w / 2 + Math.cos(a) * 27, y + h / 2 + Math.sin(a) * 25);
    c.stroke();
    [
      [14, 12],
      [62, 18],
      [58, 40],
    ].forEach(([p, q], i) => (t + i * 5) % 14 < 9 && r(x + p, y + q, 5, 5, "#ffe08a"));
  },
  inserts(x, y, w, h, t) {
    r(x, y, w, h, "#1f2740");
    const k = ["#d8574a", "#e9b949", "#5a9bd0", "#6fae72", "#9a6fc0", "#efe4cd"];
    for (let i = 0; i < 6; i++) {
      const a = x + 5 + (i % 3) * 27,
        b = y + 5 + ((i / 3) | 0) * 24;
      r(a, b, 23, 19, k[i]);
      r(a + 9, b + 6, 3, 8, "#fff");
      r(a + 12, b + 8, 3, 4, "#fff");
      if (((t / 5) | 0) % 6 === i) {
        c.strokeStyle = "#fff";
        c.lineWidth = 2;
        c.strokeRect(a, b, 23, 19);
      }
    }
  },
  roteiro(x, y, w, h, t) {
    r(x, y, w, h, "#fff6e8");
    const n = 6,
      q = (t / 2) % 40;
    for (let i = 0; i < n; i++) {
      const cheio = [60, 72, 48, 70, 54, 34][i],
        v = Math.max(0, Math.min(1, (q - i * 5) / 5));
      r(x + 7, y + 6 + i * 8, cheio * v, 4, i === 2 ? COR : "#605444");
    }
  },
  narracao(x, y, w, h, t) {
    r(x, y, w, h, "#2a1414");
    onda(x + 4, y + 6, w - 8, h - 14, t, "#ff8a70");
    if (t % 8 < 5) {
      c.fillStyle = "#ff3a2a";
      c.beginPath();
      c.arc(x + 9, y + 9, 4, 0, 7);
      c.fill();
    }
  },
  encaixe(x, y, w, h, t) {
    r(x, y, w, h, "#14292e");
    onda(x + 4, y + 4, w - 8, h - 8, 3, "#7fe0d0");
    r(x + ((t * 2) % w), y, 2, h, "#ffe08a");
  },
  encaixe2(x, y, w, h, t) {
    r(x, y, w, h, "#fff6e8");
    for (let i = 0; i < 5; i++) {
      r(x + 6, y + 6 + i * 9, [44, 52, 36, 50, 30][i], 4, "#605444");
      r(x + w - 13, y + 5 + i * 9, 7, 6, ((t / 4) | 0) % 6 > i ? (i === 3 ? COR : "#2f8f4e") : "#d9cdb5");
    }
  },
  montagem(x, y, w, h, t) {
    r(x, y, w, h, "#1d2030");
    const k = ["#5a9bd0", "#d8574a", "#6fae72", "#e9b949"];
    for (let l = 0; l < 4; l++)
      for (let i = 0, a = 4; a < w - 10; i++) {
        const g = 10 + ((i * 13 + l * 17) % 22);
        r(x + a, y + 6 + l * 12, Math.min(g, w - a - 4), 9, k[l]);
        a += g + 2 + ((i + l) % 3) * 3;
      }
    r(x + ((t * 1.6) % w), y, 2, h, "#fff");
  },
  motion(x, y, w, h, t) {
    r(x, y, w, h, "#281a3a");
    c.strokeStyle = "#9a6fc0";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x + 6, y + h - 6);
    c.bezierCurveTo(x + 40, y + h - 6, x + 40, y + 8, x + w - 8, y + 8);
    c.stroke();
    const p = (Math.sin(t * 0.25) + 1) / 2,
      s = 10 + p * 8;
    r(x + 8 + p * (w - 36), y + h - 14 - p * 30, s, s, COR);
    r(x + 11 + p * (w - 36), y + h - 11 - p * 30, 4, 4, "#ffd1c4");
  },
  personagem(x, y, w, h) {
    r(x, y, w, h, "#59d07a");
    item(c, "fantoche", x + w / 2, y + h / 2, 44);
  },
  som(x, y, w, h, t) {
    r(x, y, w, h, "#17212b");
    bar(
      x + 5,
      y + 6,
      w - 10,
      h - 12,
      9,
      (i) => 0.25 + 0.7 * Math.abs(Math.sin(t * 0.45 + i * 1.3)),
      (i) => (i > 6 ? COR : i > 4 ? "#e9b949" : "#5fd47f"),
    );
  },
  thumb(x, y, w, h, t) {
    r(x, y, w, h, "#7a1a10");
    r(x + 6, y + 5, 26, 26, "#fff6e8");
    r(x + 9, y + 8, 20, 16, "#5a9bd0");
    r(x + w - 32, y + 5, 26, 26, "#fff6e8");
    r(x + w - 29, y + 8, 20, 16, "#e9b949");
    r(x + w / 2 - 9, y + 12, 18, 26, "#fb7d17");
    r(x + w / 2 - 11, y + 7, 22, 9, "#d6221c");
    r(x + 10, y + h - 15, w - 20, 9, t % 12 < 9 ? "#fff6e8" : COR);
  },
  publicacao(x, y, w, h, t) {
    r(x, y, w, h, "#2c0f0a");
    r(x, y, w, h - 12, "#401610");
    const q = 1 + Math.sin(t * 0.2) * 0.06;
    c.fillStyle = COR;
    c.beginPath();
    c.roundRect(x + w / 2 - 30 * q, y + 20, 60 * q, 42, 10);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.moveTo(x + w / 2 - 8, y + 29);
    c.lineTo(x + w / 2 + 14, y + 41);
    c.lineTo(x + w / 2 - 8, y + 53);
    c.fill();
    r(x + 8, y + h - 8, w - 16, 3, "#ffffff50");
    r(x + 8, y + h - 8, (t * 1.5) % (w - 16), 3, "#fff");
  },
  depois(x, y, w, h, t) {
    r(x, y, w, h, "#fff6e8");
    const v = [0.2, 0.32, 0.28, 0.5, 0.62, 0.55, 0.9];
    bar(
      x + 8,
      y + 5,
      w - 16,
      h - 12,
      7,
      (i) => v[i] * Math.min(1, ((t % 60) + 6 - i) / 6),
      (i) => (i === 6 ? COR : "#8fa56c"),
    );
    r(x + 6, y + h - 6, w - 12, 2, T);
  },
};

// ---------- móveis soltos: cada um sabe onde encosta no chão, para o boneco passar na frente ou atrás
const moveis = [],
  bloqueios = [];
let DY = 0; // DY: a fileira de baixo foi descida, para abrir um corredor
function movel(x, y, w, h, base, f, pisa) {
  const k = document.createElement("canvas");
  k.width = w * 2;
  k.height = h * 2;
  c = k.getContext("2d");
  c.scale(2, 2);
  c.translate(-x, -y);
  c.imageSmoothingEnabled = false;
  f();
  moveis.push({ x, y: y + DY, w, h, base: base + DY, k });
  if (pisa) bloqueios.push([pisa[0], pisa[1] + DY, pisa[2], pisa[3]]);
}
const vasos = {};
function vaso(k) {
  if (vasos[k]) return vasos[k];
  const q = document.createElement("canvas");
  q.width = 136;
  q.height = 164;
  const a = c;
  c = q.getContext("2d");
  c.scale(2, 2);
  planta(34, 70, k);
  c = a;
  return (vasos[k] = q);
}
const planta_ = (x, y, k) =>
  movel(x - 34, y - 70, 68, 82, y, () => planta(x, y, k), [x - 14, y - 12, 28, 14]);
function cadeira(x, pe, cor = "#4a5068") {
  movel(x - 24, pe - 52, 48, 60, pe - 6, () => {
    sombra(x - 20, pe - 2, 40, 6);
    r(x - 2, pe - 18, 4, 14, T);
    cx(x - 16, pe - 6, 32, 6, "#33333f", null, 2);
    cx(x - 19, pe - 26, 38, 12, cor, "#ffffff30");
    cx(x - 17, pe - 50, 34, 26, cor, "#ffffff40");
  });
}
function baia(id, tampo, frente, larg = 160) {
  // mesa com monitor e cadeira
  const [x, pe] = POSTOS[id],
    y = pe - 122;
  movel(
    x - larg / 2 - 6,
    y - 74,
    larg + 12,
    154,
    y + 66,
    () => {
      mesa(x, y, larg, tampo, frente);
      for (const m of Object.keys(MONITORES))
        if (m.replace("2", "") === id) {
          const [mx, my, mw, mh] = MONITORES[m];
          monitor(mx, my, mw, mh);
        }
      teclado(x - 6, y + 18);
      ENFEITE[id]?.(x, y);
    },
    [x - larg / 2, y + 24, larg, 40],
  );
  cadeira(x, pe);
}
const MONITORES = {
  pauta: [150, 70, 92, 60],
  inserts: [330, 70, 92, 60],
  roteiro: [510, 70, 92, 60],
  narracao: [1086, 76, 84, 56],
  encaixe: [764, 72, 80, 54],
  encaixe2: [852, 72, 80, 54],
  montagem: [150, 386, 124, 62],
  motion: [330, 386, 104, 62],
  personagem: [510, 386, 92, 62],
  som: [690, 386, 84, 62],
  thumb: [940, 386, 100, 62],
  publicacao: [1002, 668, 224, 104],
  depois: [1200, 670, 116, 62],
};
export const telaDe = (id) => {
  const [x, y, w, h] = MONITORES[id];
  return [x, y + h / 2, w];
};
const PLACA = {
  pauta: "PAUTEIRO",
  inserts: "CAÇADOR",
  roteiro: "ROTEIRISTA",
  encaixe: "CONFERENTE",
  montagem: "MONTADOR",
  motion: "ANIMADOR",
  personagem: "BONEQUEIRO",
  som: "SONOPLASTA",
  thumb: "CAPISTA",
  depois: "ANALISTA",
};
const papel = (x, y) => {
  cx(x, y, 24, 20, "#fff6e8", null, 2);
  r(x + 4, y + 5, 16, 2, "#999");
  r(x + 4, y + 10, 12, 2, "#999");
};
const ENFEITE = {
  pauta: (x, y) => {
    caneca(x + 52, y + 12, "#d8574a");
    cx(x - 74, y + 6, 20, 24, "#e9b949", "#ffe08a", 2);
  },
  inserts: (x, y) => {
    caneca(x - 70, y + 12, "#5a9bd0");
    cx(x + 48, y + 10, 22, 8, "#6fae72", null, 2);
    cx(x + 50, y + 3, 22, 8, "#d8574a", null, 2);
  },
  roteiro: (x, y) => {
    papel(x + 46, y + 8);
    papel(x - 74, y + 10);
  },
  encaixe: (x, y) => papel(x + 58, y + 12),
  montagem: (x, y) => caneca(x + 56, y + 14, "#e9b949"),
  motion: (x, y) => {
    cx(x + 52, y + 4, 10, 22, COR, "#ff8a70", 2);
    cx(x + 64, y + 10, 10, 16, "#9a6fc0", null, 2);
  },
  personagem: (x, y) => {
    item(c, "fantoche", x + 56, y + 10, 34);
  },
  som: (x, y) => {
    cx(x - 74, y - 30, 28, 52, "#33333f", "#55556a");
    cx(x + 46, y - 30, 28, 52, "#33333f", "#55556a");
    for (const a of [-60, 60])
      for (const [b, s] of [
        [-16, 5],
        [6, 8],
      ]) {
        c.fillStyle = "#8d8fa3";
        c.beginPath();
        c.arc(x + a, y + b, s, 0, 7);
        c.fill();
      }
  },
  thumb: (x, y) => {
    cx(x + 54, y + 8, 12, 20, "#d8574a", null, 2);
    cx(x + 66, y + 4, 10, 24, "#5a9bd0", null, 2);
    cx(x - 72, y + 8, 12, 20, "#e9b949", null, 2);
  },
  depois: (x, y) => {
    papel(x + 50, y + 10);
    caneca(x - 70, y + 12, "#8fa56c");
  },
};

let fundo;
function montar() {
  fundo = document.createElement("canvas");
  const X0 = -ALA,
    LL = L + 2 * ALA;
  fundo.width = LL * 2;
  fundo.height = (ALTO + A + BAIXO) * 2;
  c = fundo.getContext("2d");
  c.scale(2, 2);
  c.translate(ALA, ALTO);
  c.imageSmoothingEnabled = false;
  // piso de madeira, um só, de ponta a ponta
  const pisoY = A + BAIXO;
  r(X0, 0, LL, pisoY, "#e6c394");
  for (let y = 96, l = 0; y < pisoY; y += 22, l++) {
    r(X0, y, LL, 2, "#d5ae7b");
    for (let x = X0 + ((l * 137) % 190); x < L + ALA; x += 190) {
      r(x, y, 2, 22, "#d5ae7b");
      const q = (l * 7 + (((x + ALA) / 19) | 0) * 3) % 11;
      if (q < 3) r(x + 2, y + 2, 188, 20, "#ffffff12");
      else if (q > 8) r(x + 2, y + 2, 188, 20, "#a8703818");
      if (q % 4 === 1) {
        r(x + 40 + q * 9, y + 9, 26, 2, "#d5ae7b90");
        r(x + 58 + q * 9, y + 13, 18, 2, "#d5ae7b90");
      }
    }
  }
  // parede do fundo: tijolo no alto, com vigas, e a faixa clara das janelas
  r(X0, -ALTO, LL, ALTO, "#a9583f");
  for (let y = -ALTO, l = 0; y < -8; y += 18, l++)
    for (let x = X0 - (l % 2) * 22; x < L + ALA; x += 44) {
      const q = (l * 5 + (((x + ALA) / 22) | 0) * 7) % 9;
      r(x + 1, y + 1, 42, 16, q < 2 ? "#b9674c" : q > 6 ? "#9b4c36" : "#b05e45");
      r(x + 1, y + 1, 42, 3, "#ffffff14");
    }
  r(X0, -14, LL, 14, "#7a4a2c");
  r(X0, -14, LL, 3, "#a9703f");
  r(X0, -2, LL, 3, T);
  for (let x = X0 + 20; x < L + ALA; x += 258) {
    r(x, -ALTO, 26, ALTO - 12, "#6b3f26");
    r(x, -ALTO, 5, ALTO - 12, "#8f5b36");
    r(x + 26, -ALTO, 4, ALTO - 12, "#00000030");
  }
  r(X0, 0, LL, 92, "#f6e7cb");
  for (let x = X0; x < L + ALA; x += 24) r(x, 0, 12, 74, "#efdcba");
  r(X0, 74, LL, 18, "#c98f55");
  r(X0, 74, LL, 3, "#e6b27c");
  for (let x = X0; x < L + ALA; x += 86) r(x, 77, 2, 15, "#a9703f");
  r(X0, 92, LL, 3, T);
  r(X0, 95, LL, 10, "#0000001a");
  for (const [x, y, w] of JANELAS) {
    cx(x, y, w, 54, "#a7dcec", null, 4);
    r(x + w / 2 - 2, y, 4, 54, T);
    c.save();
    c.beginPath();
    c.rect(x + 4, y + 4, w - 8, 46);
    c.clip();
    c.fillStyle = "#7cc09a";
    for (const [a, b, q] of [
      [12, 52, 16],
      [w - 16, 54, 20],
      [w / 2 + 6, 56, 14],
    ]) {
      c.beginPath();
      c.arc(x + a, y + b, q, 0, 7);
      c.fill();
    }
    r(x + 10, y + 12, 22, 5, "#ffffffc0");
    r(x + w - 32, y + 20, 18, 4, "#ffffffa0");
    c.restore();
    r(x + w / 2 - 2, y, 4, 54, T);
    r(x - 4, y + 52, w + 8, 6, "#c98f55");
  }
  cx(QUADRO[0] - 6, QUADRO[1] - 6, QUADRO[2] + 12, QUADRO[3] + 12, "#8a5a37", "#b27d50");
  r(QUADRO[0], QUADRO[1], QUADRO[2], QUADRO[3], "#fff6e8");
  quadrinho(146, 20, 38, 34, COR, (x, y) => {
    r(x + 4, y + 5, 8, 11, "#fff6e8");
    r(x + 15, y + 5, 8, 11, "#fff6e8");
  });
  quadrinho(318, 20, 42, 34, "#5a9bd0", (x, y, w, h) => {
    r(x, y + 14, w, h - 14, "#6fae72");
    r(x + 20, y + 3, 6, 6, "#ffe08a");
  });
  quadrinho(500, 16, 34, 42, "#28202e", (x, y, w) => {
    c.fillStyle = COR;
    c.beginPath();
    c.arc(x + w / 2, y + 15, 9, 0, 7);
    c.fill();
  });
  // tapetes: dizem a área sem levantar parede
  tapete(52, 128, 550, 164, "#9fb4d8", "#5c6fa3");
  tapete(706, 128, 208, 164, "#a9d3c6", "#4a7d79");
  c.save();
  c.translate(0, 60);
  tapete(52, 384, 736, 170, "#aab4c6", "#56627b");
  tapete(842, 384, 330, 170, "#f0c48a", "#a56c3a");
  tapete(440, 700, 300, 150, "#e9a58f", "#a3200c");
  tapete(872, 728, 254, 104, "#b9a3d6", "#5d4a80");
  tapete(1132, 700, 142, 130, "#bcd09a", "#66804b");
  for (let y = 644; y < 860; y += 30)
    for (let x = 24; x < 384; x += 30)
      r(x, y, 30, 30, ((x - 24) / 30 + (y - 644) / 30) % 2 ? "#f4ecdc" : "#dbe5dc"); // copa
  c.restore();
  tapete(-296, 176, 256, 128, "#c9584a", "#7a2418");
  tapete(-262, 190, 188, 100, "#d97a5f", "#f0c48a"); // alas
  tapete(-318, 452, 300, 150, "#8fb59c", "#4f7a63");
  tapete(-300, 760, 250, 130, "#b9a3d6", "#5d4a80");
  tapete(1322, 190, 236, 78, "#9ecbd6", "#3f7f93");
  tapete(1330, 424, 280, 190, "#e0c79a", "#8f6b3c");
  // cabine: a única sala fechada
  const [X, Y, W, H] = CABINE;
  r(X, Y, W, H, "#7a3a34");
  for (let i = X + 10; i < X + W - 8; i += 26) r(i, Y + 84, 12, H - 92, "#ffffff0c");
  r(X, Y, W, 74, "#4d2226");
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 3; j++) {
      const x = X + 9 + i * 27.5,
        y = Y + 8 + j * 22;
      r(x, y, 24, 18, "#8b3d3a");
      r(x + 3, y + 3, 18, 4, "#b25a53");
      r(x + 3, y + 10, 18, 4, "#a34d47");
    }
  r(X, Y + 74, W, 3, T);
  tapete(X + 60, Y + 182, 150, 66, "#e6c98f", "#d8574a");
  // ---- móveis
  baia("pauta");
  baia("inserts");
  baia("roteiro");
  baia("encaixe", "#eef3ee", "#8fb3a6", 176);
  proprios();
  alas();
  for (const e of ["montagem", "motion", "personagem", "som"]) baia(e, "#e8ebf2", "#8f99b0", 166);
  baia("thumb", "#fff1da", "#c98f55");
  baia("depois", "#f3ead8", "#8fa56c", 136);
  movel(
    X + 20,
    Y + 40,
    150,
    146,
    188,
    () => {
      mesa(1086, 146, 126, "#d9a46c", "#a56c3a");
      monitor(1086, 76, 84, 56);
      caneca(1120, 160, "#fff6e8");
    },
    [1022, 166, 128, 40],
  );
  // paredes da cabine: vidro na frente, com a porta aberta
  const muro = (x, y, w, h) => {
      r(x, y, w, h, T);
      r(x + 3, y + 3, w - 6, h - 6, "#5b2a2c");
      r(x + 3, y + 3, w - 6, 4, "#8b4a48");
    },
    vidro = (x, y, w, h) => {
      r(x, y, w, h, T);
      r(x + 3, y + 3, w - 6, h - 6, "#bfe6ee66");
      r(x + 10, y + 6, 6, h - 12, "#ffffff70");
      r(x + 20, y + 6, 3, h - 12, "#ffffff50");
    };
  movel(X - 8, Y - 4, 14, H + 8, Y + 90, () => muro(X - 8, Y - 4, 14, H + 8), [X - 8, Y, 14, H]);
  movel(X + W - 6, Y - 4, 14, H + 8, Y + 90, () => muro(X + W - 6, Y - 4, 14, H + 8), [X + W - 6, Y, 14, H]);
  movel(
    X + 84,
    Y + H - 40,
    W - 84,
    46,
    Y + H + 2,
    () => {
      vidro(X + 84, Y + H - 40, W - 84, 34);
      muro(X + 84, Y + H - 10, W - 84, 14);
    },
    [X + 84, Y + H - 12, W - 84, 16],
  );
  movel(X, Y + H - 12, 16, 16, Y + H + 2, () => muro(X - 2, Y + H - 10, 16, 14), [X, Y + H - 12, 16, 16]);
  // copa
  DY = 60;
  movel(
    36,
    560,
    300,
    150,
    700,
    () => {
      sombra(40, 700, 290, 9);
      cx(40, 572, 58, 128, "#e8edf2", "#fff");
      r(43, 618, 52, 3, T);
      r(88, 588, 4, 20, "#8c93a3");
      r(88, 632, 4, 26, "#8c93a3");
      r(50, 582, 12, 12, "#ffd45e");
      r(66, 586, 10, 14, "#f59ab0");
      cx(98, 640, 234, 24, "#fff6e8", "#fff");
      cx(98, 661, 234, 39, "#6b9c8c", "#8fbfae");
      for (const x of [156, 214, 272]) r(x, 664, 3, 33, T);
      for (const x of [144, 168, 260]) r(x, 676, 6, 4, "#ffe08a");
      cx(116, 592, 44, 50, "#3b3f4e", "#7d849c");
      r(124, 602, 18, 7, "#ff6a50");
      r(130, 620, 16, 16, T);
      r(134, 626, 8, 8, "#fff6e8"); // cafeteira
      cx(186, 622, 52, 20, "#d9a46c", "#f0c48a", 2);
      for (const [x, y, k] of [
        [192, 612, "#e0483a"],
        [206, 608, "#f0a030"],
        [220, 612, "#7fbf4d"],
      ]) {
        c.fillStyle = T;
        c.beginPath();
        c.arc(x + 6, y + 6, 8, 0, 7);
        c.fill();
        c.fillStyle = k;
        c.beginPath();
        c.arc(x + 6, y + 6, 6, 0, 7);
        c.fill();
      }
      cx(262, 606, 50, 36, "#c9ccd8", "#fff");
      r(268, 612, 28, 22, "#33333f");
      r(272, 616, 20, 14, "#ffb34d"); // forninho
    },
    [40, 652, 292, 46],
  );
  movel(
    140,
    752,
    130,
    74,
    812,
    () => {
      sombra(152, 814, 106, 9);
      r(200, 780, 10, 34, T);
      c.fillStyle = T;
      c.beginPath();
      c.ellipse(205, 780, 60, 24, 0, 0, 7);
      c.fill();
      c.fillStyle = "#f3ead8";
      c.beginPath();
      c.ellipse(205, 777, 57, 21, 0, 0, 7);
      c.fill();
      cx(180, 768, 26, 10, "#e9b949", "#ffe08a", 2);
      r(184, 764, 18, 5, "#e0483a");
      caneca(222, 768, "#d8574a");
    },
    [156, 778, 98, 36],
  );
  for (const x of [128, 282])
    movel(x - 18, 794, 36, 36, 800, () => {
      sombra(x - 14, 826, 28, 5);
      cx(x - 14, 798, 28, 12, "#d8574a", "#f0857a", 2);
      r(x - 9, 810, 4, 16, T);
      r(x + 5, 810, 4, 16, T);
    });
  // descanso
  movel(484, 676, 212, 76, 742, () => sofa(500, 684, 180, "#d8574a", "#f0857a"), [492, 712, 196, 28]);
  movel(
    530,
    776,
    120,
    50,
    818,
    () => {
      sombra(538, 818, 104, 7);
      cx(536, 780, 108, 24, "#a56c3a", "#d9a46c");
      r(544, 804, 6, 14, T);
      r(630, 804, 6, 14, T);
      caneca(556, 782, "#fff6e8");
      cx(590, 784, 34, 14, "#5a9bd0", "#a9d0f0", 2);
    },
    [540, 796, 100, 22],
  );
  movel(
    756,
    622,
    70,
    124,
    742,
    () => {
      sombra(760, 742, 62, 8);
      cx(760, 628, 62, 114, "#3b2a5c", "#7a5fb8");
      cx(768, 652, 46, 38, "#101522");
      r(774, 634, 34, 10, "#ffc936");
      cx(764, 692, 54, 16, "#5b4590", "#9a7fd6", 2);
      r(774, 688, 4, 10, T);
      c.fillStyle = COR;
      c.beginPath();
      c.arc(776, 686, 5, 0, 7);
      c.fill();
      r(794, 696, 6, 5, "#5fd47f");
      r(804, 696, 6, 5, "#ffc936");
    },
    [760, 712, 62, 30],
  ); // fliperama
  movel(
    440,
    740,
    60,
    70,
    798,
    () => {
      sombra(444, 798, 50, 7);
      c.fillStyle = T;
      c.beginPath();
      c.ellipse(469, 778, 28, 23, 0, 0, 7);
      c.fill();
      c.fillStyle = "#5a9bd0";
      c.beginPath();
      c.ellipse(469, 776, 25, 20, 0, 0, 7);
      c.fill();
      c.fillStyle = "#8fc3ea";
      c.beginPath();
      c.ellipse(463, 768, 12, 7, 0, 0, 7);
      c.fill();
    },
    [446, 774, 46, 24],
  );
  // estreia
  movel(
    882,
    598,
    240,
    128,
    722,
    () => {
      cx(890, 602, 224, 116, "#22202c", "#4b4660");
      r(920, 716, 8, 8, T);
      r(1076, 716, 8, 8, T);
    },
    [890, 700, 224, 22],
  );
  for (const x of [900, 1056])
    movel(x - 10, 762, 72, 62, 818, () => sofa(x, 768, 50, "#8a6fb0", "#b49ad6"), [x - 6, 792, 62, 26]);
  // capas: cavalete e estante; bebedouro, plantas
  movel(
    1048,
    428,
    92,
    118,
    540,
    () => {
      sombra(1056, 540, 76);
      r(1066, 500, 5, 40, T);
      r(1116, 500, 5, 40, T);
      r(1091, 462, 5, 76, T);
      cx(1054, 436, 80, 62, "#fff6e8", "#fff");
      r(1064, 446, 26, 18, "#e9b949");
      r(1096, 452, 28, 34, "#d8574a");
      r(1064, 470, 26, 18, "#5a9bd0");
    },
    [1062, 524, 64, 16],
  );
  movel(
    1190,
    398,
    82,
    110,
    502,
    () => {
      sombra(1192, 500, 78);
      estante(1192, 400, 78);
    },
    [1192, 470, 78, 32],
  );
  DY = 0;
  movel(
    630,
    100,
    62,
    128,
    222,
    () => {
      sombra(638, 222, 44, 6);
      cx(642, 168, 36, 54, "#e8edf2", "#fff");
      r(650, 180, 6, 8, "#5a9bd0");
      r(662, 180, 6, 8, "#d8574a");
      cx(645, 132, 30, 40, "#8fd0ea", "#d6f2fb");
      r(651, 144, 5, 18, "#ffffffa0");
    },
    [642, 200, 36, 22],
  );
  c = null;
  for (const [x, y, k] of [
    [34, 300, 0],
    [934, 300, 0],
    [1262, 420, 1],
    [400, 800, 0],
    [860, 940, 0],
    [-20, 330, 1],
    [-350, 200, 0],
    [-350, 640, 1],
    [1310, 330, 0],
    [1640, 330, 1],
    [1650, 640, 0],
    [-440, 420, 0],
    [-600, 700, 1],
    [-600, 220, 0],
    [1800, 240, 1],
    [1900, 640, 0],
  ])
    planta_(x, y, k);
}
// o cantinho de cada um: é aqui que ele fica quando está livre
function proprios() {
  const pe = (x, y, w) => sombra(x, y, w, 6);
  movel(
    36,
    298,
    76,
    80,
    372,
    () => {
      pe(42, 372, 62);
      r(48, 340, 5, 32, T);
      r(94, 340, 5, 32, T);
      cx(40, 302, 68, 48, "#c98f55", "#e6b27c");
      r(45, 307, 58, 38, "#d9a86c");
      for (const [x, y, q] of [
        [48, 310, "#ffe08a"],
        [66, 309, "#f59ab0"],
        [84, 312, "#9fd8e8"],
        [52, 327, "#c9f0a8"],
        [74, 328, "#fff6e8"],
      ]) {
        r(x, y, 14, 13, q);
        r(x + 5, y - 1, 3, 3, "#d8574a");
        r(x + 3, y + 6, 8, 1, "#00000060");
      }
    },
    [40, 354, 68, 20],
  ); // mural de ideias
}
// as alas: o que aparece quando a janela é larga
function alas() {
  movel(
    -250,
    0,
    166,
    160,
    150,
    () => {
      sombra(-240, 150, 146);
      cx(-240, 6, 140, 144, "#8d8f9c", "#b9bcc9");
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 4; x++)
          r(-235 + x * 34 - (y % 2) * 8, 14 + y * 19, 28, 15, (x + y) % 3 ? "#9a9dab" : "#7d808e");
      cx(-250, 34, 160, 14, "#a56c3a", "#d9a46c");
      cx(-212, 66, 84, 84, "#1b1216");
      r(-206, 72, 72, 74, "#2c1712");
      for (const [a, b] of [
        [-196, 136],
        [-172, 136],
        [-184, 126],
      ]) {
        cx(a, b, 28, 10, "#8a5a37", "#b27d50", 2);
      }
      item(c, "trofeu2", -222, 20, 30);
      item(c, "livro_v", -122, 24, 24);
      item(c, "lampiao", -140, 22, 26);
    },
    [-240, 118, 140, 34],
  );
  movel(-300, 194, 70, 74, 258, () => sofa(-290, 200, 50, "#5a8f7b", "#8fc4ae"), [-298, 230, 66, 28]);
  movel(-112, 194, 70, 74, 258, () => sofa(-102, 200, 50, "#5a8f7b", "#8fc4ae"), [-110, 230, 66, 28]);
  for (const x of [-84, -440, 1570, 1650])
    movel(
      x - 2,
      18,
      82,
      112,
      124,
      () => {
        sombra(x, 122, 78);
        estante(x, 20, 78);
      },
      [x, 92, 78, 32],
    );
  movel(
    -268,
    470,
    200,
    96,
    556,
    () => {
      sombra(-262, 556, 188);
      cx(-262, 492, 188, 46, "#2f7d6b", "#5fae9a");
      r(-259, 513, 182, 2, "#ffffffb0");
      r(-259, 495, 182, 2, "#ffffffb0");
      r(-172, 484, 4, 50, T);
      r(-171, 486, 2, 46, "#fff");
      for (const x of [-252, -92]) r(x, 538, 7, 18, T);
    },
    [-262, 516, 188, 40],
  );
  movel(
    -250,
    800,
    120,
    58,
    852,
    () => {
      sombra(-246, 852, 110);
      cx(-246, 806, 110, 26, "#a56c3a", "#d9a46c");
      r(-238, 832, 6, 20, T);
      r(-148, 832, 6, 20, T);
      item(c, "pizza", -214, 812, 30);
      item(c, "rosquinha", -180, 812, 26);
      item(c, "lanche", -154, 812, 26);
    },
    [-246, 828, 110, 24],
  );
  movel(
    AQUARIO[0] - 10,
    40,
    AQUARIO[2] + 20,
    146,
    176,
    () => {
      const [x, y, w, h] = AQUARIO;
      sombra(x, 176, w);
      cx(x - 4, y + h - 2, w + 8, 28, "#8a5a37", "#b27d50");
      cx(x - 4, y - 8, w + 8, h + 12, "#33333f", "#55556a");
      r(x, y, w, h, "#47aba9");
      r(x, y + h - 14, w, 14, "#e6cf9a");
      for (const [a, b] of [
        [20, 26],
        [34, 40],
        [150, 34],
        [170, 22],
        [186, 44],
      ]) {
        for (let i = 0; i < b; i += 4)
          r(x + a + (i % 8 ? 2 : 0), y + h - 12 - i, 5, 5, i % 3 ? "#2f8f5e" : "#57b184");
      }
      cx(x + 86, y + h - 34, 30, 24, "#8d8f9c", "#b9bcc9", 2);
      r(x + 95, y + h - 24, 12, 14, "#33333f");
    },
    [AQUARIO[0], 148, AQUARIO[2], 30],
  );
  movel(
    1376,
    452,
    190,
    116,
    560,
    () => {
      sombra(1386, 562, 170, 12);
      r(1464, 520, 14, 40, T);
      c.fillStyle = T;
      c.beginPath();
      c.ellipse(1471, 506, 92, 38, 0, 0, 7);
      c.fill();
      c.fillStyle = "#b27d50";
      c.beginPath();
      c.ellipse(1471, 502, 89, 35, 0, 0, 7);
      c.fill();
      c.fillStyle = "#c98f55";
      c.beginPath();
      c.ellipse(1471, 499, 80, 28, 0, 0, 7);
      c.fill();
      papel(1422, 490);
      papel(1500, 486);
      cx(1452, 484, 34, 20, "#2b2f3d", "#4a5068", 2);
      r(1456, 488, 26, 12, "#7fe0d0");
      item(c, "croissant", 1444, 516, 22);
      item(c, "cafe", 1498, 514, 22);
    },
    [1384, 494, 174, 60],
  );
  movel(
    1308,
    664,
    100,
    110,
    768,
    () => {
      sombra(1314, 768, 86);
      r(1324, 736, 5, 32, T);
      r(1384, 736, 5, 32, T);
      cx(1312, 668, 88, 72, "#fff6e8", "#fff");
      r(1322, 728, 68, 2, T);
      [14, 22, 18, 34, 46].forEach((h, i) => r(1326 + i * 13, 728 - h, 9, h, i === 4 ? COR : "#8fa56c"));
    },
    [1312, 746, 88, 22],
  );
  movel(
    1450,
    760,
    150,
    72,
    830,
    () => {
      sombra(1454, 830, 142);
      cx(1454, 792, 142, 38, "#a56c3a", "#d9a46c");
      r(1460, 806, 130, 2, "#8a5a37");
      r(1460, 818, 130, 2, "#8a5a37");
      r(1460, 790, 130, 6, "#5b3a22");
    },
    [1454, 804, 142, 28],
  );
  for (let i = 0; i < 2; i++)
    for (const lado of [-1, 1]) {
      const x = lado < 0 ? -640 - i * 120 : 1780 + i * 150;
      movel(
        x,
        440,
        130,
        90,
        520,
        () => {
          sombra(x + 4, 520, 116);
          mesa(x + 62, 450, 116, "#f3ead8", "#cbb898");
          item(c, i ? "livro_a" : "bau", x + 62, 462, 30);
        },
        [x + 4, 478, 116, 40],
      );
    }
}

// ---------- por onde dá para andar
const Q = 20,
  GX = ((L + 2 * ALA) / Q) | 0,
  GY = A / Q;
let livre;
function grade() {
  livre = new Uint8Array(GX * GY).fill(1);
  for (let j = 0; j < GY; j++)
    for (let i = 0; i < GX; i++) {
      const x = i * Q + Q / 2 - ALA,
        y = j * Q + Q / 2;
      if (
        y < 124 ||
        y > 944 ||
        x < -ALA + 24 ||
        x > L + ALA - 24 ||
        bloqueios.some(([a, b, w, h]) => x > a - 8 && x < a + w + 8 && y > b - 4 && y < b + h + 6)
      )
        livre[j * GX + i] = 0;
    }
}
export function rota(x0, y0, x1, y1) {
  if (!livre) grade();
  const cel = (x, y) => {
    let i = Math.max(0, Math.min(GX - 1, ((x + ALA) / Q) | 0)),
      j = Math.max(0, Math.min(GY - 1, (y / Q) | 0));
    if (livre[j * GX + i]) return j * GX + i;
    for (let q = 1; q < 8; q++)
      for (let b = q; b >= -q; b--)
        for (let a = -q; a <= q; a++) {
          const n = (j + b) * GX + i + a;
          if (i + a >= 0 && i + a < GX && j + b >= 0 && j + b < GY && livre[n]) return n;
        }
    return -1;
  };
  const de = cel(x0, y0),
    para = cel(x1, y1);
  if (de < 0 || para < 0) return [[x1, y1]];
  const veio = new Int32Array(GX * GY).fill(-1),
    custo = new Float32Array(GX * GY).fill(1e9),
    abertos = [de];
  custo[de] = 0;
  veio[de] = de;
  const h = (n) => Math.hypot((n % GX) - (para % GX), ((n / GX) | 0) - ((para / GX) | 0));
  while (abertos.length) {
    let m = 0;
    for (let k = 1; k < abertos.length; k++)
      if (custo[abertos[k]] + h(abertos[k]) < custo[abertos[m]] + h(abertos[m])) m = k;
    const n = abertos.splice(m, 1)[0];
    if (n === para) break;
    const i = n % GX,
      j = (n / GX) | 0;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const p = i + a,
        q = j + b,
        v = q * GX + p;
      if (p < 0 || q < 0 || p >= GX || q >= GY || !livre[v]) continue;
      if (a && b && (!livre[j * GX + p] || !livre[q * GX + i])) continue;
      const g = custo[n] + (a && b ? 1.42 : 1);
      if (g < custo[v]) {
        if (custo[v] === 1e9) abertos.push(v);
        custo[v] = g;
        veio[v] = n;
      }
    }
  }
  if (veio[para] < 0) return null;
  const p = [[x1, y1]];
  for (let n = para; n !== de; n = veio[n]) p.push([(n % GX) * Q + Q / 2 - ALA, ((n / GX) | 0) * Q + Q / 2]);
  p.reverse();
  const s = [];
  p.forEach((e, k) => {
    const a = s.at(-1),
      d = p[k + 1];
    if (
      !a ||
      !d ||
      Math.sign(e[0] - a[0]) !== Math.sign(d[0] - e[0]) ||
      Math.sign(e[1] - a[1]) !== Math.sign(d[1] - e[1])
    )
      s.push(e);
  });
  return s;
}

// ---------- desenho de cada quadro
const vai = (n) => Array.from({ length: n }, (_, i) => i),
  JEITOS = {
    parado: [0, [0, 0, 0, 0, 0, 0, 1, 1, 1, 1]],
    andando: [1, vai(8)],
    lado: [1, [0]],
    gingando: [1, [1, 1, 0, 7, 7, 0]],
    agindo: [2, [2]],
    subindo: [3, vai(8)],
    descendo: [4, vai(8)],
    acenando: [5, [0, 1, 2, 2, 2, 1, 2, 2, 2]],
    pulando: [6, [0, 1, 2, 3, 4, 3, 2, 1]],
    correndo: [7, vai(8)],
    sentado: [8, [2]],
    costas: [9, [0, 0, 0, 0, 1, 1, 1, 1]],
  },
  TAM = 1.5;
export function boneco(ctx, id, jeito, quadro, x, pe, vira) {
  const i = img[id],
    m = medidas[id];
  if (!i || !m) return;
  const [l, qs] = JEITOS[jeito] || JEITOS.parado;
  ctx.save();
  ctx.translate(x, pe);
  ctx.scale(vira ? -TAM : TAM, TAM);
  ctx.drawImage(i, qs[quadro % qs.length] * m.w, l * m.h, m.w, m.h, -m.cx, -m.pe, m.w, m.h);
  ctx.restore();
}
export function rosto(ctx, id, q) {
  const i = img[id],
    m = medidas[id];
  if (!i || !m) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(i, 14, m.topo - 2, 36, 36, 0, 0, q, q);
}
export const alturaDo = (id) => {
  const m = medidas[id];
  return (m.pe - m.topo) * TAM;
};
const NA_MAO = {
  // o que ele segura; o resto vem dos ícones
  pasta: (x, y) => {
    cx(x - 13, y - 12, 26, 20, "#ffc936", "#ffe9a0", 2);
    r(x - 11, y - 15, 11, 4, "#ffc936");
    r(x - 7, y - 5, 14, 2, "#a3200c");
    r(x - 7, y, 9, 2, "#a3200c");
  },
  papel: (x, y) => papel(x - 12, y - 12),
  regador: (x, y) => {
    cx(x - 9, y - 8, 18, 15, "#5a9bd0", "#a9d0f0", 2);
    r(x + 9, y - 6, 9, 3, T);
    r(x + 16, y - 9, 3, 6, T);
  },
  boneco: (x, y) => {
    item(c, "fantoche", x, y - 8, 30);
  },
  pincel: (x, y) => {
    r(x - 2, y - 18, 4, 22, "#a56c3a");
    r(x - 3, y - 25, 6, 8, COR);
  },
};

const QUENTE = new Set(["cafe", "cha", "lamen"]),
  COME = new Set([
    ...QUENTE,
    "maca",
    "rosquinha",
    "biscoito",
    "sanduiche",
    "bolo",
    "pizza",
    "croissant",
    "lanche",
  ]);
const subida = (s) => (s > 0.9 ? 0 : Math.min(1, Math.sin((s / 0.9) * Math.PI) * 1.5));

// tela de quem não está trabalhando: apagada quando a cadeira está vazia, paciência quando ele finge
function descanso([x, y, w, h], t, sentado, id) {
  r(x, y, w, h, "#10131f");
  if (!sentado) {
    r(x + w - 8, y + h - 6, 3, 3, COR);
    return;
  }
  r(x, y, w, h, "#1b2436");
  const n = ((t / 14 + id.length) | 0) % 4;
  for (let i = 0; i < 3; i++) r(x + 9, y + 10 + i * 9, (w - 18) * [0.7, 0.5, 0.62][i], 3, "#3a4762");
  if (n < 2) r(x + 9, y + 37, 6, 3, "#5b6b8e"); // na tela, só o descanso: quem trabalha brilha
}
// o sinal da mesa: luminária, letreiro em cima da tela, faixa colorida e papelada. Mesa apagada = ninguém trabalhando.
const SINAL = {
  trabalhando: ["TRABALHANDO", "#5fd47f", "#0d2b17"],
  chama: ["PRECISA DE VOCÊ", "#ffc936", "#2b1f00"],
  pronto: ["TERMINOU", "#6db6ff", "#06223d"],
  erro: ["DEU PROBLEMA", "#ff6a50", "#320a02"],
  fila: ["É O PRÓXIMO", "#cfd6e6", "#1a2030"],
};
function sinal(id, est, t, pronta) {
  const [mx, my] = MONITORES[id],
    [px, pe] = POSTOS[id],
    y = pe - 122,
    ld = px - (id === "depois" ? 58 : id === "encaixe" ? 80 : 74),
    s = SINAL[est],
    x = id === "encaixe" ? px : mx,
    vivo = est === "trabalhando";
  // luminária de mesa
  r(ld, y - 4, 16, 5, T);
  r(ld + 6, y - 32, 4, 30, T);
  r(ld + 6, y - 34, 18, 4, T);
  c.fillStyle = T;
  c.beginPath();
  c.moveTo(ld + 15, y - 38);
  c.lineTo(ld + 27, y - 38);
  c.lineTo(ld + 34, y - 22);
  c.lineTo(ld + 9, y - 22);
  c.fill();
  c.fillStyle = s ? s[1] : "#5b6072";
  c.beginPath();
  c.moveTo(ld + 17, y - 36);
  c.lineTo(ld + 25, y - 36);
  c.lineTo(ld + 31, y - 24);
  c.lineTo(ld + 12, y - 24);
  c.fill();
  if (pronta && est !== "trabalhando" && est !== "pronto") {
    const a = px + (id === "depois" ? 24 : 30);
    for (let i = 0; i < 3; i++) cx(a - i, y + 5 - i * 4, 26, 18, i < 2 ? "#e6d9bd" : "#fff6e8", null, 2);
    r(a + 5, y + 4, 4, 4, "#2f8f4e");
    r(a + 8, y + 7, 4, 4, "#2f8f4e");
    r(a + 11, y + 3, 4, 4, "#2f8f4e");
    r(a + 14, y, 4, 4, "#2f8f4e");
  } // entregue neste vídeo
  if (!s) return;
  const pulso =
    est === "chama" || est === "erro" ? 0.55 + 0.45 * Math.sin(t * 0.7) : 0.8 + 0.2 * Math.sin(t * 0.3);
  c.save();
  c.globalAlpha = 0.34 * pulso;
  c.fillStyle = s[1];
  c.beginPath();
  c.moveTo(ld + 11, y - 22);
  c.lineTo(ld + 32, y - 22);
  c.lineTo(ld + 52, y + 14);
  c.lineTo(ld - 6, y + 14);
  c.fill();
  c.restore();
  // faixa acesa na frente da mesa
  c.save();
  c.globalAlpha = pulso;
  r(px - (id === "depois" ? 62 : 74), y + 62, id === "depois" ? 124 : 148, 4, s[1]);
  c.restore();
  // letreiro
  c.font = "700 17px Bahnschrift, 'Segoe UI', sans-serif";
  const w = c.measureText(s[0]).width + (vivo ? 38 : 22),
    ly = my - 32,
    quica = est === "chama" ? -Math.abs(Math.sin(t * 0.35)) * 4 : 0;
  r(x - 22, ly + 22, 3, 12, T);
  r(x + 19, ly + 22, 3, 12, T);
  c.save();
  c.shadowColor = s[1];
  c.shadowBlur = 16 * pulso;
  cx(x - w / 2, ly + quica, w, 25, s[1], "#ffffff80", 5);
  c.restore();
  c.fillStyle = s[2];
  c.textAlign = "center";
  c.fillText(s[0], x + (vivo ? 10 : 0), ly + 19 + quica);
  c.textAlign = "left";
  if (vivo) {
    for (let i = 0; i < 3; i++)
      r(
        x - w / 2 + 7 + i * 5,
        ly + 17 - Math.abs(Math.sin(t * 0.5 + i)) * 8,
        3,
        3 + Math.abs(Math.sin(t * 0.5 + i)) * 8,
        s[2],
      );
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.05 + i / 3) % 1,
        a = Math.sin(q * Math.PI);
      c.save();
      c.globalAlpha = a;
      c.translate(px + 44 + Math.sin(q * 7 + i) * 12, y + 4 - q * 46);
      c.rotate(Math.sin(q * 9 + i) * 0.5);
      r(-6, -7, 12, 14, T);
      r(-5, -6, 10, 12, "#fff6e8");
      r(-3, -3, 6, 1, "#887");
      r(-3, 0, 5, 1, "#887");
      c.restore();
    }
  }
  if (est === "pronto") {
    cx(px + 40, y - 8, 28, 20, "#fff6e8", "#fff", 2);
    r(px + 46, y + 1, 5, 5, "#2f8f4e");
    r(px + 50, y - 3, 5, 5, "#2f8f4e");
    r(px + 54, y - 7, 5, 5, "#2f8f4e");
  }
}
function letreiro(m) {
  // o nome do canal na parede, em uma ou duas linhas que sempre cabem
  const n = (m || "Seu canal").toUpperCase().slice(0, 40),
    ps = n.split(/\s+/);
  let l = [n];
  if (ps.length > 1 && n.length > 9) {
    let k = 1;
    for (let i = 1; i < ps.length; i++)
      if (
        Math.abs(ps.slice(0, i).join(" ").length - ps.slice(i).join(" ").length) <
        Math.abs(ps.slice(0, k).join(" ").length - ps.slice(k).join(" ").length)
      )
        k = i;
    l = [ps.slice(0, k).join(" "), ps.slice(k).join(" ")];
  }
  c.textAlign = "center";
  l.forEach((x, i) => {
    let q = l.length > 1 ? 22 : 30;
    c.font = `700 ${q}px Bahnschrift, 'Segoe UI', sans-serif`;
    const w = c.measureText(x).width;
    if (w > 122) {
      q = Math.max(9, (q * 122) / w);
      c.font = `700 ${q}px Bahnschrift, 'Segoe UI', sans-serif`;
    }
    c.fillStyle = m ? (i ? "#14110f" : COR) : "#b59f78";
    c.fillText(x, 806, l.length > 1 ? 36 + i * 24 : 52);
  });
  c.textAlign = "left";
}
// cena: { agindo:Set, gente:[{id,x,y,jeito,vira,mao,quadro}], fitas, chamada, fagulhas, parado }
// v: a parte do mundo que cabe na tela { x, y, w, h }
export function desenhar(ctx, escala, t, cena, v) {
  c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.fillStyle = "#e6c394";
  c.fillRect(0, 0, 1e5, 1e5);
  c.drawImage(
    fundo,
    (-ALA - v.x) * escala,
    (-ALTO - v.y) * escala,
    (L + 2 * ALA) * escala,
    (ALTO + A + BAIXO) * escala,
  );
  c.setTransform(escala, 0, 0, escala, -v.x * escala, -v.y * escala);
  c.imageSmoothingEnabled = escala < 1.9;
  {
    // quadro de verdade na parede
    const [x, y, w] = QUADRO,
      cor = { feito: "#8fc48a", atual: COR, aguardando: "#ffc936", pendente: "#e3d5b9" };
    cena.fitas
      .slice(0, 6)
      .forEach((f, l) =>
        f.forEach((e, i) =>
          r(x + 5 + i * ((w - 10) / f.length), y + 6 + l * 9, (w - 10) / f.length - 1.5, 6, cor[e]),
        ),
      );
    const d = new Date(),
      h = (((d.getHours() % 12) + d.getMinutes() / 60) * Math.PI) / 6,
      m = (d.getMinutes() * Math.PI) / 30; // relógio certo
    for (const [q, k] of [
      [19, T],
      [16, "#fff6e8"],
    ]) {
      c.fillStyle = k;
      c.beginPath();
      c.arc(560, 40, q, 0, 7);
      c.fill();
    }
    c.strokeStyle = T;
    for (const [a, s, g] of [
      [h, 8, 3],
      [m, 12, 2],
    ]) {
      c.lineWidth = g;
      c.beginPath();
      c.moveTo(560, 40);
      c.lineTo(560 + Math.sin(a) * s, 40 - Math.cos(a) * s);
      c.stroke();
    }
  }
  letreiro(cena.marca);
  const g = Math.floor(t),
    fila = moveis
      .filter((m) => m.x < v.x + v.w && m.x + m.w > v.x)
      .map((m) => ({ base: m.base, f: () => c.drawImage(m.k, m.x, m.y, m.w, m.h) }));
  for (const [n, [x, y, w, h]] of Object.entries(MONITORES)) {
    const id = n.replace("2", ""),
      vivo = cena.agindo.has(id),
      a = [x - w / 2 + 5, y + 5, w - 10, h - 10];
    const pe = id === "publicacao" ? 782 : id === "narracao" ? 188 : POSTOS[id][1] - 56;
    fila.push({
      base: pe + 0.1,
      f: () => {
        c.save();
        c.beginPath();
        c.rect(...a);
        c.clip();
        vivo ? TELAS[n](...a, t) : descanso(a, t, POSTOS[id] && cena.sentados?.has(id), id);
        c.restore();
      },
    });
    if (PLACA[id] && !n.endsWith("2") && (!cena.equipe || cena.equipe.has(id))) {
      const est = cena.mesas?.[id] || "livre";
      fila.push({ base: pe + 0.2, f: () => sinal(id, est, t, cena.prontas?.has(id)) });
    }
  }
  fila.push({
    base: 802.1,
    f: () => {
      c.save();
      c.translate(0, 60);
      r(771, 655, 40, 32, "#0d1b3a");
      for (let i = 0; i < 4; i++)
        r(774 + ((i * 11 + (g >> 2)) % 34), 659 + i * 7, 4, 3, ["#5fd47f", "#ffc936", COR, "#6db6ff"][i]);
      r(774 + ((g >> 1) % 30), 682, 7, 3, "#fff");
      c.restore();
    },
  });
  // coisas vivas: fogo, aquário, plantas, pião do Animador, teatrinho, bolinha e Natal
  fila.push({
    base: 150.1,
    f: () => {
      for (const [x, q] of [
        [-184, 1],
        [-172, 1.5],
        [-158, 1.1],
        [-146, 0.8],
      ])
        for (const [cor, k] of [
          ["#f0602a", 1],
          ["#ffb02e", 0.62],
          ["#fff0a8", 0.3],
        ]) {
          const h = (30 + 9 * Math.sin(t * 1.9 + x) + 6 * Math.sin(t * 3.1 + x * 2)) * q * k,
            w = 15 * q * k;
          for (let i = 0; i < h; i += 4) {
            const f = 1 - i / h,
              z = Math.round((w * f) / 3) * 3 + 3;
            r(x - z / 2 + Math.round(Math.sin(t * 1.4 + i * 0.2) * 1.5), 134 - i, z, 4, cor);
          }
        }
    },
  });
  fila.push({
    base: 176.1,
    f: () => {
      const [x, y, w, h] = AQUARIO;
      ["peixe1", "peixe2", "peixe3", "peixe4", "peixe1"].forEach((n, i) => {
        const f = t * (0.045 + i * 0.012) + i * 2.1,
          px = x + w / 2 + Math.sin(f) * (w / 2 - 22),
          py = y + 20 + ((i * 23) % (h - 44)) + Math.sin(t * 0.11 + i) * 4;
        c.save();
        c.translate(px, py);
        if (Math.cos(f) < 0) c.scale(-1, 1);
        item(c, n, 0, 0, 20 + (i % 3) * 4);
        c.restore();
      });
      for (let i = 0; i < 5; i++) {
        const q = (t * 0.7 + i * 17) % 80;
        r(x + 100 + Math.sin(q * 0.3 + i) * 3, y + h - 34 - (q * (h - 40)) / 80, 3, 3, "#ffffffb0");
      }
      item(c, "pato", x + 54 + Math.sin(t * 0.02) * 26, y - 6, 26);
      r(x + 8, y + 6, 5, h - 24, "#ffffff38");
      r(x + 18, y + 6, 2, h - 24, "#ffffff28");
    },
  });
  fila.push({
    base: 830.1,
    f: () => {
      for (const [x, k] of [
        [1480, 1],
        [1524, 0],
        [1566, 1],
      ])
        c.drawImage(vaso(k), x - 34, 734, 68, 82);
    },
  });
  if (cena.pausas) fila.push(...cena.pausas.desenhos({ c, r, t, cor: COR }));
  for (const p of cena.gente) {
    const jeito = p.mostra || p.jeito,
      senta = p.lugar?.mesa || p.posto,
      sobe = senta && jeito === "agindo" ? 13 : senta && jeito === "sentado" ? 9 : 0,
      bate =
        jeito === "agindo" && !cena.parado
          ? Math.floor(t * 0.55 + p.x) % 7 < 4
            ? Math.floor(t * 1.1) % 2
            : 0
          : 0;
    fila.push({
      base: jeito === "agindo" && senta ? p.y - 8 : p.y,
      f: () => {
        if (p.x < v.x - 60 || p.x > v.x + v.w + 60) return;
        if (p.jeito === "agindo" && p.posto && p.id !== "dono") {
          const q = 0.5 + 0.5 * Math.sin(t * 0.35);
          c.strokeStyle = `rgba(95,212,127,${0.45 + q * 0.4})`;
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(p.x, p.y, 34 + q * 4, 10 + q * 1.5, 0, 0, 7);
          c.stroke();
        }
        if (p.marcado) {
          c.strokeStyle = COR;
          c.lineWidth = 4;
          c.beginPath();
          c.ellipse(p.x, p.y, 36, 11, 0, 0, 7);
          c.stroke();
        }
        if (!sobe) sombra(p.x - 17, p.y, 34, 5);
        boneco(c, p.id, jeito, p.quadro, p.x + (p.mexe || 0), p.y - (p.salto || 0) - sobe + bate, p.vira);
        if (p.mao) {
          // de tempos em tempos a mão vai até a boca
          const gole = COME.has(p.mao) && !p.rota && !cena.parado ? subida((t / 8 + p.x * 0.37) % 4.2) : 0,
            lado = p.vira ? -1 : 1,
            mx = p.x + lado * (24 - gole * 14),
            my = p.y - 24 - gole * 22 - (p.jeito === "andando" ? Math.abs(Math.sin(t * 0.7)) * 2 : 0);
          if (QUENTE.has(p.mao) && gole < 0.2 && !cena.parado)
            for (let i = 0; i < 2; i++) {
              const q = (t * 0.5 + i * 7) % 14;
              c.fillStyle = `rgba(255,255,255,${0.5 - q / 30})`;
              c.fillRect(mx - 3 + i * 5 + Math.sin(q * 0.6 + i) * 2, my - 13 - q, 3, 3);
            }
          NA_MAO[p.mao] ? NA_MAO[p.mao](mx, my) : item(c, p.mao, mx, my, 24);
        }
        if (p.icone) {
          const q = Math.sin(t * 0.25 + p.x) * 3;
          item(c, p.icone, p.x + (p.vira ? -22 : 22), p.y - alturaDo(p.id) - 10 + q, 28);
        }
      },
    });
  }
  {
    const q = cena.noAr;
    fila.push({
      base: 308.5,
      f: () => {
        cx(1168, 30, 76, 26, q ? COR : "#3a2226", q ? "#ff9a80" : "#5b3a3c");
        c.font = "700 15px Bahnschrift, 'Segoe UI', sans-serif";
        c.fillStyle = q ? "#fff6e8" : "#8a6a6a";
        c.fillText("GRAVANDO", 1171, 49, 70);
      },
    });
  }
  fila.push({
    base: 262,
    f: () => {
      r(1186, 186, 4, 72, T);
      cx(1172, 252, 32, 8, "#55556a", null, 2);
      r(1164, 184, 26, 4, T);
      cx(1154, 170, 17, 28, "#c9ccd8", "#fff");
      r(1158, 179, 9, 2, "#77798a");
      r(1158, 185, 9, 2, "#77798a");
    },
  });
  fila.sort((a, b) => a.base - b.base).forEach((o) => o.f());
  if (!cena.parado)
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.6 + i * 9) % 27;
      c.fillStyle = `rgba(255,255,255,${0.55 - q / 55})`;
      c.fillRect(136 + Math.sin((q + i) * 0.5) * 3, 650 - q, 5, 5);
    }
  // varal de luzinhas na viga
  for (let i = Math.floor((v.x + 800) / 34); i < (v.x + v.w + 800) / 34; i++) {
    const x = i * 34 - 800,
      y = 2 + Math.sin(((i % 6) / 6) * Math.PI) * 9;
    r(x, y - 3, 2, 3, "#4a3222");
    r(x + 6, y - 2, 28, 1, "#4a322290");
    r(x - 2, y, 6, 7, ((g >> 4) + i) % 9 ? "#ffe2a0" : "#fff6d8");
  }
  if (cena.breu > 0) {
    const f = cena.facho || { x: 640, y: 330 };
    for (const [forca, raio] of [[cena.breu, 260]]) {
      const q = c.createRadialGradient(f.x, f.y - 30, 40, f.x, f.y - 30, raio * 2.2);
      q.addColorStop(0, "rgba(16,13,34,0)");
      q.addColorStop(0.42, `rgba(16,13,34,${0.35 * forca})`);
      q.addColorStop(1, `rgba(16,13,34,${forca})`);
      c.fillStyle = q;
      c.fillRect(v.x, v.y, v.w, v.h);
    }
  }
  if (cena.foco) {
    const p = cena.foco,
      y = p.y - alturaDo(p.id) - 46 - Math.abs(Math.sin(t * 0.35)) * 9;
    for (const [q, k] of [
      [4, T],
      [0, COR],
    ]) {
      c.fillStyle = k;
      c.beginPath();
      c.moveTo(p.x - 15 - q, y - q);
      c.lineTo(p.x + 15 + q, y - q);
      c.lineTo(p.x, y + 19 + q * 1.4);
      c.fill();
    }
  }
  for (const f of cena.fagulhas) {
    c.globalAlpha = Math.max(0, f.vida);
    r(f.x, f.y, f.t, f.t, f.cor);
  }
  c.globalAlpha = 1;
}
