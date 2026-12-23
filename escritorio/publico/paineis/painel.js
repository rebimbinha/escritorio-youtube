// O painel da direita: abre, fecha e decide o que mostrar para cada pessoa.

import {
  $,
  CURTO,
  DONO,
  G,
  GENTE,
  IDS,
  api,
  el,
  etapaDe,
  faz,
  queixa,
  quemE,
  toca,
  trabalhoDe,
  video,
  vivoAqui,
} from "../comum.js";
import { lugares, pessoas, vezDoDono } from "../mapa/palco.js";
import { guiado, mural } from "../telas.js";
import { pintar } from "../ciclo.js";
import { producao } from "./videos.js";
import { doChefe, doDono } from "./suas-partes.js";
import { daEquipe } from "./trabalho.js";
import { boneco } from "../mapa/desenho.js";
import { retrato } from "./topo.js";
export function abrir(id) {
  toca("abrir");
  if (id === "dono") id = vezDoDono();
  if (G.mural) mural.mostrar(null);
  G.aberto = id;
  const p = $("#painel");
  p.hidden = false;
  p.chave = null;
  p.scrollTop = 0;
  if (id === "pauta")
    api("/api/radar")
      .then((r) => {
        G.radar = r;
        pintarPainel();
      })
      .catch(queixa);
  if (id === "narracao") buscarGravacoes();
  if (id === "producao")
    api("/api/diario")
      .then((r) => {
        G.diario = r;
        pintarPainel();
      })
      .catch(() => {});
  else if (!["chefe", "pauta", "ajuda"].includes(id)) verEntrega(id);
  const x = trabalhoDe(id);
  if (x && !x.visto && x.etapa === id && ["erro", "parado"].includes(x.estado))
    api("/api/visto", { id: x.id }).catch(() => {});
  pintar();
  $("#painel h2")?.focus({ preventScroll: true });
}
export const buscarGravacoes = () =>
  api("/api/gravacoes?video=" + encodeURIComponent(G.video))
    .then((r) => {
      G.gravacoes = r;
      pintarPainel();
    })
    .catch(queixa);
export const verEntrega = (id) =>
  G.video &&
  api(`/api/entrega?video=${G.video}&etapa=${id}`)
    .then((r) => {
      G.entregas[G.video + id] = r.itens;
      pintarPainel();
    })
    .catch(() => {});
// os arquivos de uma etapa; se ainda não chegaram, busca e o painel se pinta de novo quando chegarem
export function entregue(id) {
  const k = G.video + id;
  if (!G.entregas[k] && G.video) {
    G.entregas[k] = [];
    verEntrega(id);
  }
  return G.entregas[k] || [];
}
export function fechar() {
  const id = G.aberto;
  toca("fechar");
  G.aberto = null;
  $("#painel").hidden = true;
  pintar();
  (pessoas[id] || lugares[id]?.b)?.focus();
}
export const parte = (cl, ...f) => {
  const x = f.flat(9).filter(Boolean);
  return x.length > 0 && el("section", { class: cl || null }, x);
};
export function pintarPainel() {
  const id = G.aberto;
  if (!id) return;
  const p = $("#painel"),
    tr = trabalhoDe(id),
    chave = JSON.stringify([
      id,
      G.video,
      tr,
      id === "pauta"
        ? G.radar
        : id === "narracao"
          ? G.gravacoes
          : id === "producao"
            ? [G.videos, G.diario?.length]
            : 0,
      G.dicas,
      video(),
      [id, "roteiro", "thumb", "som-proj"].map((x) => G.entregas[G.video + x]?.length),
      vivoAqui()?.id,
      vivoAqui()?.etapa,
    ]);
  if (p.chave === chave) return;
  p.chave = chave;
  const foco = document.activeElement?.dataset?.guarda,
    dentro = p.contains(document.activeElement),
    sel = foco && dentro && [document.activeElement.selectionStart, document.activeElement.selectionEnd]; // guarda o que o dono estava digitando
  const guardado = Object.fromEntries(
      [...p.querySelectorAll("[data-guarda]")].map((e) => [e.dataset.guarda, e.value]),
    ),
    marcado = p.querySelector("[name=gravacao]:checked")?.value,
    marcados = new Set([...p.querySelectorAll("[name=analisa]:checked")].map((x) => x.value)),
    abertos = new Set([...p.querySelectorAll("details[open]")].map((d) => d.dataset.nome)),
    rol = p.scrollTop;
  p.replaceChildren(
    ...(id === "ajuda"
      ? guiado.ajuda(botaoX())
      : id === "producao"
        ? producao()
        : [
            cabeca(id),
            ...(id === "chefe" ? doChefe(tr) : DONO.includes(id) ? doDono(id) : daEquipe(id, tr)),
            id !== "chefe" &&
              !DONO.includes(id) &&
              parte(
                "",
                el(
                  "details",
                  { "data-nome": "dicas" },
                  el("summary", {}, "Combinar algo que vale sempre"),
                  el(
                    "div",
                    { class: "resultado" },
                    el(
                      "p",
                      { class: "nota" },
                      "O que você escrever aqui é lembrado em todo trabalho desta pessoa.",
                    ),
                    mural.dicas(id),
                  ),
                ),
              ),
            id !== "chefe" && ficha(id),
          ]
    )
      .flat(9)
      .filter(Boolean),
  );
  for (const e of p.querySelectorAll("[data-guarda]"))
    if (guardado[e.dataset.guarda]) e.value = guardado[e.dataset.guarda];
  for (const e of p.querySelectorAll("[name=analisa]")) if (marcados.has(e.value)) e.checked = true;
  for (const [n, v] of [["gravacao", marcado]])
    if (v) for (const r of p.querySelectorAll(`[name=${n}]`)) if (r.value === v) r.checked = true;
  for (const d of p.querySelectorAll("details")) if (abertos.has(d.dataset.nome)) d.open = true;
  p.scrollTop = rol;
  if (sel) {
    const e = p.querySelector(`[data-guarda="${foco}"]`);
    e?.focus({ preventScroll: true });
    try {
      e?.setSelectionRange(...sel);
    } catch {
      /* campo sem cursor */
    }
  }
}
// quanto a IA capricha: três níveis no lugar de modelo e esforço
const CAPRICHO = {
  economico: ["Econômico", "gasta menos do seu plano", { modelo: "sonnet", esforco: "medium", ultra: false }],
  medio: ["Equilibrado", "bom para quase tudo", { modelo: "opus", esforco: "medium", ultra: false }],
  alto: ["Caprichado", "confere mais e gasta mais", { modelo: "opus", esforco: "medium", ultra: true }],
};
export const nivelDe = (c) =>
    Object.keys(CAPRICHO).find((k) => Object.entries(CAPRICHO[k][2]).every(([a, b]) => c[a] === b)) ||
    "medio",
  comNova = () => undefined;
