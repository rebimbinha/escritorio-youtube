// A barra de cima: o vídeo aberto, o andamento de cada pessoa, os outros vídeos e os avisos.

import {
  $,
  CURTO,
  DIZ,
  DONO,
  G,
  GENTE,
  IDS,
  VIVOS,
  api,
  el,
  faz,
  recado,
  toca,
  video,
  vivoAqui,
} from "../comum.js";
import { rosto } from "../mapa/desenho.js";
import { abrir } from "./painel.js";
import { foco, pessoas } from "../mapa/palco.js";
import { mural } from "../telas.js";
import { atualizar, trocar } from "../ciclo.js";
export function retrato(id, q) {
  // o rosto de cada um, recortado do próprio boneco
  const c = el("canvas", {
    width: q * 2,
    height: q * 2,
    style: `width:${q}px;height:${q}px`,
    class: "rosto",
    "aria-hidden": "true",
  });
  rosto(
    c.getContext("2d"),
    DONO.includes(id) || id === "voce"
      ? "dono"
      : ["chefe", "todos"].includes(id) || !(GENTE[id] || /^(mestre|dono\d?)$/.test(id))
        ? "mestre"
        : id,
    q * 2,
  );
  return c;
}
export function pintarTopo() {
  const v = video(),
    vivo = vivoAqui();
  if (!v) return;
  const chave = JSON.stringify([v.id, v.titulo, v.etapas, vivo?.etapa, G.modo]);
  if ($("#trilho").chave === chave) return;
  $("#trilho").chave = chave;
  $("#video").replaceChildren(
    v.titulo,
    el(
      "small",
      {},
      [
        v.emProducao ? "em produção" : v.publicado ? "publicado" : "na fila",
        G.formatos.find((f) => f.id === v.formato)?.nome,
      ]
        .filter(Boolean)
        .join(" · "),
    ),
  );
  $("#video").onclick = () => abrir("producao");
  const olha = (i) => {
      const q = i && (DONO.includes(i) ? "dono" : i);
      if (foco.id) pessoas[foco.id]?.classList.remove("olhado");
      foco.id = q || null;
      if (q) pessoas[q]?.classList.add("olhado");
    },
    procura = (i) => ({
      onpointerenter: () => olha(i),
      onpointerleave: () => olha(null),
      onfocus: (e) => {
        if (e.currentTarget.matches(":focus-visible")) olha(i);
      },
      onblur: () => olha(null),
    });
  $("#trilho").replaceChildren(
    ...IDS.map((i) =>
      el(
        "li",
        { class: `f-${v.etapas[i]}${DONO.includes(i) ? " seu" : ""}${vivo?.etapa === i ? " vivo" : ""}` },
        el(
          "button",
          {
            ...procura(i),
            onclick: () => {
              olha(null);
              mural.mostrar(null);
              abrir(i);
            },
            title: `${DONO.includes(i) ? "Você" : GENTE[i][0]}, ${CURTO[i].toLowerCase()}: ${DIZ[v.etapas[i]]}. Passe o mouse para achar no escritório.`,
            "aria-current": v.atual === i ? "step" : null,
          },
          el("i", {}, retrato(i, 40)),
          el("b", {}, DONO.includes(i) ? "Você" : GENTE[i][0]),
          el("small", {}, CURTO[i]),
        ),
      ),
    ),
  );
}
export function pintarOutros() {
  // outros vídeos andando ao mesmo tempo: um clique troca o escritório para ele
  const ativos = G.videos.filter(
      (v) =>
        v.id !== G.video &&
        !v.publicado &&
        (v.emProducao ||
          G.trabalhos.some(
            (t) => t.video === v.id && (VIVOS.includes(t.estado) || (!t.visto && t.estado === "pergunta")),
          )),
    ),
    novo = G.trabalhos.find((t) => !t.video && !t.raia && t.resumo && VIVOS.includes(t.estado));
  const chave = JSON.stringify([
    ativos.map((v) => [v.id, G.trabalhos.find((t) => t.video === v.id)?.estado]),
    novo?.id,
  ]);
  if ($("#outros").chave === chave) return;
  $("#outros").chave = chave;
  $("#outros").replaceChildren(
    ...ativos.slice(0, 2).map((v) => {
      const t = G.trabalhos.find((x) => x.video === v.id),
        st =
          t && VIVOS.includes(t.estado)
            ? t.estado === "permissao"
              ? "espera"
              : "anda"
            : t && !t.visto
              ? "espera"
              : "";
      return el(
        "button",
        {
          class: st,
          title: `Ir para o outro vídeo: ${v.titulo}`,
          onclick: () => {
            toca("passar");
            trocar(v.id);
          },
        },
        el("i"),
        v.titulo.length > 26 ? v.titulo.slice(0, 25) + "…" : v.titulo,
      );
    }),
    ...(novo
      ? [el("button", { class: "anda", onclick: () => abrir("pauta") }, el("i"), "Abrindo vídeo novo")]
      : []),
  );
}
addEventListener("sem-conta", () => pintarAviso());
export function pintarAviso() {
  const d = $("#aviso-topo");
  d.hidden = G.login !== false;
  if (!d.hidden && !d.firstChild)
    d.append(
      "Falta entrar na conta da IA. Sem ela, a equipe não consegue trabalhar.",
      el(
        "button",
        {
          class: "link",
          onclick: faz(async () => {
            await api("/api/entrar", {});
            recado("Abri a janela da IA. Entre na sua conta por lá e volte aqui.");
          }),
        },
        "Entrar",
      ),
      el(
        "button",
        {
          class: "link",
          onclick: faz(async () => {
            await atualizar();
          }),
        },
        "Já entrei",
      ),
    );
}
