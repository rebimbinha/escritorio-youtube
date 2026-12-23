// O filminho da aula, as cartelas e as capas de exemplo. Tudo desenhado aqui, sem usar imagem de ninguém.
import { boneco } from "../mapa/desenho.js";

export const W = 640,
  H = 360;
export const tintaSobre = (cor) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(cor.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? "#14110f" : "#ffffff";
};
const FONTE = "Bahnschrift, 'Segoe UI Black', 'Segoe UI', sans-serif",
  lim = (v) => Math.max(0, Math.min(1, v)),
  mola = (v) => {
    v = lim(v);
    return 1 + 2.3 * (v - 1) ** 3 + 1.3 * (v - 1) ** 2;
  },
  suave = (v) => 1 - (1 - lim(v)) ** 3;
function linhas(c, txt, larg, max = 3) {
  const l = [""];
  for (const p of String(txt).split(/\s+/)) {
    const t = (l.at(-1) + " " + p).trim();
    if (c.measureText(t).width > larg && l.at(-1)) l.push(p);
    else l[l.length - 1] = t;
  }
  if (l.length > max) {
    l.length = max;
    l[max - 1] = l[max - 1].replace(/\s*\S*$/, "…");
  }
  return l;
}
function cabe(c, txt, larg, alt, maior, peso = 800, max = 3) {
  for (let q = maior; q > 12; q -= 2) {
    c.font = `${peso} ${q}px ${FONTE}`;
    const l = linhas(c, txt, larg, 9);
    if (l.length <= max && l.length * q * 1.06 <= alt && l.every((x) => c.measureText(x).width <= larg))
      return [q, l];
  }
  c.font = `${peso} 14px ${FONTE}`;
  return [14, linhas(c, txt, larg, max)];
}

