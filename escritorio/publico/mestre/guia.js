// O estilo do canal, em uma página só, com tudo que dá para mudar.

import { cor, link, marca, r, txt } from "./memoria.js";
import { doTipo } from "./referencias.js";
import { el } from "../comum.js";
import { criarCartela } from "./filme.js";
import { calmo } from "../mapa/palco.js";
import { ir } from "./mestre.js";
import { campo } from "./pecas.js";
export function guia() {
  const tem = (k, m) => r.jeito?.[k] || m[r[k]] || "ainda não decidido",
    n = (t) => doTipo(t).length,
    can = (r.canais || []).filter((c) => c.link).length;
  const itens = [
    ["Assunto", r.tema || "ainda não decidido", "tema"],
    r.caminho?.nome && ["Caminho", r.caminho.nome, "entendi"],
    [
      "Quem assiste",
      tem("publico", {
        fas: "quem já gosta do assunto",
        novos: "quem está começando",
        todos: "qualquer pessoa curiosa",
      }),
      "publico",
    ],
    [
      "Você aparece",
      tem("aparecer", {
        voz: "só com a voz",
        rosto: "com o rosto e a voz",
        personagem: "com um personagem",
      }),
      "aparecer",
    ],
    [
      "Tamanho",
      tem("tamanho", { curto: "até 1 minuto", medio: "de 5 a 8 minutos", longo: "de 10 a 20 minutos" }),
      "tamanho",
    ],
    [
      "Jeito de falar",
      tem("tom", { amigo: "conversa de amigo", direto: "direto ao ponto", suspense: "com suspense" }),
      "tom",
    ],
    ["Ritmo", tem("ritmo", { calmo: "calmo", medio: "equilibrado", rapido: "acelerado" }), "ritmo"],
    [
      "Letras",
      tem("cartela", { limpa: "limpas", papel: "recorte de papel", impacto: "grandes, de impacto" }),
      "cartela",
    ],
    [
      "Capas",
      tem("capa", { grande: "uma coisa bem grande", dupla: "dois lados", misterio: "mistério" }),
      "capa",
    ],
    [
      "Referências",
      [
        can && `${can} ${can > 1 ? "canais" : "canal"}`,
        n("capa") && `${n("capa")} ${n("capa") > 1 ? "capas" : "capa"}`,
        n("movimento") && `${n("movimento")} de letras e efeitos`,
        n("som") && `${n("som")} de som`,
      ]
        .filter(Boolean)
        .join(", ") || "nenhuma ainda",
      "canais",
    ],
    r.estudo && [
      "Edição",
      `aprendida com ${r.estudo.exemplo ? "um exemplo" : (r.canais || []).map((c) => c.nome).join(", ")}`,
      "estudo",
    ],
  ].filter(Boolean);
  return [
    el("div", { class: "cartaz" }, criarCartela(r.cartela || "limpa", marca(), cor(), calmo.matches)),
    el(
      "dl",
      { class: "resumo" },
      itens.map(([a, b, p]) =>
        el(
          "div",
          {},
          el("dt", {}, a),
          el("dd", {}, b),
          link("Mudar", () => ir(p, "guia"), { "aria-label": `Mudar: ${a}` }),
        ),
      ),
    ),
    campo("notas", {
      rotulo: "Mais alguma coisa que a equipe precise saber?",
      dica: "Ex.: nunca use palavrão. Gosto de terminar com uma pergunta.",
      linhas: 2,
      max: 1000,
      voz: true,
    }),
    el(
      "details",
      {},
      el("summary", {}, "Juntar capas, letras e sons de que eu gosto"),
      txt("Não é obrigatório. Serve para mostrar um detalhe que os canais não têm."),
      el(
        "div",
        { class: "linha" },
        link("Capas", () => ir("capas", "guia")),
        link("Letras e efeitos", () => ir("movimento", "guia")),
        link("Sons", () => ir("sons", "guia")),
      ),
    ),
    txt(
      "Isto vira um arquivo chamado estilo.md, na pasta do seu canal. A equipe lê antes de cada trabalho, e você muda quando quiser.",
      "nota",
    ),
  ];
}
