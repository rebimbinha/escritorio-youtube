// A mesa da pauteira: contar um tema ou rodar o radar, e escolher uma ideia.

import { $, G, VIVOS, api, caminhoDe, el, faz, quando, toca } from "../comum.js";
import { abrir, gasto, parte, pensa, pintarPainel } from "./painel.js";
import { atualizar, trocar } from "../ciclo.js";
import { campo } from "./conversa.js";
let caminhoDaPauta = null; // "tema" ou "radar": o que a pessoa escolheu fazer na mesa da pauteira
export function pautas() {
  const r = G.radar,
    ocupado = G.trabalhos.some((x) => !x.video && !x.raia && VIVOS.includes(x.estado));
  if (!r) return [parte("", el("p", { class: "nota" }, "Abrindo as ideias…"))];
  const ideias = (r.cartoes || []).filter((c) => !G.videos.some((v) => v.titulo === c.titulo)),
    abre = (k) =>
      el(
        "button",
        {
          class: "caminho-da-pauta",
          "aria-expanded": String(caminhoDaPauta === k),
          onclick: () => {
            caminhoDaPauta = caminhoDaPauta === k ? null : k;
            toca("clique");
            $("#painel").chave = null;
            pintarPainel();
            document.querySelector("#painel .da-pauta textarea")?.focus();
          },
        },
        el("b", {}, k === "tema" ? "Já tenho um tema" : "Rodar o radar"),
        el(
          "small",
          {},
          k === "tema"
            ? "Conte a ideia, por voz ou texto."
            : "Eu procuro no YouTube, no X e nas notícias o que combina com o seu canal.",
        ),
      );
  const rodada = G.trabalhos.find(
    (x) => !x.video && !x.raia && x.etapa === "pauta" && ["pronto", "pergunta"].includes(x.estado),
  );
  return [
    parte(
      "",
      el("h3", {}, "Qual é o próximo vídeo?"),
      el("div", { class: "caminhos-da-pauta" }, abre("tema"), abre("radar")),
      caminhoDaPauta === "tema" && meuTema(ocupado),
      caminhoDaPauta === "radar" && rodarRadar(ocupado),
    ),
    ideias.length > 0 &&
      parte(
        "",
        el("h3", {}, "Ideias na mesa"),
        el(
          "p",
          { class: "nota" },
          `${rodada ? `Do radar de ${quando(rodada.fim)}. ` : ""}Escolhendo uma, começam ${caminhoDe(G.blocos.inserts || [])}. ${gasto()}`,
        ),
        r.naoConsegui?.length > 0 &&
          el(
            "details",
            {},
            el("summary", {}, "O que eu não consegui ver desta vez"),
            el(
              "ul",
              {},
              r.naoConsegui.map((x) => el("li", {}, x)),
            ),
          ),
        ideias.map((c) => umaIdeia(c, ocupado)),
      ),
  ].filter(Boolean);
}
const abrirVideoNovo = async (q) => {
  toca("passar");
  caminhoDaPauta = null;
  await atualizar();
  if (q.video) {
    trocar(q.video);
    abrir("inserts");
  }
};
function umaIdeia(c, ocupado) {
  return el(
    "article",
    { class: "pauta" },
    el("h3", {}, c.titulo),
    el("p", {}, c.resumo),
    c.detalhes.map((d) => el("p", { class: "nota" }, el("b", {}, d.rotulo + ": "), d.texto)),
    c.links.map((l) => el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.nome)),
    el(
      "button",
      {
        class: "leve",
        disabled: ocupado,
        onclick: faz(async () =>
          abrirVideoNovo(await api("/api/trabalhar", { etapa: "pauta", pauta: c.id, titulo: c.titulo })),
        ),
      },
      "Quero este",
    ),
  );
}
function meuTema(ocupado) {
  const titulo = campo({
      rotulo: "O tema, em uma frase",
      guarda: "tema",
      dica: "Ex.: a ilha que apareceu do nada",
      linhas: 2,
    }),
    mais = campo({
      rotulo: "O que não pode faltar? (se quiser)",
      guarda: "tema-mais",
      dica: "O que você já sabe, o que achou curioso, um link",
    }),
    diz = (c) => c.querySelector("textarea").value.trim();
  return el(
    "div",
    { class: "da-pauta" },
    titulo,
    mais,
    el(
      "button",
      {
        class: "forte",
        disabled: ocupado,
        onclick: faz(async () => {
          if (!diz(titulo)) return titulo.querySelector("textarea").focus();
          await abrirVideoNovo(await api("/api/tema", { titulo: diz(titulo), resumo: diz(mais) }));
        }),
      },
      "Começar este vídeo",
    ),
    el("p", { class: "nota" }, `Começam ${caminhoDe(G.blocos.inserts || [])}. ${gasto()}`),
  );
}
function rodarRadar(ocupado) {
  const canais = (G.perfil?.canais || []).map((c) => c.nome || c.link).filter(Boolean),
    recado = campo({
      rotulo: "Quer que eu olhe algo em especial? (se quiser)",
      guarda: "recado",
      dica: "Ex.: histórias que aconteceram no Brasil",
    });
  return el(
    "div",
    { class: "da-pauta" },
    recado,
    el(
      "button",
      {
        class: "forte",
        disabled: ocupado,
        onclick: faz(async () => {
          await api("/api/trabalhar", { etapa: "pauta", recado: recado.querySelector("textarea").value });
          caminhoDaPauta = null;
          toca("passar");
        }),
      },
      "Rodar o radar",
    ),
    el(
      "p",
      { class: "nota" },
      `Uso o assunto do canal${canais.length ? `, o que está dando certo em ${canais.slice(0, 3).join(", ")}` : ""} e o que você contou ao Mestre. Cada ideia vem com fonte aberta, data e o motivo de combinar com você. ${G.modo === "falso" ? "No ensaio, as ideias são de exemplo." : "Leva alguns minutos."}`,
    ),
    pensa("radar"),
  );
}
