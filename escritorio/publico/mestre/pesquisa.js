// O Mestre pesquisa caminhos para o canal. Mesmo caminho no ensaio e no trabalho de verdade.

import { api, el, faz, recado, toca } from "../comum.js";
import { agora, guarda, link, r, txt } from "./memoria.js";
import { dizer } from "./pecas.js";
import { CONTA, NOMES, lido } from "./conversa-livre.js";
let achou = null,
  buscando = null;
export function pesquisa() {
  const cx = el("section", { class: "pesquisa" }),
    usa = (c) => {
      const igual = r.caminho?.nome === c.nome;
      guarda({ caminho: igual ? null : { nome: c.nome, porque: c.porque, exemplo: c.exemplo || "" } });
      toca("clique");
      if (!igual) dizer("Boa escolha! Vou guiar a equipe por aí.");
      pintaP();
    };
  const pintaP = () => {
    const d = achou || r.pesquisa;
    cx.replaceChildren(
      ...(buscando
        ? [
            el("h3", {}, "Pesquisando…"),
            txt(
              "Estou olhando o que já existe sobre isso e o que falta. Pode continuar: eu guardo o resultado aqui.",
              "nota",
            ),
            el("div", { class: "pensando", "aria-hidden": "true" }, el("i"), el("i"), el("i")),
          ]
        : d
          ? [
              el("h3", {}, "Caminhos para o seu canal"),
              txt(d.resumo || ""),
              el(
                "div",
                { class: "escolhas" },
                (d.caminhos || []).slice(0, 4).map((c) =>
                  el(
                    "button",
                    {
                      type: "button",
                      role: "checkbox",
                      "aria-checked": r.caminho?.nome === c.nome,
                      onclick: () => usa(c),
                    },
                    el(
                      "span",
                      {},
                      el("b", {}, c.nome),
                      el("small", {}, c.porque),
                      c.exemplo && el("small", {}, `Primeiro vídeo: “${c.exemplo}”`),
                    ),
                  ),
                ),
              ),
              (d.canais || []).length > 0 &&
                el(
                  "p",
                  {},
                  "Vale assistir: ",
                  d.canais
                    .slice(0, 4)
                    .flatMap((c, i) => [
                      i ? ", " : "",
                      /^https:\/\/(www\.)?youtube\.com\//.test(c.link || "")
                        ? el("a", { href: c.link, target: "_blank", rel: "noopener noreferrer" }, c.nome)
                        : c.nome,
                    ]),
                ),
              d.cuidado && txt(d.cuidado, "nota"),
              link("Pesquisar de novo", faz(busca)),
            ]
          : [
              el("h3", {}, "Quer que eu pesquise por você?"),
              txt("Eu vejo como outros canais tratam esse assunto e volto com três caminhos possíveis."),
              el("button", { type: "button", class: "leve", onclick: faz(busca) }, "Pesquisar caminhos"),
              txt(
                agora.ensaio
                  ? "No ensaio eu não entro na internet: os caminhos saem só do que você contou."
                  : "Usa a IA, pesquisa na internet e gasta do seu plano.",
                "nota",
              ),
            ]
      )
        .flat()
        .filter(Boolean),
    );
  };
  async function busca() {
    const { id } = await api("/api/mestre-pesquisa", {
      texto: [
        r.conversa,
        `Assunto: ${r.tema}`,
        ...CONTA.slice(1)
          .filter((k) => lido(k))
          .map((k) => `${NOMES[k]}: ${lido(k)}`),
      ]
        .filter(Boolean)
        .join("\n"),
    });
    buscando = id;
    toca("passar");
    pintaP();
    (async () => {
      try {
        for (;;) {
          await new Promise((k) => setTimeout(k, 900));
          const { trabalhos } = await api("/api/estado"),
            t = trabalhos.find((x) => x.id === id);
          if (!t) throw new Error("A pesquisa parou no meio. Tente de novo.");
          if (["trabalhando", "permissao"].includes(t.estado)) continue;
          const m = /```json\s*([\s\S]+?)```/.exec(t.resultado || ""),
            j = m && JSON.parse(m[1]);
          if (!j?.caminhos?.length)
            throw new Error(
              t.estado === "erro"
                ? "A pesquisa não deu certo. Dá para seguir sem ela."
                : "Não consegui ler a pesquisa. Tente de novo.",
            );
          achou = j;
          guarda({ pesquisa: j });
          toca("pronto");
          dizer("Achei três caminhos. Olha só.");
          break;
        }
      } catch (e) {
        recado(e.message);
        toca("erro");
      } finally {
        buscando = null;
        if (cx.isConnected) pintaP();
      }
    })();
  }
  pintaP();
  return cx;
}
