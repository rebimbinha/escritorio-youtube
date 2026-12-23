// O cartão que aparece quando alguém termina: o que ficou pronto e para quem foi.

import { $, DONO, G, GENTE, el, quemE } from "../comum.js";
import { mural } from "../telas.js";
import { retrato } from "./topo.js";
import { urlDe } from "./entregas.js";
let somem = null;
export function cartao(de, para) {
  const cx = $("#entrega"),
    f = mural.feitoPor(de),
    itens = (f?.fez || []).slice(0, 2),
    fotos = (f?.arquivos || []).filter((a) => a.tipo === "imagem").slice(0, 2);
  if (G.mural || [de, para].includes(G.aberto) || !GENTE[de] || de === "chefe") return;
  const fecha = () => {
      cx.hidden = true;
      clearTimeout(somem);
    },
    conta = () => {
      clearTimeout(somem);
      somem = setTimeout(fecha, 14000);
    };
  cx.replaceChildren(
    el(
      "div",
      { class: "passa" },
      retrato(de, 48),
      para && el("i", { "aria-hidden": "true" }),
      para && retrato(para, para === "chefe" ? 40 : 48),
    ),
    el(
      "div",
      {},
      el(
        "b",
        {},
        para && para !== "chefe"
          ? `${GENTE[de][0]} passou para ${DONO.includes(para) ? "você" : `${quemE(para)}`}`
          : `${GENTE[de][0]} terminou`,
      ),
      itens.length > 0 &&
        el(
          "ul",
          { class: "checados" },
          itens.map((x) => el("li", {}, x.length > 80 ? x.slice(0, 78).replace(/\s\S*$/, "") + "…" : x)),
        ),
      fotos.length > 0 &&
        el(
          "span",
          { class: "minis" },
          fotos.map((a) => el("img", { src: urlDe(a), alt: "" })),
        ),
      el(
        "button",
        {
          class: "link",
          onclick: () => {
            fecha();
            mural.mostrar("video", de);
          },
        },
        "Ver o que ficou pronto",
      ),
    ),
    el("button", { class: "x", "aria-label": "Dispensar", onclick: fecha }, "×"),
  );
  cx.hidden = false;
  cx.onpointerenter = () => clearTimeout(somem);
  cx.onpointerleave = conta;
  conta();
}
