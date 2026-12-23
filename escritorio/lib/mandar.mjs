// Transforma um clique em trabalho: monta o pedido, diz até onde a IA vai e qual muro confere a entrega.
import { join } from "node:path";
import { DO_DONO, TECNICO, erro, lerEtapas } from "./base.mjs";
import { ENSAIO } from "./config.mjs";
import { dicas, exigirLogin, trabalhos, videos } from "./escritorio.mjs";
import { criarVideo } from "./videos.mjs";
import { bloco } from "./fluxo.mjs";
import { coletar, guardarPautas, pedidoDoRadar } from "./radar-coleta.mjs";
import { lerBloco, pautas as muroDasPautas } from "./muros.mjs";
import { daEtapa, nomeDe } from "./pedidos.mjs";
import { conferirCadeia, falta, fechar } from "./provas.mjs";

export const mandar = (o) => {
  const d = dicas.texto(o.cadeia || [o.etapa], o.video),
    t = trabalhos.iniciar({ ...o, pedido: o.pedido + d.txt });
  d.marcar(t.id);
  return { id: t.id };
};

const pasta = (video) => join(TECNICO, video);
const pedeOk = (etapa) => lerEtapas().etapas.find((e) => e.id === etapa)?.aprovacao === true;

/** O muro do fim: cada etapa do pedido tem de passar. O que passou fica anotado. No ensaio nada é conferido. */
export const muroDasEtapas = (video, cadeia) =>
  ENSAIO ? undefined : (resultado) => conferirCadeia(pasta(video), cadeia, { pedeOk, nomeDe, resultado });

/** Fecha uma etapa que é da pessoa, ou que ela acabou de aprovar. Sem prova, nem com o ok dela. */
export function fecharComOk(video, etapa, escolha) {
  if (ENSAIO) return;
  const f = fechar(pasta(video), etapa, { aprovado: true, escolha });
  if (f.length) throw erro(`Ainda não dá para fechar ${nomeDe(etapa)}: ${f.slice(0, 3).join("; ")}.`, 409);
}
export const oQueFalta = (video) =>
  lerEtapas()
    .etapas.filter((e) => !DO_DONO.includes(e.id))
    .map((e) => `- ${e.id}: ${falta(pasta(video), e.id).slice(0, 4).join("; ") || "passou na conferência"}`)
    .join("\n");

// um vídeo novo: a pasta nasce com o assunto escolhido e a equipe já começa pelas imagens
export function comecarVideo(pauta, recado = "") {
  const radar = trabalhos.ultimo("radar");
  if (radar) trabalhos.ver(radar.id); // já tem vídeo novo: as ideias param de pedir atenção
  const video = criarVideo(pauta),
    cadeia = bloco(lerEtapas().etapas, "inserts");
  return {
    ...mandar({
      etapa: "inserts",
      pensa: "inserts",
      video,
      pedido: daEtapa(video, cadeia, { recado }),
      confere: muroDasEtapas(video, cadeia),
      resumo: pauta.titulo,
      cadeia,
      recado,
    }),
    video,
  };
}
// o radar: o programa mede, a IA pesquisa, o muro confere e só então as ideias vão para a mesa
export async function rodarRadar(pedido) {
  await exigirLogin();
  if (trabalhos.ocupado("radar")) throw erro("A pauteira já está procurando. É um pedido por vez.", 409);
  if (ENSAIO)
    return mandar({
      etapa: "pauta",
      pensa: "radar",
      video: null,
      cadeia: ["pauta"],
      recado: pedido,
      pedido: "RADAR DE PAUTAS",
    });
  const dados = await coletar(pedido),
    feitos = (await videos()).map((v) => v.titulo);
  return mandar({
    etapa: "pauta",
    pensa: "radar",
    nova: true,
    video: null,
    soLe: true,
    cadeia: ["pauta"],
    recado: pedido,
    pedido: pedidoDoRadar(dados, pedido, feitos),
    confere: (t, abertos) => muroDasPautas(lerBloco(t), abertos),
    aoPassar: (t) => guardarPautas(lerBloco(t), dados.falhou),
  });
}
