// O Mestre: a conversa que transforma "acabei de baixar" em um canal com jeito próprio e o primeiro vídeo começado.
// Uma pergunta por tela, um botão principal, tudo salvo sozinho.

import { agora, envia, esquecer, limpar, link, painel, r, tingir } from "./memoria.js";
import { TELAS, telas } from "./perguntas.js";
import { CHEGAM, EXTRAS, PARTES, PASSOS } from "./partes.js";
import { DUVIDAS, perguntaLivre } from "./duvidas.js";
import { GENTE, api, el, faz, perguntar, toca } from "../comum.js";
import { retrato } from "../paineis/topo.js";
import { liberar, pronto } from "./pecas.js";
import { pintarMarca } from "../telas.js";
import { CONTA, lerConversa, lido } from "./conversa-livre.js";
import { escolhido } from "./primeiro-video.js";
import { calmo, vida } from "../mapa/palco.js";
export function pintar(foco = true) {
  for (const f of limpar) f();
  limpar.length = 0;
  const T = TELAS[agora.passo],
    i = PASSOS.indexOf(agora.passo),
    parte = PARTES.findIndex(
      ([n, p]) => p.includes(agora.passo) || (EXTRAS.includes(agora.passo) && n === "Seu estilo"),
    ),
    d = DUVIDAS[agora.passo],
    dentro = PARTES[parte][1];
  const trilha = el(
    "ol",
    { class: "partes", "aria-label": "Partes da conversa" },
    PARTES.map(([n, ps], k) =>
      el(
        "li",
        {
          class: k < parte ? "ja" : k === parte ? "agora" : "",
          "aria-current": k === parte ? "step" : null,
        },
        k < parte ? el("button", { type: "button", onclick: () => ir(ps[0]) }, n) : el("span", {}, n),
        el("i", {
          style: `--q:${k < parte ? 1 : k > parte ? 0 : (dentro.indexOf(agora.passo) + 1) / dentro.length}`,
        }),
      ),
    ),
  );
  const segue = el(
    "button",
    { type: "button", class: "forte segue", onclick: faz(avancar) },
    volta
      ? volta === "entendi"
        ? "Pronto"
        : "Voltar ao meu estilo"
      : (typeof T.segue === "function" ? T.segue() : T.segue) || "Continuar",
  );
  painel.replaceChildren(
    trilha,
    el(
      "p",
      { class: "andando", role: "status" },
      agora.passo === "canais" || agora.passo === "estudo" ? "" : telas.barra(),
    ),
    el(
      "div",
      { class: "rosto-do-mestre" },
      retrato("mestre", 60),
      el("p", { class: "fala", role: "status" }, typeof T.fala === "function" ? T.fala() : T.fala),
    ),
    el(
      "div",
      { class: "conteudo" },
      ...[
        el("h2", { tabIndex: -1 }, typeof T.titulo === "function" ? T.titulo() : T.titulo),
        T.corpo(),
        el(
          "details",
          { class: "duvida" },
          el("summary", {}, "Tenho uma dúvida"),
          (d || []).map(([p, q]) => el("div", {}, el("b", {}, p), el("p", {}, q))),
          perguntaLivre(),
        ),
      ]
        .flat(9)
        .filter(Boolean),
    ),
    el(
      "div",
      { class: "rodape" },
      el("p", { class: "falta", role: "alert" }),
      ...[
        i > 0 && !volta && link("Voltar", () => ir(vizinho(agora.passo, -1))),
        el("span", { class: "vao" }),
        T.pular && !volta && link("Pular por enquanto", () => ir(vizinho(agora.passo, 1))),
        segue,
      ].filter(Boolean),
    ),
  );
  painel.scrollTop = 0;
  liberar();
  if (foco) painel.querySelector("h2").focus({ preventScroll: true });
  pintarMarca();
}
let volta = null;
const sobra = (p) => (r.conversa ? CONTA.includes(p) && p !== "nome" && !!lido(p) : p === "entendi"); // o que a conversa já respondeu não é perguntado de novo
function vizinho(p, d) {
  let i = PASSOS.indexOf(p) + d;
  while (PASSOS[i] && sobra(PASSOS[i])) i += d;
  return PASSOS[i] || p;
}
export function ir(p, de) {
  volta = de || null;
  agora.passo = p;
  envia({ estilo: true }).catch(() => {});
  toca("folha");
  pintar();
  chegam();
}
async function avancar() {
  const f = pronto();
  if (f) {
    const n = painel.querySelector(".falta");
    n.textContent = f;
    n.classList.remove("treme");
    void n.offsetWidth;
    n.classList.add("treme");
    toca("erro", 0.25);
    return;
  }
  if (volta) return ir(volta);
  if (agora.passo === "livre") lerConversa();
  if (agora.passo !== "primeiro") return ir(vizinho(agora.passo, 1));
  await envia();
  const { video } = await api("/api/estrear", { titulo: escolhido.titulo, resumo: escolhido.resumo });
  toca("aprovar");
  vida.festa();
  painel.classList.add("saindo");
  sessionStorage.setItem("estreia", video);
  setTimeout(() => location.reload(), calmo.matches ? 0 : 900);
}
export function naEquipe(id) {
  return id !== "personagem" || r.aparecer === "personagem";
}
function chegam(ja) {
  const i = EXTRAS.includes(agora.passo) ? PASSOS.indexOf("guia") : PASSOS.indexOf(agora.passo);
  let n = 0;
  for (const [p, ids] of Object.entries(CHEGAM))
    if (PASSOS.indexOf(p) < i)
      for (const id of ids) if (naEquipe(id)) vida.chegar(id, ja ? n++ * 120 : 250 + n++ * 700);
}
export const mestre = {
  luz: () =>
    0.86 *
    (1 -
      (EXTRAS.includes(agora.passo) ? PASSOS.indexOf("guia") : PASSOS.indexOf(agora.passo)) /
        (PASSOS.length - 1)),
  nome: () => r.nome?.trim() || "",
  respostas: () => r,
  tingir,
  comecar(d) {
    Object.assign(r, d.perfil.respostas);
    agora.refs = d.refs;
    agora.ensaio = d.ensaio;
    agora.passo = PASSOS.includes(d.perfil.passo)
      ? d.perfil.passo
      : EXTRAS.includes(d.perfil.passo)
        ? "guia"
        : "oi";
    telas.comeca(d.estudo);
    r.ia ||= "claude";
    tingir();
    vida.ausentar(Object.keys(GENTE).filter((i) => !["dono", "mestre"].includes(i)));
    painel.hidden = false;
    pintar(false);
    chegam(true);
  },
  recomecar: () =>
    perguntar(
      "Começar do zero?",
      "Suas respostas e referências deste ensaio vão para a pasta ensaios-guardados. Nada é apagado.",
      "Começar do zero",
      async () => {
        esquecer();
        await api("/api/recomecar", {});
        try {
          localStorage.removeItem("escritorio-video");
        } catch {
          /* sem memória */
        }
        location.reload();
      },
    ),
};
