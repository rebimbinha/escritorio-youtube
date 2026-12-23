// Quem pensa em cada etapa (modelo, esforço, Ultracode) e qual conversa cada vídeo continua.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { DO_DONO, TODAS, lerJson } from "./base.mjs";

export const MODELOS = { opus: "Opus", sonnet: "Sonnet", haiku: "Haiku", fable: "Fable" }; // apelidos do Claude Code: apontam sempre para o mais novo
export const ESFORCOS = { low: "baixo", medium: "médio", high: "alto", xhigh: "muito alto", max: "máximo" };
const forte = { modelo: "opus", esforco: "medium", ultra: true },
  meio = { ...forte, ultra: false },
  leve = { modelo: "sonnet", esforco: "medium", ultra: false };
// canal = análises do Analista; radar = procurar pauta; chefe = barra de baixo; fechar = só anotar uma aprovação sua
const PADRAO = {
  ...Object.fromEntries(TODAS.filter((i) => !DO_DONO.includes(i)).map((i) => [i, meio])),
  radar: meio,
  thumb: meio,
  chefe: meio,
  depois: leve,
  canal: meio,
  fechar: { ...leve, esforco: "low" },
};
const CHEIA = 150000; // daqui em diante, reler a conversa a cada passo custa mais do que ler as anotações do vídeo

export function criarCerebro(arqEscolhas, arqConversas) {
  const escolhas = lerJson(arqEscolhas) || {},
    conversas = lerJson(arqConversas) || {};
  const grava = (a, o) => {
    mkdirSync(dirname(a), { recursive: true });
    writeFileSync(a, JSON.stringify(o, null, 1));
  };
  const chave = (video, modelo) => `${video}|${modelo}`;
  const de = (k) => ({ ...(PADRAO[k] || meio), ...escolhas[k] });
  return {
    de,
    todos: () => Object.fromEntries(Object.keys(PADRAO).map((k) => [k, { ...de(k), padrao: !escolhas[k] }])),
    mudar(k, { modelo, esforco, ultra, padrao }) {
      if (!Object.hasOwn(PADRAO, k)) return false;
      if (padrao === true) delete escolhas[k];
      else {
        if (
          !Object.hasOwn(MODELOS, modelo) ||
          !Object.hasOwn(ESFORCOS, esforco) ||
          typeof ultra !== "boolean"
        )
          return false;
        escolhas[k] = { modelo, esforco, ultra };
      }
      grava(arqEscolhas, escolhas);
      return true;
    },
    // a conversa que continua: mesmo vídeo, mesmo modelo, ainda com espaço
    conversa(video, modelo) {
      const c = video && conversas[chave(video, modelo)];
      return c && c.tamanho < CHEIA ? c.sessao : null;
    },
    guardar(video, modelo, sessao, tamanho) {
      if (!video || !sessao) return;
      conversas[chave(video, modelo)] = { sessao, tamanho: tamanho || 0, em: Date.now() };
      grava(arqConversas, conversas);
    },
    esquecer(video, modelo) {
      delete conversas[chave(video, modelo)];
      grava(arqConversas, conversas);
    },
    resumo: () =>
      Object.fromEntries(
        Object.entries(conversas).map(([k, c]) => [
          k,
          { cheia: Math.min(100, Math.round((c.tamanho / CHEIA) * 100)), em: c.em },
        ]),
      ),
  };
}
