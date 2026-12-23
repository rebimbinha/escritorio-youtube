// A fila da barra: um pedido por vez em cada vídeo. Quando a vez chega, começa sozinho, porque o clique já foi dado.

import { avisar, dicas, trabalhos, videos } from "./escritorio.mjs";
import { DO_DONO, erro, lerEtapas } from "./base.mjs";
import { mandar, muroDasEtapas, rodarRadar } from "./mandar.mjs";
import { daEtapa, doFuncionario, doMestre, todasDaIa } from "./pedidos.mjs";
import { ACOES } from "./acoes.mjs";
import { soEsteVideo } from "../publico/chamar.js";
import { bloco } from "./fluxo.mjs";
export let fila = [],
  andando = false;
export async function porNaFila(novos) {
  if (fila.length + novos.length > 12) throw erro("A fila está cheia. Tire algum pedido antes.");
  fila.push(...novos);
  await andarFila();
  avisar();
  const ruim = novos.find((x) => x.erro);
  if (!ruim || novos.length > 1) return;
  fila = fila.filter((x) => x !== ruim);
  avisar();
  throw erro(ruim.erro, 409);
}
export function tirarDaFila(id) {
  const x = fila.find((y) => y.id === id && !y.indo);
  if (!x) throw erro("Esse pedido já começou.");
  const espera = x.resposta && trabalhos.achar(x.resposta);
  if (espera) espera.visto = false; // a pergunta volta a esperar
  fila = fila.filter((y) => y !== x);
  avisar();
}
export const esvaziarFila = () => {
  fila = [];
};
export const resumoFila = () => fila.map(({ chave, nova, tela, indo, ...x }) => x);
export const presa = (c) => trabalhos.ocupado(c);
async function andarFila() {
  if (andando) return;
  andando = true;
  try {
    for (const chave of new Set(fila.map((x) => x.chave))) {
      const x = fila.find((y) => y.chave === chave && !y.erro);
      if (!x || presa(chave)) continue;
      const u = trabalhos.ultimo(chave);
      x.preso = !!u && u.estado === "erro" && !u.visto && u.fim > x.em;
      if (x.preso) continue; // deu problema: não gasta o próximo antes de o dono ver
      x.indo = true;
      try {
        x.comecou = (await comecar(x)).id;
        fila = fila.filter((y) => y !== x);
      } catch (e) {
        x.erro = e.codigo ? e.message : "Não consegui começar.";
        if (!e.codigo) console.error(e);
      }
      x.indo = false;
      avisar();
    }
  } finally {
    andando = false;
  }
}
setInterval(() => {
  if (fila.length) andarFila().catch(console.error);
}, 1500).unref();
const curto = (t) => (t.length > 90 ? t.slice(0, 90) + "…" : t);
export async function comecar({ quem, video, tela, texto: t, nova, resposta }) {
  if (resposta) {
    const x = trabalhos.achar(resposta),
      d = x ? dicas.texto(x.cadeia, x.video, x.id) : null;
    trabalhos.responder(resposta, t + (d?.txt || ""), { diz: t });
    d?.marcar(x.id);
    return { id: resposta };
  }
  const { etapas } = lerEtapas(),
    v = (await videos()).find((x) => x.id === (video || tela)),
    base = { video, recado: t, resumo: curto(t), nova, guarda: true };
  if (quem === "depois")
    return ACOES["/api/analisar"](
      soEsteVideo(t) && v?.publicado ? { videos: [v.id], recado: t } : { canal: true, recado: t },
    );
  if (!video) return rodarRadar(t);
  if (
    quem === "todos" &&
    v.atual &&
    !DO_DONO.includes(v.atual) &&
    v.etapas[v.atual] !== "aguardando" &&
    !v.publicado
  ) {
    const cadeia = bloco(etapas, v.atual, v.etapas);
    return mandar({
      ...base,
      etapa: v.atual,
      pensa: v.atual,
      cadeia,
      confere: muroDasEtapas(video, cadeia),
      pedido: daEtapa(video, cadeia, {
        gravou: v.etapas.narracao === "feito",
        antes:
          "O dono falou com a equipe inteira, pela barra. Se o que ele disse mudar a ordem ou o que fazer, vale o que ele disse.",
        recado: t,
      }),
    });
  }
  if (quem === "chefe" || quem === "todos")
    return mandar({
      ...base,
      etapa: "chefe",
      pensa: "chefe",
      cadeia: todasDaIa(),
      pedido: doMestre(video, v?.atual, { todos: quem === "todos", recado: t }),
    });
  const feita = v.etapas[quem] === "feito" || v.etapas[quem] === "aguardando";
  return mandar({
    ...base,
    etapa: quem,
    pensa: quem,
    cadeia: [quem],
    pedido: doFuncionario(video, quem, { feita, recado: t }),
  });
}
