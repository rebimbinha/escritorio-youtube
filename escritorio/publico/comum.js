// O que todas as telas usam: o estado do jogo, conversar com o servidor, montar elementos e pequenos textos.

import { criarSom } from "./audio/som.js";
import { criarVoz } from "./audio/voz.js";
export const SENHA = document.querySelector("meta[name=estudio]").content;
export const $ = (s) => document.querySelector(s);
export const GENTE = {
  // nome, o que faz numa frase curta (placa e topo do painel) e a explicação
  pauta: [
    "Pauteira",
    "acha o assunto",
    "Procura assuntos que combinam com o seu canal e traz opções. Você escolhe uma.",
  ],
  inserts: [
    "Caçador",
    "acha as imagens",
    "Busca as imagens que mostram o que você está contando. São os famosos inserts. Ele trabalha duas vezes: antes do roteiro e depois da sua gravação.",
  ],
  roteiro: ["Roteirista", "escreve o texto", "Escreve o que você vai ler em voz alta e confere cada fato."],
  narracao: [
    "Cabine",
    "você grava a voz",
    "Aqui é com você. Leia o roteiro em voz alta, do seu jeito, e entregue a gravação.",
  ],
  encaixe: [
    "Conferente",
    "ouve a gravação",
    "Ouve a sua voz e compara com o roteiro: o que mudou, sobrou ou faltou.",
  ],
  montagem: ["Montadora", "corta e monta", "Tira os silêncios e põe cada imagem no lugar certo."],
  motion: [
    "Animador",
    "faz as letras animadas",
    "Cria as letras, os quadros e os efeitos que se mexem na tela.",
  ],
  personagem: [
    "Bonequeira",
    "dá vida ao personagem",
    "Coloca o seu personagem em cena, com a boca acompanhando a sua voz.",
  ],
  som: ["Sonoplasta", "cuida do som", "Escolhe a música e os efeitos, sempre deixando a sua voz na frente."],
  thumb: ["Capista", "faz capa e título", "Faz três opções de capa e de título. Você escolhe."],
  publicacao: ["Estreia", "você assiste e publica", "Aqui é com você. Ninguém da equipe publica nada."],
  depois: [
    "Analista",
    "vê o que funcionou",
    "Olha os números do vídeo e conta o que dá para aprender com eles.",
  ],
  chefe: [
    "Mestre",
    "tira dúvidas",
    "Pergunte o que quiser ou peça uma mudança. Eu passo para a pessoa certa.",
  ],
};
const ELA = ["pauta", "roteiro", "montagem", "personagem", "thumb"];
export const PERFIL = await fetch("/api/perfil", { headers: { "X-Estudio": SENHA } }).then((r) => r.json());
export const CHEGANDO = !PERFIL.perfil.concluido,
  IDS = Object.keys(GENTE).filter(
    (i) =>
      i !== "chefe" && (CHEGANDO || i !== "personagem" || PERFIL.perfil.respostas.aparecer === "personagem"),
  ),
  DONO = ["narracao", "publicacao"],
  VIVOS = ["trabalhando", "permissao"],
  TRABALHAM = IDS.filter((i) => !DONO.includes(i));
export const CURTO = {
  pauta: "Assunto",
  inserts: "Imagens",
  roteiro: "Roteiro",
  narracao: "Gravar",
  encaixe: "Conferir",
  montagem: "Cortes",
  motion: "Animações",
  personagem: "Personagem",
  som: "Som",
  thumb: "Capa",
  publicacao: "Publicar",
  depois: "Resultados",
};
export const DIZ = {
  feito: "feito",
  atual: "é a vez agora",
  aguardando: "falta seu ok",
  pendente: "ainda não",
};
export const G = {
  etapas: [],
  blocos: {},
  formatos: [],
  videos: [],
  trabalhos: [],
  fila: [],
  modo: "claude",
  login: true,
  video: null,
  aberto: null,
  radar: null,
  gravacoes: null,
  entregas: {},
  dicas: [],
  canal: null,
  mural: null,
  paraChefe: false,
  som: lembra("som") !== "nao",
  musica: lembra("musica") !== "nao",
};
export function lembra(k, v) {
  try {
    if (v === undefined) return localStorage.getItem("escritorio-" + k);
    localStorage.setItem("escritorio-" + k, v);
  } catch {
    return null;
  }
}

