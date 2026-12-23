// O quadro com todos os vídeos.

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
  quando,
  quemE,
  relogio,
  video,
  vivoAqui,
} from "../comum.js";
import { abrir, botaoX, parte, pintarPainel } from "./painel.js";
import { trocar } from "../ciclo.js";
import { mural } from "../telas.js";
export const projeto = () => {
  const c = G.video + "som-proj";
  G.entregas[c] = [];
  api(`/api/entrega?video=${G.video}&etapa=montagem`)
    .then((r) => {
      G.entregas[c] = r.itens.slice(0, 1);
      $("#painel").chave = null;
      pintarPainel();
    })
    .catch(() => {});
  return [];
};
const fita = (v) =>
  el(
    "span",
    { class: "fita", "aria-hidden": "true" },
    IDS.map((i) => el("i", { class: "f-" + v.etapas[i] })),
  );
export function producao() {
  const v = video(),
    vivo = vivoAqui(),
    grupo = (n, g) => {
      const vs = G.videos.filter((x) => x.grupo === g);
      return (
        vs.length > 0 &&
        parte(
          "",
          el("h3", {}, n),
          el(
            "ul",
            { class: "lista" },
            vs.map((x) =>
              el(
                "li",
                {},
                el(
                  "button",
                  {
                    "aria-current": x.id === G.video,
                    onclick: () => {
                      trocar(x.id);
                      $("#painel").scrollTop = 0;
                    },
                  },
                  el("b", {}, x.titulo),
                  el(
                    "small",
                    {},
                    x.publicado
                      ? `no ar (${x.publicado})`
                      : x.atual
                        ? `${x.etapas[x.atual] === "aguardando" ? "falta seu ok em" : "agora em"} ${CURTO[x.atual].toLowerCase()}`
                        : "pronto",
                  ),
                  !x.publicado && fita(x),
                ),
              ),
            ),
          ),
        )
      );
    };
  const feitas = v && IDS.filter((i) => v.etapas[i] === "feito").length,
    parada =
      v &&
      !v.publicado &&
      IDS.slice(IDS.indexOf(v.atual)).find(
        (i) => DONO.includes(i) || (etapaDe(i)?.aprovacao && i !== "encaixe"),
      );
  return [
    el(
      "section",
      { class: "topo", style: "grid-template-columns:minmax(0,1fr) auto" },
      el("h2", { tabIndex: -1 }, "Seus vídeos"),
      botaoX(),
    ),
    v &&
      parte(
        "solto",
        el("h3", { style: "font-family:inherit;font-weight:700;font-size:20px" }, v.titulo),
        el(
          "dl",
          {},
          [
            [
              "Andamento",
              v.publicado ? `no ar (${v.publicado})` : `${feitas} de ${IDS.length} etapas feitas`,
            ],
            [
              "Agora",
              vivo
                ? `${GENTE[vivo.etapa][0]} trabalhando há ${relogio(Date.now() - vivo.inicio)}`
                : v.atual &&
                  (v.etapas[v.atual] === "aguardando"
                    ? `falta o seu ok em ${CURTO[v.atual].toLowerCase()}`
                    : DONO.includes(v.atual)
                      ? `é a sua vez: ${CURTO[v.atual].toLowerCase()}`
                      : `esperando você chamar ${quemE(v.atual)}`),
            ],
            [
              "Sua próxima parte",
              parada &&
                (DONO.includes(parada)
                  ? CURTO[parada].toLowerCase()
                  : `conferir: ${CURTO[parada].toLowerCase()}`),
            ],
          ]
            .filter(([, x]) => x)
            .map(([a, b]) => el("div", {}, el("dt", {}, a), el("dd", {}, b))),
        ),
        v.atual &&
          el(
            "button",
            { class: "leve", style: "justify-self:start", onclick: () => abrir(vivo?.etapa || v.atual) },
            vivo ? "Acompanhar" : "Continuar",
          ),
        el(
          "button",
          { class: "link", style: "justify-self:start", onclick: () => mural.mostrar("video") },
          "Ver o que cada um fez",
        ),
      ),
    grupo("Fazendo agora", "producao"),
    grupo("Na fila", "fila"),
    grupo("No ar", "publicado"),
    parte(
      "",
      el(
        "button",
        { class: "leve", style: "justify-self:start", onclick: () => abrir("pauta") },
        "Começar outro vídeo",
      ),
    ),
    parte(
      "",
      el(
        "details",
        { "data-nome": "diario" },
        el("summary", {}, "Histórico"),
        G.diario?.length
          ? el(
              "ul",
              { class: "diario" },
              G.diario
                .slice(0, 50)
                .map((x) =>
                  el(
                    "li",
                    {},
                    `${quando(new Date(x.quando))}: ${GENTE[x.etapa]?.[0] || "Escritório"} ${x.o_que}`,
                  ),
                ),
            )
          : el("p", { class: "nota" }, "Ainda não aconteceu nada por aqui."),
      ),
    ),
  ];
}
