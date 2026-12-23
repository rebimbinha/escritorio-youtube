// O ciclo do jogo: buscar o estado no servidor, ouvir as novidades e repintar o que mudou.

import { $, G, PERFIL, SENHA, TRABALHAM, VIVOS, api, el, lembra, mesa, toca, video } from "./comum.js";
import { pintarPainel, verEntrega } from "./paineis/painel.js";
import { pintarAviso, pintarOutros, pintarTopo } from "./paineis/topo.js";
import { pintarGente, vida, vista } from "./mapa/palco.js";
import { pintarRodape } from "./paineis/conversa.js";
import { mural } from "./telas.js";
import { capa } from "./mestre/filme.js";
import { corDoCanal } from "./paineis/trabalho.js";
import { cartao } from "./paineis/cartao.js";
export function trocar(id) {
  G.video = id;
  lembra("video", id);
  G.paraChefe = false;
  if (G.aberto && G.aberto !== "producao") verEntrega(G.aberto);
  pintar();
}
export function pintar() {
  mesa.clima(G.trabalhos.some((x) => VIVOS.includes(x.estado)) ? "foco" : "calma");
  mesa.silencio(G.aberto === "narracao");
  pintarAviso();
  pintarTopo();
  pintarOutros();
  pintarGente();
  pintarRodape();
  pintarPainel();
  mural.seMudou();
}
export async function atualizar() {
  const e = await api("/api/estado");
  Object.assign(G, {
    etapas: e.etapas,
    blocos: e.blocos,
    formatos: e.formatos,
    videos: e.videos,
    trabalhos: e.trabalhos,
    fila: e.fila || [],
    modo: e.modo,
    perfil: e.perfil?.respostas || {},
    login: e.login,
    pasta: e.pasta,
    cerebro: e.cerebro,
    conversas: e.conversas,
    dicas: e.dicas || [],
  });
  if (!video())
    G.video =
      [lembra("video"), G.videos.find((v) => v.emProducao)?.id, G.videos[0]?.id].find((i) =>
        G.videos.some((v) => v.id === i),
      ) || null;
  $("#modo").hidden = e.modo === "claude";
  $("#b-zero").hidden = e.modo === "claude";
  capasDoEnsaio().catch(() => {});
  pintar();
}
// no ensaio, as capas saem de verdade: com o título do vídeo, a cor e o boneco do canal
let capeou = null;
async function capasDoEnsaio() {
  const v = video(),
    r = PERFIL.perfil.respostas;
  if (G.modo !== "falso" || !v || capeou === v.id) return;
  capeou = v.id;
  for (const [i, q] of ["grande", "dupla", "misterio"].entries()) {
    const b = await new Promise((k) =>
      capa(q, { titulo: v.titulo, cor: corDoCanal(), quem: "dono", marca: r.nome }, 1280).toBlob(
        k,
        "image/png",
      ),
    );
    await fetch(`/api/capa-exemplo?n=${i + 1}`, { method: "POST", headers: { "X-Estudio": SENHA }, body: b });
  }
}
let antes = null;
export function ouvir() {
  const f = new EventSource("/api/eventos?s=" + SENHA);
  f.onmessage = (m) => {
    const { trabalhos: novos, fila } = JSON.parse(m.data);
    G.fila = fila;
    let recarrega = false;
    const eram = antes;
    antes = new Map(novos.map((n) => [n.id, [n.estado, n.bastoes.length, n.etapa]]));
    G.trabalhos = novos;
    if (eram)
      for (const n of novos) {
        const [a, q, eraE] = eram.get(n.id) || [null, 0],
          sino = (tipo, id) => {
            const i = TRABALHAM.indexOf(id);
            if (i >= 0) mesa.sino(tipo, i, ((vida.gente[id].x - vista.x) / vista.w) * 2 - 1);
          };
        if (eraE && eraE !== n.etapa) sino("fim", eraE);
        if (VIVOS.includes(n.estado) && (!a || eraE !== n.etapa || !VIVOS.includes(a)))
          setTimeout(() => sino("comeco", n.etapa), eraE && eraE !== n.etapa ? 1500 : 0);
        if (a && VIVOS.includes(a) && !VIVOS.includes(n.estado)) {
          const bom = ["pronto", "pergunta"].includes(n.estado);
          vida.terminou(n.etapa, bom);
          if (bom) {
            sino("fim", n.etapa);
            if (n.video === G.video && !n.visto) cartao(n.etapa, null); // só fechou o que a pessoa aprovou: ela já viu
          }
        }
        for (const b of n.bastoes.slice(q)) {
          vida.entregar(b.de === "chefe" ? null : b.de, b.para, "Toma, é com você!");
          if (n.video === G.video) cartao(b.de, b.para);
          if (G.aberto === b.de) G.aberto = b.para;
          recarrega = true;
          if (n.video && !G.videos.some((v) => v.id === n.video)) G.irPara = n.video;
        } // o painel acompanha o bastão
        if (!a) recarrega = true;
        if (a === n.estado) continue;
        if (n.estado === "permissao") toca("chamar");
        if (n.estado === "pergunta") setTimeout(() => toca("chamar"), 900);
        if (n.estado === "erro") toca("erro");
        if (!VIVOS.includes(n.estado) && a) {
          recarrega = true;
          G.entregas = {};
          if (n.board) mural.lerCanal().catch(() => {});
          if (n.etapa === "pauta")
            api("/api/radar")
              .then((r) => {
                G.radar = r;
                pintarPainel();
              })
              .catch(() => {});
        }
      }
    $("#recados .caiu")?.remove();
    pintar();
    if (recarrega)
      atualizar()
        .then(() => {
          if (G.irPara && G.videos.some((v) => v.id === G.irPara)) {
            trocar(G.irPara);
            G.irPara = null;
          }
        })
        .catch(() => {});
  };
  f.onerror = () => {
    if (!$("#recados .caiu"))
      $("#recados").append(
        el(
          "div",
          { class: "caiu" },
          "O escritório está fechado. Abra de novo pelo ABRIR-ESCRITORIO e recarregue esta página.",
        ),
      );
  };
}