export function pensa(chave) {
  const c = G.cerebro?.[chave];
  if (!c) return null;
  const n = nivelDe(c);
  return el(
    "details",
    { "data-nome": "pensa-" + chave, class: "pensa" },
    el("summary", {}, el("span", {}, `Capricho da IA: ${CAPRICHO[n][0].toLowerCase()}`)),
    el(
      "fieldset",
      {},
      el("legend", { class: "oculto" }, "Capricho da IA"),
      Object.entries(CAPRICHO).map(([k, [nome, diz, m]]) =>
        el(
          "label",
          { class: "opcao" },
          el("input", {
            type: "radio",
            name: "capricho-" + chave,
            checked: k === n,
            onchange: faz(async () => {
              const r = await api("/api/cerebro", { chave, ...m });
              G.cerebro = r.cerebro;
              $("#painel").chave = null;
              pintarPainel();
            }),
          }),
          el("span", {}, el("b", {}, nome), el("small", {}, diz)),
        ),
      ),
    ),
  );
}
export const botaoX = () => el("button", { class: "x", "aria-label": "Fechar painel", onclick: fechar }, "×");
function cabeca(id) {
  const [nome, , explica] = GENTE[id],
    i = IDS.indexOf(id);
  let foto;
  {
    foto = el("canvas", { width: 168, height: 168, style: "width:84px;height:84px", "aria-hidden": "true" });
    const c = foto.getContext("2d");
    c.scale(2, 2);
    c.imageSmoothingEnabled = false;
    boneco(c, DONO.includes(id) ? "dono" : id === "chefe" ? "mestre" : id, "parado", 0, 42, 80);
  }
  const volta = id === "inserts" && video()?.etapas.narracao === "feito",
    de = volta ? "encaixe" : id === "montagem" ? "inserts" : IDS[i - 1],
    para = volta ? "montagem" : id === "encaixe" ? "inserts" : IDS[i + 1],
    q = (x) => (DONO.includes(x) ? "você" : `${quemE(x)}`);
  return el(
    "section",
    { class: "topo" },
    foto,
    el(
      "div",
      {},
      el("h2", { tabIndex: -1 }, DONO.includes(id) ? `Você: ${CURTO[id].toLowerCase()}` : nome),
      id !== "chefe" &&
        el(
          "p",
          {
            class: "vizinhos",
            title: `${de && id !== "pauta" ? `Recebe de: ${q(de)}. ` : ""}${para ? `Passa para: ${q(para)}.` : ""}`,
          },
          de && id !== "pauta" && [retrato(de, 30), el("i", { "aria-hidden": "true" })],
          retrato(id, 30),
          para && [el("i", { "aria-hidden": "true" }), retrato(para, 30)],
          el(
            "span",
            { class: "oculto" },
            `${de && id !== "pauta" ? `Recebe de: ${q(de)}. ` : ""}${para ? `Passa para: ${q(para)}.` : ""}`,
          ),
        ),
    ),
    botaoX(),
    (["chefe", "pauta"].includes(id) || DONO.includes(id)) &&
      el("p", { style: "grid-column:1/-1;color:var(--tinta)" }, explica),
  );
}
function ficha(id) {
  const e = etapaDe(id),
    nomes = (v) => [
      ...new Set(
        v.map((c) =>
          c.replace(/^.*\{video\}\/(filmcraft|voz|thumbs)\/.*/, "pasta $1 do vídeo").replace(/^.*\//, ""),
        ),
      ),
    ],
    l = (n, v) => v.length > 0 && el("div", {}, el("dt", {}, n), el("dd", {}, v.join(", ")));
  return (
    e &&
    parte(
      "",
      el(
        "details",
        { "data-nome": "ficha" },
        el("summary", {}, "Os arquivos desta parte"),
        el(
          "dl",
          {},
          l("Lê antes de começar", nomes(e.le)),
          l("Entrega", nomes(e.entrega)),
          l(
            "Confere",
            e.confere.map((c) => c.replaceAll("/", " ou ")),
          ),
        ),
      ),
    )
  );
}
export const gasto = () =>
  G.modo === "claude" ? "Usa a IA e gasta do seu plano." : "É só ensaio: nada é gasto.";
