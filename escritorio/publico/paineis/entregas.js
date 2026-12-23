// O que ficou pronto: imagens, vídeos e textos, para ver aqui ou abrir no programa.

import { $, G, SENHA, api, el, faz, negrito, peso, quando, toca } from "../comum.js";
export const urlDe = (a, v = G.video) =>
  `/api/arquivo?${v ? `video=${encodeURIComponent(v)}&` : ""}f=${encodeURIComponent(a.onde)}&s=${SENHA}`;
export const CHAMO = {
  "roteiro.txt": "O roteiro",
  "imagens.md": "A lista de imagens",
  "titulos.md": "Os títulos",
  "descricao.txt": "O rascunho da descrição",
  "pauta.md": "O assunto escolhido",
  "voz-e-roteiro.md": "O que mudou na sua fala",
  "projeto.md": "Como o vídeo está montado",
  "animacoes.md": "As animações",
  "som.md": "Os sons",
  "personagem.md": "O personagem",
  "aprendizados.md": "O que aprendemos",
};
const TIPO = { imagem: "imagem", video: "vídeo", som: "áudio", texto: "texto", projeto: "projeto" };
export function galeria(itens, v) {
  const fotos = itens.filter((a) => a.tipo === "imagem"),
    resto = itens.filter((a) => a.tipo !== "imagem"),
    mostra = fotos.slice(0, 7),
    linhas = [...resto, ...fotos.slice(7)];
  const linha = (a) =>
    el(
      "li",
      {},
      el(
        "div",
        {},
        el("b", {}, a.legenda || CHAMO[a.nome] || a.nome),
        el(
          "small",
          {},
          a.legenda || CHAMO[a.nome] ? a.nome : `${TIPO[a.tipo]}, ${peso(a.tam)}, ${quando(a.em)}`,
        ),
      ),
      el(
        "div",
        { class: "linha" },
        el(
          "button",
          { class: "link", onclick: faz(() => (a.tipo === "projeto" ? abrirNoPc(a, v) : ver(a, v))) },
          a.tipo === "projeto" ? "Abrir" : "Ver",
        ),
        el(
          "button",
          {
            class: "link",
            title: `Mostrar ${a.onde} na pasta`,
            onclick: faz(() => abrirNoPc(a, v, "pasta")),
          },
          "Pasta",
        ),
      ),
    );
  return [
    mostra.length > 0 &&
      el(
        "div",
        { class: "fotos" },
        mostra.map((a) =>
          el(
            "button",
            { onclick: () => ver(a, v, fotos), title: "Ver grande" },
            el("img", { src: urlDe(a, v), alt: a.legenda || a.nome, loading: "lazy" }),
            a.legenda || a.nome,
          ),
        ),
      ),
    linhas.length > 0 && el("ul", { class: "arquivos" }, linhas.slice(0, 7).map(linha)),
    linhas.length > 7 &&
      el(
        "details",
        { "data-nome": "mais" },
        el("summary", {}, `Mais ${linhas.length - 7} arquivos`),
        el("ul", { class: "arquivos" }, linhas.slice(7).map(linha)),
      ),
  ];
}
export const verEstilo = () =>
  ver({ onde: `${G.pasta}/estilo.md`, tipo: "texto", nome: "estilo.md", legenda: "O meu estilo" }, null);
export const abrirNoPc = async (a, v, modo) => {
  await api("/api/abrir", { video: v || undefined, f: a.onde, modo });
  toca("clique");
};
export async function ver(a, v, vizinhos = []) {
  const d = $("#visor"),
    u = urlDe(a, v),
    i = vizinhos.indexOf(a);
  let corpo;
  if (a.tipo === "imagem") corpo = el("img", { src: u, alt: a.legenda || a.nome });
  else if (a.tipo === "video") corpo = el("video", { src: u, controls: true, autoplay: true });
  else if (a.tipo === "som") corpo = el("audio", { src: u, controls: true, autoplay: true });
  else {
    const r = await fetch(u);
    if (!r.ok) throw new Error("Não consegui abrir esse arquivo.");
    corpo = el(
      "div",
      { class: "leitura", tabIndex: 0 },
      negrito((await r.text()).replace(/^#+\s*(.+)$/gm, "**$1**").replace(/^- /gm, "• ")),
    );
  }
  const vai = (n) =>
    el(
      "button",
      { class: "leve", disabled: !vizinhos[i + n], onclick: () => ver(vizinhos[i + n], v, vizinhos) },
      n < 0 ? "Anterior" : "Próxima",
    );
  d.replaceChildren(
    el(
      "div",
      { class: "topo" },
      el("div", {}, el("h2", {}, a.legenda || CHAMO[a.nome] || a.nome), el("p", { class: "nota" }, a.onde)),
      el("button", { class: "x", "aria-label": "Fechar", onclick: () => d.close() }, "×"),
    ),
    corpo,
    el(
      "div",
      { class: "linha" },
      vizinhos.length > 1 && [vai(-1), vai(1)],
      el("button", { class: "link", onclick: faz(() => abrirNoPc(a, v)) }, "Abrir no programa"),
      el("button", { class: "link", onclick: faz(() => abrirNoPc(a, v, "pasta")) }, "Mostrar na pasta"),
    ),
  );
  if (!d.open) d.showModal();
}
$("#visor").addEventListener("close", () => {
  if (!$("#visor").open) $("#visor").replaceChildren();
});
