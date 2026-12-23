// O escritório na tela: lugares clicáveis, câmera, luzes, placas de nome e quem está fazendo o quê.

import {
  $,
  CHEGANDO,
  DONO,
  G,
  GENTE,
  IDS,
  PERFIL,
  TRABALHAM,
  VIVOS,
  depoisDe,
  el,
  quemE,
  recado,
  situacao,
  toca,
  video,
  vivoAqui,
} from "../comum.js";
import { A, CABINE, L, LAREIRA, POSTOS, QUADRO, TELAO, alturaDo, desenhar, telaDe } from "./desenho.js";
import { criarLuz } from "./luz.js";
import { criarVida } from "./vida.js";
import { abrir } from "../paineis/painel.js";
import { mural } from "../telas.js";
import { mestre } from "../mestre/mestre.js";
function noticia() {
  // o que eles comentam na frente do quadro é sempre verdade
  const v = video(),
    vivo = vivoAqui();
  if (!v) return null;
  if (v.publicado) return "Esse já está no ar!";
  const f = IDS.filter((i) => v.etapas[i] === "feito").length;
  return vivo
    ? `Agora é com ${quemE(vivo.etapa)}.`
    : v.etapas[v.atual] === "aguardando"
      ? `Falta só um ok.`
      : v.atual === "narracao"
        ? "Só falta gravar a voz."
        : v.atual === "publicacao"
          ? "Pronto! Agora é publicar."
          : `${f} de ${IDS.length} etapas feitas.`;
}
export let t = 0,
  k = 1,
  vista = { x: 0, y: 0, w: L, h: A },
  foco = { id: null, forca: 0 },
  luz = null,
  vida,
  desenho,
  ctx;
export const calmo = matchMedia("(prefers-reduced-motion: reduce)"),
  pessoas = {},
  lugares = {};