// ---------- os quatro cenários da história
function mar(c, y, t, cor = "#1f4f70", cor2 = "#2c6a8f") {
  c.fillStyle = cor;
  c.fillRect(-40, y, W + 80, H);
  c.fillStyle = cor2;
  for (let l = 0; l < 6; l++)
    for (let x = -60 + ((l * 53 + t * (8 + l * 5)) % 90); x < W + 60; x += 90)
      c.fillRect(x, y + 14 + l * 22 + Math.sin(t * 1.6 + l + x) * 2, 34 + l * 6, 4);
}
function ceu(c, a, b) {
  const g = c.createLinearGradient(0, 0, 0, H * 0.7);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(-40, -40, W + 80, H + 80);
}
function barco(c, x, y, q, t) {
  c.save();
  c.translate(x, y + Math.sin(t * 1.7) * 4 * q);
  c.rotate(Math.sin(t * 1.3) * 0.04);
  c.scale(q, q);
  c.fillStyle = "#f3e9d6";
  c.fillRect(-18, -42, 34, 24);
  c.fillStyle = "#27394a";
  c.fillRect(-12, -36, 9, 8);
  c.fillRect(1, -36, 9, 8);
  c.fillStyle = "#3a2b22";
  c.fillRect(24, -78, 4, 62);
  c.fillStyle = "#c2452f";
  c.beginPath();
  c.moveTo(-62, -18);
  c.lineTo(66, -18);
  c.lineTo(46, 14);
  c.lineTo(-46, 14);
  c.fill();
  c.fillStyle = "#8f2f20";
  c.fillRect(-52, 2, 106, 5);
  c.restore();
}
function fumaca(c, x, y, t, f, cor = "#d9dde2") {
  for (let i = 0; i < 26; i++) {
    const v = (i / 26 + t * 0.09) % 1,
      r = (12 + v * 58) * f;
    c.globalAlpha = 0.85 * (1 - v * 0.75);
    c.fillStyle = i % 3 ? cor : "#aab0b8";
    c.beginPath();
    c.arc(x + Math.sin(i * 2.4 + t * 0.4) * 34 * v * f + v * 46, y - v * 220 * f, r, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}
const CENAS = [
  (c, t) => {
    ceu(c, "#5d87a5", "#e8c9a0");
    c.fillStyle = "#fff1c9";
    c.beginPath();
    c.arc(500, 150, 34, 0, 7);
    c.fill();
    mar(c, 205, t);
    barco(c, 285, 240, 1.25, t);
  },
  (c, t) => {
    ceu(c, "#6f7f8d", "#c7c2b4");
    mar(c, 215, t, "#26485e", "#386079");
    fumaca(c, 400, 226, t + 8, 1);
    barco(c, 145, 262, 0.75, t);
  },
  (c, t) => {
    ceu(c, "#2b1733", "#c94f2e");
    fumaca(c, 325, 150, t * 2 + 4, 1.05, "#5b4954");
    mar(c, 262, t, "#3a1f35", "#7a3336");
    c.fillStyle = "#241722";
    c.beginPath();
    c.moveTo(165, 275);
    c.lineTo(292, 138);
    c.lineTo(358, 138);
    c.lineTo(490, 275);
    c.fill();
    c.fillStyle = "#ff7a2f";
    c.beginPath();
    c.moveTo(297, 138);
    c.lineTo(353, 138);
    c.lineTo(338, 190);
    c.lineTo(346, 270);
    c.lineTo(322, 270);
    c.lineTo(316, 190);
    c.fill();
    for (let i = 0; i < 22; i++) {
      const v = (i * 0.137 + t * 0.7) % 1,
        a = -1.57 + Math.sin(i * 7) * 0.7;
      c.fillStyle = i % 2 ? "#ffd06a" : "#ff8a3c";
      const q = 7 * (1 - v) + 2;
      c.fillRect(325 + Math.cos(a) * v * 210, 138 + Math.sin(a) * v * 190 + v * v * 170, q, q);
    }
  },
  (c, t) => {
    ceu(c, "#4aa3cf", "#ffe3ad");
    c.fillStyle = "#fff8dc";
    c.beginPath();
    c.arc(130, 95, 28, 0, 7);
    c.fill();
    mar(c, 235, t, "#1e6f8c", "#3591ad");
    c.fillStyle = "#4b4038";
    c.beginPath();
    c.moveTo(180, 250);
    c.quadraticCurveTo(250, 172, 318, 166);
    c.lineTo(352, 178);
    c.quadraticCurveTo(440, 190, 505, 250);
    c.fill();
    c.fillStyle = "#6f8a4b";
    c.beginPath();
    c.moveTo(232, 214);
    c.quadraticCurveTo(300, 170, 352, 178);
    c.quadraticCurveTo(400, 190, 436, 212);
    c.fill();
    fumaca(c, 330, 172, t, 0.32, "#eef2f4");
  },
];
export const cenaIlha = (c, t = 1) => CENAS[3](c, t);
export const FALAS = [
  ["Novembro de 1963. Um barco de pesca, no mar da Islândia.", 3.4, 1.3],
  ["Do nada, começa a sair fumaça da água.", 2.7, 1.2],
  ["Era um vulcão nascendo no fundo do mar.", 2.8, 1.4],
  ["Pouco depois, tinha uma ilha ali.", 2.6, 1],
]; // texto, quanto dura a fala, silêncio que sobra

export const CHAVES = [
  {
    id: "apoio",
    nome: "Imagens de apoio",
    apelido: "também chamadas de inserts ou b-roll",
    diz: "Mostram aquilo que a voz está contando. A pessoa deixa de imaginar e passa a ver.",
    quem: "inserts",
  },
  {
    id: "cortes",
    nome: "Cortes",
    apelido: "tirar o que sobra",
    diz: "Somem os silêncios e as repetições. Repare que o filme ficou mais curto e nada fez falta.",
    quem: "montagem",
  },
  {
    id: "camera",
    nome: "Movimento de câmera",
    apelido: "zoom",
    diz: "A imagem se aproxima devagar. Até uma foto parada ganha vida.",
    quem: "som",
  },
  {
    id: "motion",
    nome: "Letras animadas",
    apelido: "o famoso motion",
    diz: "Textos e desenhos que se mexem. Servem para marcar uma data, um nome, um número.",
    quem: "motion",
  },
  {
    id: "vfx",
    nome: "Efeitos visuais",
    apelido: "ou VFX",
    diz: "Tremor, clarão, faísca. Dão força a um momento. Em todo momento, cansam.",
    quem: "motion",
  },
  {
    id: "som",
    nome: "Efeitos de som",
    apelido: "ou SFX",
    diz: "O mar, a batida, o suspense. Metade do que a gente sente vem do ouvido.",
    quem: "som",
  },
  {
    id: "legenda",
    nome: "Legenda",
    apelido: "o texto da fala",
    diz: "Muita gente assiste sem som. A legenda segura essas pessoas.",
    quem: "montagem",
  },
];

// ---------- cartelas: três jeitos de escrever na tela
export function cartela(c, estilo, t, txt, cor, y = 60, larg = 430) {
  const tinta = tintaSobre(cor);
  c.save();
  c.textBaseline = "middle";
  c.textAlign = "left";
  if (estilo === "papel") {
    const [q, l] = cabe(c, txt.toUpperCase(), larg, 170, 58, 800, 2);
    let ty = y;
    const dito = [-0.035, 0.025];
    l.forEach((x, i) => {
      const v = mola((t - i * 0.16) / 0.38);
      if (v <= 0) return;
      const w = c.measureText(x).width + 40,
        h = q * 1.28;
      c.save();
      c.translate(44 + w / 2 + i * 22, ty + h / 2);
      c.rotate(dito[i % 2]);
      c.scale(v, v);
      c.fillStyle = "#0004";
      c.fillRect(-w / 2 + 6, -h / 2 + 8, w, h);
      c.fillStyle = i % 2 ? "#fff6e8" : cor;
      c.beginPath();
      c.moveTo(-w / 2, -h / 2 + 4);
      for (let k = 0; k <= 10; k++) c.lineTo(-w / 2 + (w * k) / 10, -h / 2 + (k % 2 ? 0 : 5));
      for (let k = 10; k >= 0; k--) c.lineTo(-w / 2 + (w * k) / 10, h / 2 - (k % 3 ? 0 : 5));
      c.fill();
      c.fillStyle = i % 2 ? "#14110f" : tinta;
      c.fillText(x, -w / 2 + 20, 2);
      c.restore();
      ty += h + 4;
    });
  } else if (estilo === "impacto") {
    const [q, l] = cabe(c, txt.toUpperCase(), W - 70, 230, 104, 900, 2),
      v = suave(t / 0.16),
      z = 2.4 - 1.4 * v,
      treme = t > 0.16 && t < 0.42 ? Math.sin(t * 90) * 7 * (1 - (t - 0.16) / 0.26) : 0;
    if (t > 0) {
      c.translate(W / 2 + treme, H / 2 + treme / 2);
      c.scale(z, z);
      c.globalAlpha = v;
      c.textAlign = "center";
      c.lineJoin = "round";
      l.forEach((x, i) => {
        const yy = (i - (l.length - 1) / 2) * q * 1.02;
        c.lineWidth = q * 0.2;
        c.strokeStyle = "#14110f";
        c.strokeText(x, 0, yy);
        c.fillStyle = i === l.length - 1 ? cor : "#ffffff";
        if (l.length === 1) c.fillStyle = "#ffffff";
        c.fillText(x, 0, yy);
      });
    }
  } else {
    const [q, l] = cabe(c, txt, larg, 120, 42, 600, 2),
      v = suave(t / 0.55),
      h = l.length * q * 1.18;
    if (t > 0) {
      c.fillStyle = cor;
      c.fillRect(40, y, 6, h * v);
      c.beginPath();
      c.rect(56, y - 8, W, h + 16);
      c.clip();
      c.shadowColor = "#000a";
      c.shadowBlur = 12;
      c.fillStyle = "#ffffff";
      l.forEach((x, i) =>
        c.fillText(x, 58 - (1 - suave((t - 0.15 - i * 0.1) / 0.5)) * 440, y + q * 0.62 + i * q * 1.18),
      );
    }
  }
  c.restore();
}

// ---------- um toque de cada tipo de som, feito na hora
let ac = null,
  mestre = null;
const ruido = () => {
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource();
  s.buffer = b;
  s.loop = true;
  return s;
};
export function efeito(tipo, vol = 1) {
  ac ??= new AudioContext();
  if (ac.state === "suspended") ac.resume();
  if (!mestre) {
    mestre = ac.createGain();
    mestre.connect(ac.destination);
  }
  mestre.gain.value = 0.7;
  const a = ac.currentTime + 0.02;
  const passa = (no, pontos) => {
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, a);
      for (const [q, v] of pontos) g.gain.linearRampToValueAtTime(Math.max(0.0001, v * vol), a + q);
      no.connect(g).connect(mestre);
      return g;
    },
    onda = (f, tipoOnda, fim) => {
      const o = ac.createOscillator();
      o.type = tipoOnda;
      o.frequency.setValueAtTime(f, a);
      o.start(a);
      o.stop(a + fim);
      return o;
    };
  if (tipo === "impacto") {
    const o = onda(130, "sine", 1);
    o.frequency.exponentialRampToValueAtTime(34, a + 0.45);
    passa(o, [
      [0.01, 0.9],
      [0.12, 0.6],
      [0.9, 0],
    ]);
    const r = ruido(),
      f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 900;
    r.connect(f);
    r.start(a);
    r.stop(a + 0.2);
    passa(f, [
      [0.005, 0.5],
      [0.18, 0],
    ]);
  }
  if (tipo === "passagem") {
    const r = ruido(),
      f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(300, a);
    f.frequency.exponentialRampToValueAtTime(3400, a + 0.28);
    f.frequency.exponentialRampToValueAtTime(500, a + 0.55);
    r.connect(f);
    r.start(a);
    r.stop(a + 0.6);
    passa(f, [
      [0.26, 0.55],
      [0.55, 0],
    ]);
  }
  if (tipo === "estalo") {
    const o = onda(480, "sine", 0.12);
    o.frequency.exponentialRampToValueAtTime(1150, a + 0.06);
    passa(o, [
      [0.008, 0.5],
      [0.1, 0],
    ]);
  }
  if (tipo === "suspense") {
    for (const f of [55, 58.3, 110.4])
      passa(onda(f, "sawtooth", 2.3), [
        [1.3, 0.09],
        [2.2, 0],
      ]);
  }
  if (tipo === "trilha")
    [
      [392, 0],
      [494, 0.24],
      [587, 0.48],
      [494, 0.72],
      [440, 0.96],
      [523, 1.2],
      [659, 1.44],
    ].forEach(([f, q]) => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, a + q);
      g.gain.linearRampToValueAtTime(0.2 * vol, a + q + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, a + q + 0.7);
      o.connect(g).connect(mestre);
      o.start(a + q);
      o.stop(a + q + 0.75);
    });
  if (tipo === "mar") {
    const r = ruido(),
      f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 520;
    r.connect(f);
    r.start(a);
    r.stop(a + 3.4);
    passa(f, [
      [1.2, 0.16],
      [2.2, 0.08],
      [3.3, 0],
    ]);
  }
}
export const calar = () => {
  if (mestre) mestre.gain.value = 0;
};

