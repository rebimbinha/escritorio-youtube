// Peças que se repetem nas telas do Mestre: escolhas, campos com voz e a fala dele.

import { el, falar, toca } from "../comum.js";
import { agora, guarda, painel, r } from "./memoria.js";
import { entenderCanal } from "./entender.js";
import { vida } from "../mapa/palco.js";
import { TELAS } from "./perguntas.js";
export function escolhas(chave, lista, { reacao, classe = "", ao, livre } = {}) {
  // uma escolha por vez, em linhas simples
  const g = el("div", { class: "escolhas " + classe, role: "radiogroup" });
  let nota = null;
  const marcar = () => {
    for (const b of g.children) {
      const sim = b.dataset.v === r[chave];
      b.setAttribute("aria-checked", sim);
      b.tabIndex = sim || (!lista.some((x) => x[0] === r[chave]) && b === g.firstChild) ? 0 : -1;
    }
  };
  g.append(
    ...lista.map(([v, nome, diz, extra]) =>
      el(
        "button",
        {
          type: "button",
          role: "radio",
          "data-v": v,
          onclick: () => {
            const j = { ...(r.jeito || {}) };
            if (livre) {
              delete j[chave];
              if (nota) nota.value = "";
            }
            guarda({ [chave]: v, ...(livre ? { jeito: j } : {}) });
            toca("clique");
            marcar();
            ao?.(v);
            if (reacao?.[v]) dizer(reacao[v]);
            liberar();
          },
        },
        extra,
        el("span", {}, el("b", {}, nome), diz && el("small", {}, diz)),
      ),
    ),
  );
  g.onkeydown = (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const l = [...g.children],
      b = l[(l.indexOf(document.activeElement) + d + l.length) % l.length];
    b.focus();
    b.click();
  };
  marcar();
  if (!livre) return g;
  // ninguém fica preso às opções: dá para contar do próprio jeito, escrevendo ou falando
  nota = el("textarea", {
    rows: 2,
    maxLength: 600,
    placeholder: livre,
    "aria-label": "Conte do seu jeito",
    value: r.jeito?.[chave] || "",
    oninput: () => {
      const t = nota.value.trim(),
        j = { ...(r.jeito || {}) };
      t ? (j[chave] = t) : delete j[chave];
      const achei = t && entenderCanal(t)[chave];
      guarda({
        jeito: j,
        ...(achei
          ? { [chave]: achei }
          : t && !lista.some((x) => x[0] === r[chave])
            ? { [chave]: VISUAIS.includes(chave) ? lista[0][0] : "meu" }
            : !t && r[chave] === "meu"
              ? { [chave]: "" }
              : {}),
      });
      marcar();
      if (achei) ao?.(achei);
      liberar();
    },
  });
  return [
    g,
    el(
      "details",
      { class: "do-meu-jeito", open: !!r.jeito?.[chave] },
      el(
        "summary",
        {},
        VISUAIS.includes(chave) ? "Quero explicar melhor" : "Nenhuma dessas? Conte do seu jeito",
      ),
      comVoz(nota),
    ),
  ];
}
// em cada elemento do vídeo, um lugar para a pessoa explicar o que quer, com as palavras dela
export const espaco = (chave, rotulo, dica) => {
  const e = el("textarea", {
    rows: 2,
    maxLength: 800,
    placeholder: dica,
    value: r.jeito?.[chave] || "",
    "aria-label": rotulo,
    oninput: () => {
      const j = { ...(r.jeito || {}) },
        t = e.value.trim();
      t ? (j[chave] = t) : delete j[chave];
      guarda({ jeito: j });
      liberar();
    },
  });
  return el("div", { class: "campo espaco" }, el("label", {}, rotulo), comVoz(e));
};
export const VISUAIS = ["ritmo", "cartela", "capa"],
  comVoz = (e, p) => el("div", { class: "com-voz" }, e, falar(e, p));
export function campo(chave, { rotulo, dica, linhas = 1, max = 200, ao, voz }) {
  if (voz) linhas = Math.max(2, linhas);
  const e = el(linhas > 1 ? "textarea" : "input", {
    placeholder: dica || "",
    maxLength: max,
    value: r[chave] || "",
    ...(linhas > 1 ? { rows: linhas } : { type: "text", autocomplete: "off" }),
    oninput: () => {
      guarda({ [chave]: e.value });
      ao?.(e.value);
      liberar();
    },
  });
  return voz
    ? el("div", { class: "campo" }, el("label", {}, rotulo), comVoz(e))
    : el("label", { class: "campo" }, el("span", {}, rotulo), e);
}
export const dizer = (t) => {
  const f = painel.querySelector(".fala");
  if (!f) return;
  f.textContent = t;
  f.classList.remove("nova");
  void f.offsetWidth;
  f.classList.add("nova");
  vida.gesto("mestre", "acenando", 0.9);
};
export const pronto = () => {
  const f = TELAS[agora.passo].pronto;
  return f ? f() : null;
}; // devolve o que falta, ou nada
export const liberar = () => {
  const b = painel.querySelector(".segue"),
    n = painel.querySelector(".falta"),
    f = pronto();
  if (!b) return;
  b.setAttribute("aria-disabled", !!f);
  if (!f) n.textContent = "";
};
