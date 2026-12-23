// O estado do escritório: trabalhos, vídeos, estudo dos canais e quem está olhando a página.

import { join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { resumoFila } from "./fila.mjs";
import { SEGURANCA } from "./web.mjs";
import { acertarEquipe, escreverEstilo, lerPerfil, mudarPerfil } from "./perfil.mjs";
import { DADOS, ENSAIO, PORTA, modo } from "./config.mjs";
import { IDS, erro, lerEtapas, lerJson } from "./base.mjs";
import { criarCerebro } from "./cerebro.mjs";
import { criarDicas } from "./dicas.mjs";
import { criarAnalises } from "./analises.mjs";
import { IAS, iaValida } from "./ias.mjs";
import { criarTrabalhos } from "./trabalhos.mjs";
import { idsDeVideo, lerVideos } from "./videos.mjs";
import { criarEstudo } from "./estudo.mjs";
export const iaAtual = () => iaValida(lerPerfil().respostas.ia);
const ouvintes = new Set();
let marcado = null;
export const avisar = () => {
  marcado ??= setTimeout(() => {
    marcado = null;
    for (const o of ouvintes) o.write(pacote());
  }, 120);
};
const pacote = () =>
  `data: ${JSON.stringify({ trabalhos: resumoTrabalhos(), fila: resumoFila(), estudo: estudo.ver() })}\n\n`;
// a página fica ouvindo as novidades por aqui
export function ouvir(res) {
  res.writeHead(200, { ...SEGURANCA, "Content-Type": "text/event-stream" });
  res.write(pacote());
  ouvintes.add(res);
  res.on("close", () => ouvintes.delete(res));
}
export const soltarOuvintes = () => {
  for (const o of ouvintes) o.end();
};
acertarEquipe();
// no modo de teste o andamento anda só dentro do jogo; de verdade, quem anota é o muro, no projeto.json
const ANDAMENTO = join(DADOS, "andamento.json");
export let ajuste = modo === "falso" ? lerJson(ANDAMENTO) || {} : {};
function aoMudarEtapa(t, de, para) {
  if (modo !== "falso" || !t.video) return;
  const a = (ajuste[t.video] ??= {}),
    pede = lerEtapas().etapas.find((e) => e.id === de)?.aprovacao;
  if (IDS.includes(de)) a[de] = para || !pede || t.fechando === de ? "concluido" : "aguardando_aprovacao";
  if (para && !(para === "inserts" && t.cadeia.includes("montagem"))) a[para] = "em_andamento";
  mkdirSync(DADOS, { recursive: true });
  writeFileSync(ANDAMENTO, JSON.stringify(ajuste));
}
export let titulos = {},
  cerebro,
  dicas,
  analises,
  estudo,
  trabalhos;
export function comecarDoZero() {
  // também serve para o ensaio recomeçar sem fechar a janela
  mkdirSync(DADOS, { recursive: true });
  ajuste = ENSAIO ? lerJson(ANDAMENTO) || {} : {};
  titulos = {};
  cerebro = criarCerebro(join(DADOS, "modelos.json"), join(DADOS, "conversas.json"));
  dicas = criarDicas(join(DADOS, "dicas.json"));
  analises = criarAnalises(join(DADOS, "analises"));
  trabalhos = criarTrabalhos({
    modo,
    qualIA: iaAtual,
    cerebro,
    nomeDoVideo: (v) => titulos[v] || v,
    porta: PORTA,
    avisar,
    pastaDados: DADOS,
    idsDeVideo,
    aoMudarEtapa,
    aoAnalisar: (t, a) =>
      analises.guardar(a, { ...t.analise, pedido: t.recado || null, mentira: modo === "falso" || undefined })
        .id,
  });
  estudo = criarEstudo({
    ensaio: ENSAIO,
    avisar,
    exigirIA: () => exigirLogin(),
    comecarIA: async (resumo, pedido, confere) =>
      trabalhos.iniciar({ ...SO_LER, pensa: "radar", resumo, pedido, confere }).id,
    acharIA: (id) => trabalhos.achar(id),
    pararIA: (id) => {
      if (["trabalhando", "permissao"].includes(trabalhos.achar(id)?.estado)) trabalhos.parar(id);
    },
    guardar: (respostas) => {
      mudarPerfil({ respostas });
      escreverEstilo();
    },
    respostas: () => lerPerfil().respostas,
    sobre: () => {
      const r = lerPerfil().respostas;
      return {
        tamanho: r.tamanho,
        texto: [
          r.conversa,
          `Assunto: ${r.tema || "não disse"}`,
          `Aparece: ${r.jeito?.aparecer || r.aparecer || "não disse"}`,
          `Tamanho: ${r.jeito?.tamanho || r.tamanho || "não disse"}`,
          `Jeito de falar: ${r.jeito?.tom || r.tom || "não disse"}`,
        ]
          .filter(Boolean)
          .join("\n"),
      };
    },
  });
}
const SO_LER = { etapa: "chefe", raia: "mestre", soLe: true, nova: true, video: null, cadeia: ["chefe"] };
comecarDoZero();
export const resumoTrabalhos = () =>
  trabalhos
    .lista()
    .slice(0, 40)
    .map(({ sessao, apontados, ver, fechou, antiga, abertos, ...t }) => ({
      ...t,
      podeResponder: !!sessao,
      ver: (ver || []).map(({ arq, ...v }) => v),
    }));

// a IA escolhida está com login? Pergunta ao próprio programa, sem ler nenhum arquivo de senha
let conta = { em: 0, ok: null, ia: null };
export const esquecerLogin = () => {
  conta.em = 0;
};
export async function login(novo) {
  if (modo === "falso") return true;
  const id = iaAtual();
  if (!novo && conta.ia === id && Date.now() - conta.em < 60000) return conta.ok;
  const programa = IAS[id].achar(),
    ok = programa && (await IAS[id].logado(programa));
  conta = { em: Date.now(), ok, ia: id };
  return ok;
}
export const exigirLogin = async () => {
  if ((await login(true)) === false)
    throw erro(
      `Falta entrar na sua conta do ${IAS[iaAtual()].nome}. Clique em Entrar na conta, na lista de programas da equipe, e depois mande de novo.`,
      401,
    );
};
// para a tela de escolha: quais estão neste computador
export const ias = () => ({
  atual: iaAtual(),
  itens: Object.entries(IAS).map(([id, ia]) => ({
    id,
    nome: ia.nome,
    pergunta: ia.pergunta,
    tem: ENSAIO ? null : !!ia.achar(),
  })),
});

export function exigirVideo(v) {
  if (typeof v !== "string" || !idsDeVideo().includes(v)) throw erro("Não conheço esse vídeo.", 404);
  return v;
}

export const videos = async () => {
  const v = await lerVideos({ ajuste });
  titulos = Object.fromEntries(v.map((x) => [x.id, x.titulo]));
  return v;
};
export const ocupado = (v) =>
  trabalhos.lista().find((t) => t.video === v && ["trabalhando", "permissao"].includes(t.estado));