export function montarMapa() {
  desenho = document.createElement("canvas");
  luz = criarLuz($("#tela"));
  if (!luz) desenho = $("#tela");
  ctx = desenho.getContext("2d");
  vida = criarVida([...TRABALHAM, "dono", "mestre"], {
    calmo: () => calmo.matches,
    som: (n, p, v) =>
      p.x > vista.x && p.x < vista.x + vista.w && toca(n, v, ((p.x - vista.x) / vista.w) * 2 - 1),
    noticia,
  });
  for (const id of [...TRABALHAM, "dono", "mestre"]) {
    const b = el("button", {
      class: "pessoa",
      onclick: () => {
        vida.reage(id);
        if (!CHEGANDO) abrir(id === "dono" ? vezDoDono() : id === "mestre" ? "chefe" : id);
      },
    });
    pessoas[id] = b;
    $("#gente").append(b);
  }
  const zona = (id, x, y, w, h, rot, f) => {
    const b = el("button", { class: "lugar", "aria-label": rot, title: rot, onclick: f });
    lugares[id] = { b, x, y, w, h };
    $("#gente").prepend(b);
  };
  zona(
    "quadro",
    QUADRO[0] - 6,
    QUADRO[1] - 6,
    QUADRO[2] + 12,
    QUADRO[3] + 12,
    "Quadro: todos os seus vídeos",
    () => CHEGANDO || abrir("producao"),
  );
  zona(
    "arquivo",
    1186,
    456,
    86,
    106,
    "Arquivo: tudo que o canal tem guardado",
    () => CHEGANDO || mural.mostrar("arquivo"),
  );
  const pausa = (faz, x, y, w, h, rot) =>
    zona("pausa-" + faz, x, y, w, h, rot, () => {
      if (CHEGANDO) return;
      if (vida.chamar(faz)) toca("clique");
      else recado("Agora não tem ninguém livre para isso.");
    });
  pausa("ping", -262, 480, 188, 76, "Chamar dois para o pingue-pongue");
  pausa("jogar", 756, 688, 70, 116, "Chamar alguém para o fliperama");
  pausa("cafe", 112, 652, 54, 58, "Chamar alguém para um café");
  zona("narracao", ...CABINE, "Cabine: gravar a voz", () => CHEGANDO || abrir("narracao"));
  zona("publicacao", ...TELAO, "Telão da estreia: publicar", () => CHEGANDO || abrir("publicacao"));
  new ResizeObserver(ajustar).observe($("#rolagem"));
  ajustar();
}
export const vezDoDono = () => (video()?.etapas.narracao === "feito" ? "publicacao" : "narracao");
export function ajustar() {
  const c = $("#rolagem"),
    cabe = c.offsetWidth >= L * 0.44 && c.offsetHeight >= A * 0.44;
  c.style.overflow = cabe ? "hidden" : "auto";
  const dpr = Math.min(2, devicePixelRatio || 1);
  k = Math.max(0.44, Math.min(1.7, c.offsetHeight / A, c.clientWidth / L)); // o miolo sempre cabe inteiro e fica no centro; as alas preenchem os lados
  const w0 = Math.max(L, c.clientWidth / k),
    h0 = Math.max(A, c.offsetHeight / k);
  vista = { x: (L - w0) / 2, y: -Math.min(340, (h0 - A) * 0.45), w: w0, h: h0 };
  $("#mapa").style.width = w0 * k + "px";
  $("#mapa").style.height = h0 * k + "px";
  desenho.width = Math.round(w0 * k * dpr);
  desenho.height = Math.round(h0 * k * dpr);
  desenho.escala = k * dpr;
  for (const { b, x, y, w, h } of Object.values(lugares))
    Object.assign(b.style, {
      transform: `translate(${(x - vista.x) * k}px,${(y - vista.y) * k}px)`,
      width: w * k + "px",
      height: h * k + "px",
    });
  if (vida) {
    vida.enquadrar(vista.x + 40, vista.x + vista.w - 40);
    quadro(0);
  }
}
function luzes() {
  // uma luz por tela acesa, mais as lâmpadas fixas
  const chama = 0.95 + 0.12 * Math.sin(t * 1.3) + 0.08 * Math.sin(t * 2.9),
    l = [
      { x: LAREIRA[0], y: 150, raio: 330, forca: chama, cor: [1, 0.55, 0.22] },
      { x: 1437, y: 140, raio: 230, forca: 0.5, cor: [0.3, 0.85, 0.95] },
      { x: 210, y: 800, raio: 260, forca: 0.45, cor: [1, 0.78, 0.45] },
      { x: 590, y: 820, raio: 280, forca: 0.45, cor: [1, 0.7, 0.42] },
      {
        x: 791,
        y: 740,
        raio: 130,
        forca: vida.pausas.jogando() ? 1.1 + 0.25 * Math.sin(t * 1.7) : 0.6,
        cor: [0.65, 0.4, 1],
      },
      { x: 1471, y: 500, raio: 240, forca: 0.35, cor: [1, 0.85, 0.6] },
    ];
  for (const id of IDS) {
    if (!cena.agindo.has(id)) continue;
    const [x, y, w] = telaDe(id);
    l.push({
      x,
      y: y + 30,
      raio: w * 1.7,
      forca: 0.85,
      cor: id === "narracao" ? [1, 0.35, 0.25] : id === "publicacao" ? [1, 0.5, 0.3] : [0.5, 0.95, 0.8],
    });
  }
  for (const p of cena.gente)
    if (p.mao === "pasta") l.push({ x: p.x, y: p.y - 20, raio: 120, forca: 0.9, cor: [1, 0.8, 0.25] });
  return l;
}
export const cena = {
    agindo: new Set(),
    gente: [],
    fitas: [],
    fagulhas: [],
    breu: CHEGANDO ? 1 : 0,
    equipe: new Set(IDS),
    marca: "",
  },
  nomeCanal = () => (CHEGANDO ? mestre?.nome() : PERFIL.perfil.respostas.nome) || "";
