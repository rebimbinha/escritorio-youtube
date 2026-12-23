// A aula: um filminho em que cada elemento do vídeo liga e desliga.

import { GENTE, el, toca } from "../comum.js";
import { CHAVES, criarFilme } from "./filme.js";
import { cor, guarda, limpar, link, r, txt } from "./memoria.js";
import { calmo } from "../mapa/palco.js";
import { dizer, espaco } from "./pecas.js";
const AULA = {
  apoio: "Ex.: quero fotos antigas e mapas",
  cortes: "Ex.: cortes secos, mas com um respiro nas partes tristes",
  camera: "Ex.: um zoom bem devagar quando eu contar algo sério",
  motion: "Ex.: nome das pessoas em etiqueta, sem brilho",
  vfx: "Ex.: só na virada, para não cansar",
  som: "Ex.: música quase sumindo quando eu falo",
  legenda: "Ex.: legenda grande, duas palavras por vez",
};
export function aula() {
  const lig = {},
    legenda = el("p", { class: "narracao", "aria-live": "off" }),
    info = el("p", { class: "explica", role: "status" }),
    filme = criarFilme({
      cor: cor(),
      calmo: () => calmo.matches,
      aoFalar: (t, silencio) => {
        legenda.textContent = t ? `Voz: “${t}”` : silencio ? "Voz: … (silêncio)" : "";
      },
    });
  limpar.push(() => filme.parar());
  const seg = () => `${Math.round(filme.total())} segundos`,
    play = el("button", {
      type: "button",
      class: "tocar",
      onclick: () => {
        filme.andando() ? filme.parar() : filme.tocar();
        bot();
      },
    }),
    bot = () => (play.textContent = filme.andando() ? "Pausar" : "Assistir"),
    cs = el("div", { class: "chaves", role: "group", "aria-label": "Temperos do vídeo" });
  const jeitoDe = el("div"),
    explica = (k) => {
      jeitoDe.replaceChildren(
        el(
          "details",
          { open: !!r.jeito?.["aula-" + k.id] },
          el("summary", {}, "Já sei como eu quero isso"),
          espaco(
            "aula-" + k.id,
            `Como você quer ${k.nome.toLowerCase()} no seu vídeo?`,
            AULA[k.id] || "Conte do seu jeito",
          ),
        ),
      );
      info.replaceChildren(
        el("b", {}, k.nome),
        ` (${k.apelido}). ${k.diz} `,
        el("span", {}, `Quem cuida: ${GENTE[k.quem][0]}.`),
      );
    };
  const muda = (k, b) => {
      lig[k.id] = !lig[k.id];
      b.setAttribute("aria-pressed", !!lig[k.id]);
      filme.ligar({ ...lig });
      toca("clique");
      explica(k);
      filme.irPara({ apoio: 0, cortes: 0, camera: 1, motion: 0, vfx: 2, som: 1, legenda: 0 }[k.id]);
      if (lig[k.id]) {
        filme.tocar();
        if (Object.values(lig).filter(Boolean).length === CHAVES.length)
          dizer("Agora sim! Você acabou de montar um vídeo.");
      }
      bot();
      tam.textContent = seg();
      const v = new Set(r.vistos || []);
      v.add(k.id);
      guarda({ vistos: [...v] });
      tudo.textContent = cheio() ? "Desligar tudo" : "Ligar tudo";
    },
    cheio = () => CHAVES.every((k) => lig[k.id]);
  cs.append(
    ...CHAVES.map((k) =>
      el(
        "button",
        { type: "button", "aria-pressed": false, onclick: (e) => muda(k, e.currentTarget) },
        k.nome,
      ),
    ),
  );
  const tam = el("span", { class: "nota" }),
    tudo = link("Ligar tudo", () => {
      const n = !cheio();
      for (const k of CHAVES) lig[k.id] = n;
      [...cs.children].forEach((b) => b.setAttribute("aria-pressed", n));
      filme.ligar({ ...lig });
      filme.irPara(0);
      n ? filme.tocar() : filme.parar();
      bot();
      tam.textContent = seg();
      tudo.textContent = n ? "Desligar tudo" : "Ligar tudo";
      info.textContent = n
        ? "Este é o vídeo pronto. Compare com ele sem nada."
        : "Este é o vídeo cru: alguém falando, com os silêncios no meio.";
    });
  info.textContent =
    "Este é o vídeo cru: alguém falando, com os silêncios no meio. Assista uma vez e depois ligue o primeiro botão.";
  filme.aoAcabar = bot;
  queueMicrotask(() => {
    filme.ligar({});
    tam.textContent = seg();
    bot();
  });
  return [
    filme.tela,
    el("div", { class: "comandos" }, play, tam, legenda),
    cs,
    info,
    jeitoDe,
    tudo,
    r.nivel === "nunca" &&
      txt("Não precisa decorar os nomes. Cada um deles tem alguém na equipe que cuida.", "nota"),
  ];
}