// ---------- o filme: o mesmo trecho, com ou sem cada tempero
export function criarFilme({ cor, quem = "mestre", aoFalar = () => {}, calmo = () => false }) {
  const tela = document.createElement("canvas");
  tela.width = W * 2;
  tela.height = H * 2;
  tela.className = "filme";
  tela.setAttribute("role", "img");
  tela.setAttribute("aria-label", "Um trecho de vídeo contando como nasceu uma ilha");
  const c = tela.getContext("2d");
  let lig = {},
    ritmo = 0,
    t = 0,
    andando = false,
    antes = -1,
    dito = -1,
    ultimo = 0,
    para = false;
  const cortes = () => lig.cortes || ritmo;
  const dura = (i) => FALAS[i][1] + (cortes() ? 0.12 : FALAS[i][2]),
    total = () => FALAS.reduce((s, _, i) => s + dura(i), 0);
  function onde() {
    let q = t;
    for (let i = 0; i < 4; i++) {
      if (q < dura(i)) return [i, q];
      q -= dura(i);
    }
    return [3, dura(3)];
  }
  function apresentador(q, falando) {
    ceu(c, "#3a4356", "#59637a");
    c.fillStyle = "#2b3242";
    c.fillRect(-40, 292, W + 80, 100);
    c.fillStyle = "#4a5469";
    for (let i = 0; i < 5; i++) c.fillRect(60 + i * 118, 44, 74, 104);
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(W / 2, 354);
    c.scale(4.4, 4.4);
    boneco(c, quem, "parado", falando ? Math.floor(t * 9) : 0, 0, falando && Math.floor(t * 5) % 2 ? -1 : 0);
    c.restore();
    c.imageSmoothingEnabled = true;
  }
  function desenha() {
    const [i, q] = onde(),
      fala = q < FALAS[i][1],
      p = lim(q / dura(i));
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.save();
    let z = 1,
      dx = 0,
      dy = 0;
    const passo = ritmo ? { calmo: 5, medio: 3, rapido: 1.4 }[ritmo] : lig.cortes ? 1.9 : 99,
      plano = ritmo ? Math.floor(t / passo) : Math.floor(q / passo);
    if (lig.camera) {
      z = 1.04 + p * 0.16;
      dx = -p * 14;
    }
    if (plano % 2 && (lig.apoio || ritmo)) {
      z += 0.3;
      dx += 26;
      dy += 12;
    }
    if (lig.vfx && i === 2 && fala) {
      const f = 1 - lim(q / 1.6);
      dx += Math.sin(t * 71) * 9 * f;
      dy += Math.cos(t * 83) * 7 * f;
      z += 0.04;
    }
    c.translate(W / 2 + dx, H / 2 + dy);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    const cena = ritmo ? CENAS[Math.floor(t / passo) % 4] : CENAS[i];
    if (lig.apoio || ritmo) cena(c, t + (lig.cortes ? plano * 3 : 0));
    else apresentador(q, fala);
    c.restore();
    if (lig.vfx) {
      if (i === 2 && q < 0.28) {
        c.fillStyle = `rgba(255,240,210,${0.95 * (1 - q / 0.28)})`;
        c.fillRect(0, 0, W, H);
      }
      if (i === 2)
        for (let k = 0; k < 30; k++) {
          const v = (k * 0.173 + t * 0.35) % 1;
          c.globalAlpha = 1 - v;
          c.fillStyle = k % 2 ? "#ffb14a" : "#ff6d3a";
          c.fillRect((k * 97) % W, H - v * H * 1.1 + Math.sin(k + t * 3) * 10, 4, 4);
        }
      c.globalAlpha = 1;
      const g = c.createRadialGradient(W / 2, H / 2, 150, W / 2, H / 2, 400);
      g.addColorStop(0, "#0000");
      g.addColorStop(1, "#000a");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    if (lig.motion) {
      if (i === 0 && q > 0.15) cartela(c, "papel", q - 0.15, "1963", cor, 34);
      if (i === 3 && q > 0.3) cartela(c, "papel", q - 0.3, "Surtsey", cor, 34);
      if (i === 1 && q > 0.7) {
        const v = mola((q - 0.7) / 0.35),
          x = lig.apoio ? 345 : 420;
        c.save();
        c.translate(x, 180);
        c.scale(v, v);
        c.strokeStyle = cor;
        c.lineWidth = 9;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-80, -44);
        c.quadraticCurveTo(-34, -60, 0, 0);
        c.moveTo(-24, -10);
        c.lineTo(0, 0);
        c.lineTo(8, -28);
        c.stroke();
        c.restore();
      }
    }
    if (lig.legenda && fala) {
      const ps = FALAS[i][0].split(" "),
        n = Math.min(ps.length, Math.floor((q / FALAS[i][1]) * ps.length * 1.15) + 1),
        ini = Math.floor((n - 1) / 4) * 4,
        l = ps.slice(ini, ini + 4);
      c.font = `800 32px ${FONTE}`;
      c.textBaseline = "middle";
      const w = c.measureText(l.join(" ")).width;
      let x = (W - w) / 2;
      c.lineJoin = "round";
      l.forEach((s, k) => {
        c.lineWidth = 9;
        c.strokeStyle = "#14110f";
        c.strokeText(s, x, 322);
        c.fillStyle = ini + k === n - 1 ? "#ffd84d" : "#fff";
        c.fillText(s, x, 322);
        x += c.measureText(s + " ").width;
      });
    }
    if (!ritmo) {
      c.fillStyle = "#0007";
      c.fillRect(0, H - 5, W, 5);
      c.fillStyle = cor;
      c.fillRect(0, H - 5, W * lim(t / total()), 5);
    }
    if (i !== antes) {
      antes = i;
      if (lig.som && andando) {
        if (i === 0) efeito("mar");
        if (i === 1) {
          efeito("passagem", 0.7);
          efeito("suspense", 0.9);
        }
        if (i === 2) efeito("impacto");
        if (i === 3) {
          efeito("passagem", 0.6);
          efeito("trilha", 0.5);
        }
        if (lig.motion && i !== 1) setTimeout(() => andando && efeito("estalo", 0.7), 250);
      }
    }
    const d = fala ? i : -1;
    if (d !== dito) {
      dito = d;
      aoFalar(d < 0 ? "" : FALAS[d][0], d < 0 && !para);
    }
  }
  function anda(ag) {
    if (!tela.isConnected && ultimo) {
      andando = false;
      calar();
      return;
    }
    if (!andando) return;
    requestAnimationFrame(anda);
    const dt = Math.min(1.5, (ag - ultimo) / 1000 || 0);
    if (ultimo && dt < 0.03) return;
    t += dt;
    ultimo = ag;
    if (t >= total()) {
      if (ritmo) t = 0;
      else {
        t = total() - 0.01;
        andando = false;
        para = true;
        desenha();
        aoFalar("", false);
        f.aoAcabar?.();
        return;
      }
    }
    desenha();
  }
  const f = {
    tela,
    total,
    andando: () => andando,
    tocar() {
      if (t >= total() - 0.05) t = 0;
      antes = -1;
      dito = -2;
      para = false;
      ultimo = 0;
      if (!andando) {
        andando = true;
        requestAnimationFrame(anda);
      }
    },
    parar() {
      andando = false;
      calar();
    },
    ligar(l) {
      lig = l;
      antes = -1;
      desenha();
    },
    irPara(i) {
      t = 0;
      for (let k = 0; k < i; k++) t += dura(k);
      antes = -1;
      dito = -2;
      desenha();
    },
    ritmo(r) {
      ritmo = r;
      lig = { apoio: true, cortes: true, camera: true };
      t = 0;
      antes = -1;
      if (calmo()) {
        t = 1;
        desenha();
      } else this.tocar();
    },
    desenha,
  };
  return f;
}

