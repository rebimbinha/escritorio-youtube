// O texto que vai para a IA. Serve para qualquer uma: aponta para as fichas em fluxo/, sem depender de recurso de uma só.
import { DO_DONO, IDS, NOME_CANAL, lerEtapas } from "./base.mjs";

const SEGUNDA =
  " Aqui a etapa inserts é a SEGUNDA passada, depois da narração: a pessoa muda muita coisa quando grava. Vá pela fala real (voz-e-roteiro.md e conferencia/encaixe/fala.txt), ache cada coisa citada que precisa ser mostrada e busque só as imagens que faltam. Não refaça as que já servem.";
export const nomeDe = (id) => lerEtapas().etapas.find((e) => e.id === id)?.nome || id;
export const recadoDo = (t) => (t ? `\n\nO que o dono disse, nas palavras dele:\n${t}` : "");
export const todasDaIa = () => IDS.filter((i) => !DO_DONO.includes(i));

/** Até onde ir e onde parar. */
export function caminho(cadeia) {
  if (cadeia.length === 1) return `\n\nEtapas deste pedido: só ${cadeia[0]}. Pare quando ela acabar.`;
  return (
    `\n\nEtapas deste pedido, na ordem: ${cadeia.join(" → ")}. Siga de uma para a outra sozinho e pare no fim de ${cadeia.at(-1)}.` +
    (cadeia.includes("inserts") && cadeia.includes("montagem") ? SEGUNDA : "")
  );
}

const fichas = (cadeia) => cadeia.map((e) => `fluxo/etapas/${e}.md`).join(", ");

/** O pedido comum: um vídeo e as etapas a fazer. */
export function daEtapa(video, cadeia, { gravou = false, antes = "", recado = "" } = {}) {
  const [etapa] = cadeia,
    segunda = etapa === "inserts" && cadeia.length === 1 && gravou ? SEGUNDA : "";
  return `Faça a etapa ${etapa} do vídeo ${video}.

A pasta dele é ${NOME_CANAL}/videos/${video}/. Leia AGENTS.md, fluxo/FLUXO.md, ${NOME_CANAL}/estilo.md e, ao chegar em cada etapa, a ficha dela (${fichas(cadeia)}). Cada etapa só acaba quando "node fluxo/etapa.mjs ${video} <etapa> --fechar" aceitar.${antes ? `\n\n${antes}` : ""}${caminho(cadeia)}${segunda}${recadoDo(recado)}`;
}

/** A pessoa chamou um funcionário pelo nome, na barra. */
export function doFuncionario(video, etapa, { feita, recado }) {
  return `O dono chamou quem faz a etapa ${etapa} do vídeo ${video}, na barra do estúdio.

A pasta do vídeo é ${NOME_CANAL}/videos/${video}/. Leia AGENTS.md, ${NOME_CANAL}/estilo.md e fluxo/etapas/${etapa}.md. ${
    feita
      ? "Essa etapa já foi feita: trate como AJUSTE. Mude só o que ele falou, deixe o resto igual e conte o que era e como ficou."
      : "Se ele mandou fazer a etapa, faça inteira pela ficha. Se pediu só uma parte, faça só a parte."
  } Se for pergunta, só responda. Se mudou alguma coisa, confira e feche de novo com "node fluxo/etapa.mjs ${video} ${etapa} --fechar". Se algo do pedido for de outra etapa, não faça: diga de quem é.${caminho([etapa])}${recadoDo(recado)}`;
}

/** A pessoa falou com o Mestre ou com a equipe inteira. */
export function doMestre(video, atual, { todos, recado }) {
  return `O dono falou ${todos ? "com a equipe inteira " : ""}pelo estúdio, com este vídeo aberto na tela: ${video} (etapa atual: ${atual || "nenhuma"}).

A pasta do vídeo é ${NOME_CANAL}/videos/${video}/. Leia AGENTS.md e fluxo/FLUXO.md. Se for pergunta, só responda. Se for uma mudança, faça só o que ele pediu, pela ficha da etapa. Se ele mandar seguir o fluxo, siga até a próxima parada dele. Se a etapa da vez for dele, diga o que falta ele fazer.${recadoDo(recado)}`;
}

export const conferirAndamento = (video, faltas) =>
  `CONFERIR O ANDAMENTO do vídeo ${video}. A pasta dele é ${NOME_CANAL}/videos/${video}/. Só olhe e relate: não mude nenhum arquivo nem avance etapa. O programa já conferiu o que falta em cada etapa:\n${faltas}\n\nConte em português simples onde o vídeo está, o que falta e de quem é a vez.`;

export function daAnalise(sobre, forma, recado) {
  return `O dono pediu uma ANÁLISE ao analista, pelo estúdio. Só leia e responda: não mude nenhum arquivo. Sobre: ${sobre}.

De onde tirar os números, nesta ordem: 1) o aprendizados.md de cada vídeo, em ${NOME_CANAL}/videos/; 2) o que o dono escreveu no pedido, que vale como número do YouTube Studio; 3) a página pública do vídeo ou do canal, sem login. CTR, retenção e impressões só existem no Studio: se faltarem, diga exatamente onde ele clica para achar e o que copiar.
Compare com os outros vídeos do canal, separe fato de palpite e tire conclusões que mudem o que a equipe faz. Regra nova só como sugestão: quem decide é ele.

${forma}${recadoDo(recado)}`;
}

/** O pedido de voltar quando a entrega não passou no muro. */
export const deVolta = (falta, comBloco) =>
  `O programa conferiu a sua entrega e NÃO aceitou. Falta:\n- ${falta.slice(0, 30).join("\n- ")}\n\nVolte ao material e faça de verdade o que faltou.${comBloco ? " Entregue de novo a resposta inteira, com o bloco json completo." : " Depois feche cada etapa de novo com fluxo/etapa.mjs e conte o que mudou."} Não escreva que fez sem ter feito: o programa confere outra vez.`;