// ---------- utilidades
export function el(tag, p = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p || {}))
    if (v !== undefined && v !== null && v !== false)
      k === "class"
        ? (e.className = v)
        : k.startsWith("on")
          ? e.addEventListener(k.slice(2), v)
          : k in e
            ? (e[k] = v)
            : e.setAttribute(k, v);
  e.append(...filhos.flat(9).filter((f) => f !== null && f !== undefined && f !== false));
  return e;
}
export async function api(caminho, dados) {
  const cru = dados instanceof Blob,
    r = await fetch(caminho, {
      method: dados ? "POST" : "GET",
      headers: {
        "X-Estudio": SENHA,
        ...(dados ? { "Content-Type": cru ? "audio/wav" : "application/json" } : {}),
      },
      body: cru ? dados : dados && JSON.stringify(dados),
    });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) {
    G.login = false;
    dispatchEvent(new Event("sem-conta")); // o topo mostra o aviso
  }
  if (!r.ok) throw new Error(j.erro || "O escritório não respondeu. Tente de novo.");
  return j;
}
export const recado = (t) => {
  const d = el("div", {}, t);
  $("#recados").append(d);
  setTimeout(() => d.remove(), 8000);
};
export const queixa = (e) => {
  toca("erro");
  recado(
    e.message === "Failed to fetch"
      ? "O escritório está fechado. Abra de novo pelo ABRIR-ESCRITORIO."
      : e.message,
  );
};
export const faz = (f) => async (ev) => {
  ev?.preventDefault?.();
  const b = ev?.submitter || ev?.currentTarget,
    botao = b?.tagName === "BUTTON";
  if (botao) b.disabled = true;
  try {
    await f();
  } catch (e) {
    queixa(e);
  } finally {
    if (botao) b.disabled = false;
  }
};
export const mesa = (window.som = criarSom()),
  toca = (n, vol = 0.45, lado = 0) => mesa.toca(n, vol, lado);
