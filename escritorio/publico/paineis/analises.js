// A mesa do Analista: escolher o que olhar e ler o resultado.

import { $, G, VIVOS, api, el, faz, toca } from "../comum.js";
import { campo } from "./conversa.js";
import { gasto, parte, pensa, pintarPainel } from "./painel.js";
import { mural } from "../telas.js";
let olhar = "canal";
export function analises() {
  // o Analista também olha o canal inteiro, numa conversa só dele
  const pub = G.videos.filter((v) => v.publicado),
    vivo = G.trabalhos.some((t) => t.raia === "canal" && VIVOS.includes(t.estado));
  if (vivo) return [];
  const link = campo({
    rotulo: "Ou cole links do YouTube",
    guarda: "links",
    dica: "https://youtu.be/…",
    linhas: 1,
  });
  const tipo = (k, n, d) =>
    el(
      "label",
      { class: "opcao" },
      el("input", {
        type: "radio",
        name: "olhar",
        checked: olhar === k,
        onchange: () => {
          olhar = k;
          $("#painel").chave = null;
          pintarPainel();
        },
      }),
      el("span", {}, el("b", {}, n), el("small", {}, d)),
    );
  return [
    parte(
      "",
      el("h3", {}, "O que você quer olhar?"),
      el(
        "fieldset",
        {},
        el("legend", { class: "oculto" }, "O que analisar"),
        tipo("canal", "O canal inteiro", "O que está funcionando, o que não está e o que mudar."),
        tipo("videos", "Alguns vídeos", "Um só ou vários, para comparar."),
      ),
      olhar === "videos" && [
        el(
          "div",
          { class: "gravacoes" },
          pub.map((v) =>
            el(
              "label",
              { class: "opcao" },
              el("input", { type: "checkbox", name: "analisa", value: v.id, checked: v.id === G.video }),
              el("span", {}, el("b", {}, v.titulo), el("small", {}, `no ar (${v.publicado})`)),
            ),
          ),
        ),
        link,
      ],
      campo({
        rotulo: "O que você quer descobrir?",
        guarda: "pergunta",
        dica: "Ex.: por que pouca gente clicou no último?",
      }),
      el(
        "div",
        { class: "linha" },
        el(
          "button",
          {
            class: "forte",
            onclick: faz(async () => {
              const videos = [...document.querySelectorAll("[name=analisa]:checked")].map((x) => x.value),
                links = $("[data-guarda=links]")?.value;
              await api("/api/analisar", {
                canal: olhar === "canal",
                videos: olhar === "canal" ? [] : videos,
                links: olhar === "canal" ? "" : links,
                recado: $("[data-guarda=pergunta]")?.value,
              });
              for (const c of ["links", "pergunta"]) {
                const e = $(`[data-guarda=${c}]`);
                if (e) e.value = "";
              }
              toca("passar");
            }),
          },
          "Analisar",
        ),
        el("button", { class: "link", onclick: () => mural.mostrar("canal") }, "Ver análises antigas"),
      ),
      el("p", { class: "nota" }, `A resposta fica guardada em Números. ${gasto()}`),
      pensa("canal"),
    ),
  ];
}