// uma cartela em laço, para comparar os três jeitos lado a lado
export function criarCartela(estilo, texto, cor, calmo) {
  const tela = document.createElement("canvas");
  tela.width = W;
  tela.height = H;
  tela.className = "filme";
  tela.setAttribute("aria-hidden", "true");
  const c = tela.getContext("2d");
  let ini = 0;
  const pinta = (t) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    CENAS[3](c, t * 0.6 + 2);
    c.fillStyle = "#0b16244d";
    c.fillRect(0, 0, W, H);
    cartela(c, estilo, (t % 3.4) - 0.25, texto, cor, 110, 540);
  };
  if (calmo) pinta(2);
  else
    requestAnimationFrame(function anda(a) {
      if (ini && !tela.isConnected) return;
      ini ||= a;
      pinta((a - ini) / 1000);
      requestAnimationFrame(anda);
    });
  return tela;
}

// três capas de exemplo, com o nome, a cor e o boneco do canal
export function capa(estilo, { titulo, cor, quem, marca }, larg = 640) {
  const tela = document.createElement("canvas");
  tela.width = larg;
  tela.height = (larg * 9) / 16;
  tela.className = "filme";
  tela.setAttribute("role", "img");
  tela.setAttribute("aria-label", `Exemplo de capa: ${titulo}`);
  const c = tela.getContext("2d"),
    tinta = tintaSobre(cor);
  c.scale(larg / W, larg / W);
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const pessoa = (x, y, q, vira, jeito = "parado", n = 0) => {
      c.save();
      c.imageSmoothingEnabled = false;
      c.translate(x, y);
      c.scale(q, q);
      boneco(c, quem, jeito, n, 0, 0, vira);
      c.restore();
      c.imageSmoothingEnabled = true;
    },
    texto = (txt, x, y, w, h, maior, cf, borda, alinha = "left", max = 3) => {
      const [q, l] = cabe(c, txt.toUpperCase(), w, h, maior, 900, max);
      c.textAlign = alinha;
      l.forEach((s, i) => {
        const yy = y + (i + 0.5) * q * 1.04;
        if (borda) {
          c.lineWidth = q * 0.18;
          c.strokeStyle = borda;
          c.strokeText(s, x, yy);
        }
        c.fillStyle = cf;
        c.fillText(s, x, yy);
      });
      return l.length * q * 1.04;
    };
  if (estilo === "dupla") {
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(350, 0);
    c.lineTo(290, H);
    c.lineTo(0, H);
    c.clip();
    CENAS[0](c, 2);
    c.fillStyle = "#0a1a2a66";
    c.fillRect(0, 0, W, H);
    c.restore();
    c.save();
    c.beginPath();
    c.moveTo(350, 0);
    c.lineTo(W, 0);
    c.lineTo(W, H);
    c.lineTo(290, H);
    c.clip();
    c.translate(150, 0);
    CENAS[2](c, 3);
    c.restore();
    c.strokeStyle = "#fff";
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(350, -5);
    c.lineTo(290, H + 5);
    c.stroke();
    c.font = `900 34px ${FONTE}`;
    c.textAlign = "center";
    for (const [s, x] of [
      ["ANTES", 160],
      ["DEPOIS", 485],
    ]) {
      const w = c.measureText(s).width + 30;
      c.fillStyle = x < 300 ? "#fff" : cor;
      c.fillRect(x - w / 2, 22, w, 46);
      c.fillStyle = x < 300 ? "#14110f" : tinta;
      c.fillText(s, x, 47);
    }
    c.fillStyle = "#14110fd9";
    c.fillRect(0, 262, W, 98);
    texto(titulo, W / 2, 268, W - 50, 84, 48, "#fff", null, "center", 2);
  } else if (estilo === "misterio") {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0d1626");
    g.addColorStop(1, "#1f3a56");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 0.55;
    c.save();
    c.translate(120, 20);
    CENAS[3](c, 2);
    c.restore();
    c.globalAlpha = 1;
    c.fillStyle = "#0b1322b8";
    c.fillRect(0, 0, W, H);
    const f = c.createRadialGradient(455, 205, 20, 455, 205, 160);
    f.addColorStop(0, cor + "aa");
    f.addColorStop(1, cor + "00");
    c.fillStyle = f;
    c.fillRect(250, 0, 390, H);
    c.font = `900 270px ${FONTE}`;
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.fillText("?", 470, 200);
    texto(titulo, 34, 70, 330, 220, 62, "#fff", "#0b1322", "left", 4);
    c.fillStyle = cor;
    c.fillRect(34, 46, 90, 9);
  } else {
    c.fillStyle = cor;
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#ffffff2b";
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(475, 215);
      const a = (i / 9) * 6.28;
      c.lineTo(475 + Math.cos(a) * 700, 215 + Math.sin(a) * 700);
      c.lineTo(475 + Math.cos(a + 0.33) * 700, 215 + Math.sin(a + 0.33) * 700);
      c.fill();
    }
    pessoa(480, 372, 4.7, false, "acenando", 2);
    texto(titulo, 30, 50, 345, 270, 74, "#fff", "#14110f", "left", 4);
  }
  if (marca) {
    c.font = `700 15px ${FONTE}`;
    c.textAlign = "right";
    c.fillStyle = estilo === "grande" ? tinta : "#fff";
    c.globalAlpha = 0.85;
    c.fillText(marca.slice(0, 30), W - 14, estilo === "dupla" ? 252 : H - 14);
    c.globalAlpha = 1;
  }
  return tela;
}