mesa.ligar(G.som, G.musica);
export const falar = criarVoz({
  senha: SENHA,
  toca,
  recado,
  silencio: (s) => mesa.silencio(s || G.aberto === "narracao"),
});
export const relogio = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60
    ? `${s} s`
    : s < 3600
      ? `${Math.floor(s / 60)} min`
      : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
};
export const peso = (b) => (b > 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
export const quando = (ms) => {
  const d = new Date(ms),
    h = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    dias = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 864e5);
  return dias === 0
    ? `hoje, ${h}`
    : dias === 1
      ? `ontem, ${h}`
      : `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, ${h}`;
};
export const negrito = (t) => t.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? el("b", {}, p) : p));
export function prosa(t) {
  // texto simples com parágrafos, listas e negrito; nada vira HTML
  const saida = [];
  let ul = null;
  for (const l of String(t || "")
    .replace(/`/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .split(/\r?\n/)) {
    const li = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
    if (li) {
      if (!ul) saida.push((ul = el("ul")));
      ul.append(el("li", {}, negrito(li[1])));
    } else {
      ul = null;
      if (l.trim()) saida.push(el("p", {}, negrito(l.replace(/^#+\s*/, ""))));
    }
  }
  return el("div", { class: "resultado" }, saida);
}
export const video = () => G.videos.find((v) => v.id === G.video),
  nomeVideo = (id) => G.videos.find((v) => v.id === id)?.titulo || id;
export const min = (id) => (id === "chefe" ? "Mestre" : GENTE[id][0].toLowerCase()),
  artigo = (id) => (ELA.includes(id) ? "a" : "o"),
  quemE = (id) => `${artigo(id)} ${min(id)}`,
  QuemE = (id) => quemE(id).replace(/^./, (x) => x.toUpperCase()),
  frase = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l.at(-1));
export const etapaDe = (id) => G.etapas.find((e) => e.id === id),
  proxima = (id) => IDS[IDS.indexOf(id) + 1];
export const blocoDe = (id) => video()?.blocos?.[id] || G.blocos[id] || [id];
export const milhar = (n) =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(1).replace(".", ",")} milhões`
    : n >= 1e3
      ? `${Math.round(n / 1e3)} mil`
      : String(n);
export const caminhoDe = (c) => frase(c.map(quemE));

// ---------- estado de cada um
export function trabalhoDe(id) {
  if (id === "chefe") return G.trabalhos.find((t) => t.livre && t.video === G.video);
  const meus = G.trabalhos.filter(
    (t) => t.etapa === id || (VIVOS.includes(t.estado) && !t.livre && t.cadeia.includes(id)),
  );
  const board = id === "depois" && meus.find((t) => t.raia === "canal");
  if (board && (VIVOS.includes(board.estado) || !board.visto)) return board;
  const daqui =
      id === "pauta"
        ? meus.find((t) => t.etapa === "pauta") || meus[0]
        : meus.find(
            (t) =>
              t.video === G.video &&
              !(
                t.externo &&
                !VIVOS.includes(t.estado) &&
                meus.some((o) => o !== t && o.video === G.video && !o.visto)
              ),
          ),
    vivo = meus.find((t) => VIVOS.includes(t.estado));
  return daqui && (VIVOS.includes(daqui.estado) || !vivo) ? daqui : vivo || daqui || board || undefined;
}
export const vivoAqui = () => G.trabalhos.find((x) => x.video === G.video && VIVOS.includes(x.estado));
export const depoisDe = (x) => x.cadeia[x.cadeia.indexOf(x.etapa) + 1];
export function situacao(id) {
  const t = G.trabalhos.find((x) => x.etapa === id && VIVOS.includes(x.estado)) || trabalhoDe(id),
    v = video(),
    e = v?.etapas[id];
  if (t?.etapa === id || id === "chefe") {
    if (t?.estado === "permissao") return { cl: "chama", txt: "quer seu ok", chama: "!" };
    if (t?.estado === "trabalhando" && t.etapa === id)
      return {
        cl: "trabalhando",
        txt: t.raia ? "analisando" : t.video && t.video !== G.video ? "no outro vídeo" : "trabalhando",
        balao: t.fala,
      };
    if (t && !t.visto && !VIVOS.includes(t.estado)) {
      const radar = id === "pauta" && !t.resumo;
      if (t.estado === "pergunta")
        return { cl: "chama", txt: radar ? "escolha o assunto" : "confira o trabalho", chama: "?" };
      if (t.estado === "pronto")
        return {
          cl: "pronto",
          txt: radar ? "tem ideias novas" : t.board ? "análise pronta" : "terminou",
          chama: "✓",
        };
      if (t.estado === "erro") return { cl: "erro", txt: "deu problema", chama: "!" };
    }
  }
  if (id === "chefe") return { cl: "livre", txt: "" };
  if (G.trabalhos.some((x) => VIVOS.includes(x.estado) && !x.livre && depoisDe(x) === id))
    return { cl: "fila", txt: "é o próximo" };
  if (G.fila.some((x) => x.quem === id && !x.erro)) return { cl: "fila", txt: "na fila" };
  if (DONO.includes(id))
    return v && !v.publicado && v.atual === id
      ? { cl: "vez", txt: "é a sua vez", chama: "!" }
      : { cl: "livre", txt: GENTE[id][1] };
  if (e === "aguardando") return { cl: "chama", txt: "falta seu ok", chama: "?" };
  if (e === "atual" && !vivoAqui())
    return { cl: "vez", txt: ELA.includes(id) ? "é a vez dela" : "é a vez dele" };
  return { cl: "livre", txt: GENTE[id][1] };
}

export function perguntar(titulo, texto, sim, f) {
  const d = $("#aviso");
  toca("clique");
  d.replaceChildren(
    el("h2", {}, titulo),
    el("p", {}, texto),
    el(
      "div",
      { class: "linha" },
      el(
        "button",
        {
          class: "forte",
          onclick: faz(async () => {
            await f();
            d.close();
          }),
        },
        sim,
      ),
      el("button", { class: "leve", onclick: () => d.close() }, "Agora não"),
    ),
  );
  d.showModal();
}
