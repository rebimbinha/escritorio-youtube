// Caminhos e leitura segura. Tudo que é do dono fica em meu-canal/; o programa fica em escritorio/.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ESTUDIO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PROJETO = resolve(ESTUDIO, "..");
// O ensaio tem a própria pasta: nada do que é fingido se mistura com o canal de verdade. --pasta serve para testar o programa.
// Os comandos de fluxo/, chamados pela IA, recebem a pasta pelo ESTUDIO_CANAL.
const pedida = process.argv.includes("--pasta")
    ? process.argv[process.argv.indexOf("--pasta") + 1]
    : process.env.ESTUDIO_CANAL,
  ENSAIANDO = process.argv.includes("--ensaio");
export const NOME_CANAL = /^[a-z0-9-]{1,40}$/.test(pedida || "")
  ? pedida
  : ENSAIANDO
    ? "ensaio"
    : "meu-canal";
export const CANAL = join(PROJETO, NOME_CANAL);
export const TECNICO = join(CANAL, "videos"); // uma pasta por vídeo
export const RADAR = join(CANAL, "pautas.json");
export const TODAS = [
  "pauta",
  "inserts",
  "roteiro",
  "narracao",
  "encaixe",
  "montagem",
  "motion",
  "personagem",
  "som",
  "thumb",
  "publicacao",
  "depois",
];
export const IDS = [...TODAS]; // a equipe deste canal; sem personagem, essa etapa sai
export const DO_DONO = ["narracao", "publicacao"]; // nunca rodam pelo jogo, digam o que disserem os arquivos
export const ajustarEquipe = (comPersonagem) => {
  IDS.splice(0, IDS.length, ...TODAS.filter((i) => comPersonagem || i !== "personagem"));
};

// erro que a pessoa pode ler: o código vira a resposta do servidor
export const erro = (m, codigo = 400) => Object.assign(new Error(m), { codigo });

export const ler = (f) => {
  try {
    return readFileSync(f, "utf8").replace(/^\uFEFF/, "");
  } catch {
    return null;
  }
};
export const lerJson = (f) => {
  try {
    return JSON.parse(ler(f));
  } catch {
    return null;
  }
};
export const listar = (d) => {
  try {
    return readdirSync(d);
  } catch {
    return [];
  }
};
export const existe = existsSync;

const lista = (v) =>
  (Array.isArray(v) ? v : v ? [v] : []).map((x) => String(x).replace(/^meu-canal\//, NOME_CANAL + "/"));
export function lerEtapas() {
  const todas = lerJson(join(PROJETO, "fluxo", "etapas.json"))?.etapas || [];
  const etapas = IDS.map((id) => {
    const e = todas.find((x) => x.id === id) || { nome: id };
    return {
      id,
      nome: String(e.nome),
      quem: DO_DONO.includes(id) ? "dono" : "ia",
      le: lista(e.le),
      entrega: lista(e.entrega),
      confere: lista(e.confere),
      aprovacao: e.aprovacao === true,
    };
  });
  return { etapas, formatos: [] };
}
