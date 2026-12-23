// Os programas que a equipe usa e quem faz o quê.

import { agora, guarda, painel, r, txt } from "./memoria.js";
import { GENTE, api, el, recado, toca } from "../comum.js";
import { dizer, liberar } from "./pecas.js";
import { calmo } from "../mapa/palco.js";
import { naEquipe } from "./mestre.js";
import { listaDeProgramas } from "../paineis/programas.js";
export function ensaioFala() {
  return agora.ensaio
    ? "No ensaio eu só finjo instalar. Nada muda no seu computador."
    : "Vou conferir o que já existe no seu computador.";
}

export let ferr = null;
export const esquecerFerramentas = () => {
  ferr = null; // a lista muda com a IA escolhida
};
export function ferramentas() {
  if (!agora.ensaio)
    return [
      txt("São os programas que a equipe usa. Você não precisa aprender nenhum deles agora."),
      listaDeProgramas(),
      txt("Pode seguir enquanto instala. A lista fica guardada no menu Mais.", "nota"),
    ];
  const ul = el("ul", { class: "caixas-de-ferramenta" }),
    bt = el("button", { type: "button", class: "forte" }, "Preparar tudo"),
    pinta = () => {
      ul.replaceChildren(
        ...ferr.map((f) =>
          el(
            "li",
            { class: f.indo ? "indo" : f.tem ? "tem" : "" },
            el("i", { "aria-hidden": "true" }),
            el("span", {}, el("b", {}, f.papel), el("small", {}, el("strong", {}, f.nome + ". "), f.faz)),
            el("em", {}, f.indo ? "preparando…" : f.tem ? "pronto" : ""),
          ),
        ),
      );
      bt.hidden = ferr.every((f) => f.tem);
      liberar();
    };
  if (ferr) queueMicrotask(pinta);
  else
    api("/api/ferramentas")
      .then((x) => {
        const ja = new Set(r.ferramentas || []);
        ferr = x.itens.map((f) => ({ ...f, tem: f.tem || ja.has(f.id) }));
        pinta();
      })
      .catch((e) => recado(e.message));
  bt.onclick = async () => {
    bt.disabled = true;
    painel.querySelector(".falta")?.replaceChildren();
    for (const f of ferr) {
      if (f.tem) continue;
      f.indo = true;
      pinta();
      await new Promise((k) => setTimeout(k, calmo.matches ? 100 : 650));
      f.indo = false;
      f.tem = true;
      toca("moeda", 0.3);
      pinta();
    }
    guarda({ ferramentas: ferr.map((f) => f.id) });
    dizer("Bancada pronta! Tudo no lugar.");
    painel.querySelector(".segue")?.focus();
  };
  return [
    txt("São os programas que a equipe usa. Você não precisa aprender nenhum deles agora."),
    ul,
    bt,
    txt("Na versão de verdade, cada um vem do site oficial e eu peço o seu ok antes de instalar.", "nota"),
  ];
}
export const elenco = () =>
  [
    "pauta",
    "inserts",
    "roteiro",
    "grava",
    "encaixe",
    "montagem",
    "motion",
    "personagem",
    "som",
    "thumb",
    "publica",
    "depois",
  ]
    .filter(naEquipe)
    .map((id) =>
      id === "grava"
        ? ["voce", "Você", "grava a voz"]
        : id === "publica"
          ? ["voce", "Você", "assiste, aprova e publica"]
          : [id, GENTE[id][0], GENTE[id][1]],
    );