export function quadro(dt) {
  t += dt * 8;
  let gente = cena.gente;
  for (let r = dt; r > 0 || !gente.length; r -= 0.1) {
    gente = vida.passo(Math.max(0, Math.min(0.1, r)));
    if (r <= 0) break;
  }
  cena.gente = gente;
  cena.fagulhas = vida.fagulhas;
  cena.parado = calmo.matches;
  for (const p of gente)
    p.marcado =
      G.aberto === p.id ||
      (p.id === "mestre" && G.aberto === "chefe") ||
      (p.id === "dono" && DONO.includes(G.aberto));
  const alvo = foco.id && vida.gente[foco.id];
  foco.forca = Math.max(0, Math.min(1, foco.forca + (alvo ? 5 : -5) * Math.max(dt, 0.03)));
  if (alvo) {
    foco.x = alvo.x;
    foco.y = alvo.y;
  }
  cena.foco = alvo || null;
  cena.pausas = calmo.matches ? null : vida.pausas;
  cena.breu += ((CHEGANDO ? mestre.luz() : 0) - cena.breu) * Math.min(1, dt * 1.6);
  cena.facho = vida.gente.mestre;
  cena.marca = nomeCanal();
  cena.sentados = new Set(
    gente.filter((p) => !p.rota && (p.lugar?.mesa || p.posto?.onde === p.id)).map((p) => p.id),
  );
  if (!calmo.matches && Math.random() < dt * 1.6 && LAREIRA[0] > vista.x)
    toca("estalo", 0.03 + Math.random() * 0.03, -0.6);
  desenhar(ctx, desenho.escala, calmo.matches ? 40 : t, cena, vista);
  const d = new Date();
  if (
    luz &&
    !luz(
      desenho,
      vista,
      calmo.matches ? 0 : t / 8,
      luzes(),
      d.getHours() + d.getMinutes() / 60,
      calmo.matches ? null : vida.onda(),
      foco,
    )
  )
    luz = null;
  for (const id in pessoas) {
    const some = !!vida.gente[id].ausente;
    if (pessoas[id].hidden !== some) pessoas[id].hidden = some;
  }
  for (const p of gente) {
    const b = pessoas[p.id],
      h = alturaDo(p.id) * k;
    b.style.transform = `translate(${(p.x - vista.x - 40) * k}px,${(p.y - vista.y) * k - h}px)`;
    b.style.width = 80 * k + "px";
    b.style.height = h + "px";
    const lado = (p.x - vista.x) * k < 100 ? "esq" : (p.x - vista.x) * k > vista.w * k - 100 ? "dir" : "";
    if (b.dataset.lado !== lado) b.dataset.lado = lado;
    if (b.fala !== p.fala || b.faz !== p.faz) {
      b.fala = p.fala;
      b.faz = p.faz;
      b.chave = null;
      pintarPessoa(p.id);
    }
  }
  separarPlacas(gente);
}
function separarPlacas(gente) {
  // quando eles se juntam, uma placa desce para não cobrir a outra
  const postas = [];
  for (const p of [...gente].sort((a, c) => a.y - c.y)) {
    const b = pessoas[p.id],
      w = (b.larg || 80) / 2 + 3,
      x = p.x * k;
    let y = p.y * k,
      n = 0;
    while (n < 2 && postas.some((o) => Math.abs(o.x - x) < o.w + w && Math.abs(o.y - y) < 21)) {
      y += 6;
      n += 0.25;
    }
    postas.push({ x, y, w });
    const d = Math.round(y - p.y * k);
    if (b.desce !== d) {
      b.desce = d;
      b.style.setProperty("--desce", d + "px");
    }
  }
}
function pintarPessoa(id) {
  const b = pessoas[id],
    p = vida.gente[id],
    alvo = id === "dono" ? vezDoDono() : id,
    s = CHEGANDO ? { cl: "livre", txt: "" } : id === "mestre" ? situacao("chefe") : situacao(alvo),
    nome = id === "dono" ? "Você" : id === "mestre" ? "Mestre" : GENTE[id][0],
    marcado = id === "dono" ? DONO.includes(G.aberto) : G.aberto === id;
  const chave = JSON.stringify([
    s,
    marcado,
    p.fala,
    p.faz,
    G.video,
    G.trabalhos.reduce((n, x) => n + (x.feitos?.length || 0) + (x.relatos?.length || 0), 0),
  ]);
  if (b.chave === chave) return;
  b.chave = chave;
  const txt =
    id === "dono" ? (s.cl === "vez" ? "é a sua vez" : "") : s.cl === "livre" && p.faz ? p.faz : s.txt;
  b.className = "pessoa e-" + s.cl + (foco.id === id ? " olhado" : "");
  b.setAttribute("aria-pressed", marcado);
  b.setAttribute("aria-label", `${nome}: ${txt || "livre"}`);
  const corta = (x, n) => (x.length > n ? x.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : x),
    fez = !["dono", "mestre"].includes(id) && !s.balao ? mural.feitoPor(id)?.fez.slice(0, 3) || [] : [];
  b.replaceChildren(
    ...[
      p.fala
        ? el("span", { class: "balao" + (p.fala.length > 30 ? " recado" : "") }, p.fala)
        : s.chama && id === "dono"
          ? el("span", { class: "chamado" }, s.chama)
          : s.balao && el("span", { class: "balao" }, corta(s.balao, 46)),
      !p.fala &&
        fez.length > 0 &&
        el(
          "span",
          { class: "fez-dele" },
          el("b", {}, "Entregou"),
          fez.map((x) => el("span", {}, corta(x, 70))),
        ),
      el(
        "span",
        { class: "placa" },
        el("i", { class: "bola" }),
        nome,
        txt && el("small", { class: id === "dono" ? null : "so-perto" }, txt),
      ),
    ].filter(Boolean),
  );
  b.larg = b.querySelector(".placa").offsetWidth;
}
export function pintarGente() {
  if (CHEGANDO) {
    for (const id of Object.keys(pessoas)) pintarPessoa(id);
    return;
  }
  const posto = new Map(),
    v = video();
  cena.agindo = new Set();
  for (const x of G.trabalhos)
    if (VIVOS.includes(x.estado) && POSTOS[x.etapa]) {
      posto.set(x.etapa, { onde: x.etapa, agindo: x.estado === "trabalhando", chave: x.id + x.etapa });
      cena.agindo.add(x.etapa);
    }
  for (const x of G.trabalhos)
    if (VIVOS.includes(x.estado) && !x.livre) {
      const n = depoisDe(x);
      if (n && POSTOS[n] && !posto.has(n)) posto.set(n, { onde: n });
    } // o próximo já senta e se prepara
  for (const id of TRABALHAM)
    if (!posto.has(id) && ["chama", "pronto", "erro"].includes(situacao(id).cl) && situacao(id).chama)
      posto.set(id, { onde: id }); // espera na mesa até você ver
  if (v && !v.publicado && DONO.includes(v.atual) && !vivoAqui()) {
    posto.set("dono", { onde: v.atual, agindo: true });
    cena.agindo.add(v.atual);
  }
  cena.noAr = v?.atual === "narracao" && !vivoAqui();
  cena.mesas = Object.fromEntries(TRABALHAM.map((id) => [id, situacao(id).cl]));
  cena.prontas = new Set(v ? TRABALHAM.filter((id) => v.etapas[id] === "feito") : []);
  vida.ordenar(posto);
  cena.fitas = G.videos
    .filter((x) => !x.publicado)
    .concat(G.videos.filter((x) => x.publicado))
    .map((x) => IDS.map((i) => x.etapas[i]));
  for (const id of Object.keys(pessoas)) pintarPessoa(id);
  for (const id of DONO) lugares[id].b.setAttribute("aria-pressed", G.aberto === id);
}
