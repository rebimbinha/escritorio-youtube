// A escolha do primeiro vídeo.

import { api, el, recado, toca } from "../comum.js";
import { comVoz, liberar } from "./pecas.js";
import { r } from "./memoria.js";
export let escolhido = null,
  opcoes = null;
export function primeiro() {
  const g = el("div", { class: "escolhas", role: "radiogroup" }),
    meu = el("textarea", {
      rows: 1,
      maxLength: 100,
      placeholder: "Ex.: por que os gatos ronronam",
      oninput: () => {
        escolhido = meu.value.trim() ? { titulo: meu.value.trim(), resumo: "" } : null;
        marca2();
      },
    }),
    marca2 = () => {
      for (const b of g.children) b.setAttribute("aria-checked", b.dataset.v === escolhido?.titulo);
      liberar();
    };
  const pinta = () => {
    g.replaceChildren(
      ...[
        { ...opcoes.treino, treino: true },
        ...[r.caminho, ...(r.pesquisa?.caminhos || [])]
          .filter((c, i, l) => c?.exemplo && l.findIndex((x) => x?.exemplo === c.exemplo) === i)
          .map((c) => ({ titulo: c.exemplo, resumo: `Do caminho “${c.nome}”.` })),
        ...(r.temaId === "outro" ? [] : opcoes.ideias),
      ]
        .slice(0, 5)
        .map((x) =>
          el(
            "button",
            {
              type: "button",
              role: "radio",
              "data-v": x.titulo,
              onclick: () => {
                escolhido = x;
                meu.value = "";
                toca("clique");
                marca2();
              },
            },
            el(
              "span",
              {},
              el("b", {}, x.titulo),
              x.treino && el("em", {}, "bom para começar"),
              el("small", {}, x.resumo),
            ),
          ),
        ),
    );
    if (!escolhido) escolhido = opcoes.treino;
    marca2();
  };
  api("/api/ideias?tema=" + (r.temaId || "outro"))
    .then((x) => {
      opcoes = x;
      pinta();
    })
    .catch((e) => recado(e.message));
  return [g, el("div", { class: "campo" }, el("label", {}, "Ou conte o seu"), comVoz(meu))];
}