// as cores que mais aparecem num print, sem contar cinza, preto e branco
export function coresDe(imgs) {
  const cv = document.createElement("canvas");
  cv.width = 32;
  cv.height = 18;
  const c = cv.getContext("2d", { willReadFrequently: true }),
    soma = new Map();
  c.imageSmoothingEnabled = false;
  for (const im of imgs) {
    c.drawImage(im, 0, 0, 32, 18);
    const d = c.getImageData(0, 0, 32, 18).data;
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]],
        ma = Math.max(r, g, b),
        mi = Math.min(r, g, b);
      if (ma - mi < 50 || ma < 70) continue;
      const h =
          ma === r
            ? ((g - b) / (ma - mi) + 6) % 6
            : ma === g
              ? (b - r) / (ma - mi) + 2
              : (r - g) / (ma - mi) + 4,
        k = Math.round(h * 2) % 12,
        s = soma.get(k) || [0, 0, 0, 0];
      s[0] += r;
      s[1] += g;
      s[2] += b;
      s[3]++;
      soma.set(k, s);
    }
  }
  return [...soma.values()]
    .sort((a, b) => b[3] - a[3])
    .slice(0, 4)
    .filter((s) => s[3] > 12)
    .map(
      (s) =>
        "#" +
        s
          .slice(0, 3)
          .map((v) =>
            Math.round(v / s[3])
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
    );
}
