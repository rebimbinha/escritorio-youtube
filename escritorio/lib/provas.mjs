// O muro de cada etapa do vídeo: o que precisa existir na pasta para ela contar como pronta.
// Usado por fluxo/etapa.mjs (quando a IA fecha a etapa) e pelo escritório (que confere de novo no fim).
import { existsSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { provas as medicao } from "./medir.mjs";

export const COM_PREVIA = ["montagem", "motion", "personagem", "som"];
export const DA_PESSOA = ["narracao", "publicacao"];
const TEXTO_DA_PREVIA = {
  montagem: "projeto.md",
  motion: "animacoes.md",
  personagem: "personagem.md",
  som: "som.md",
};
const SOM = /\.(wav|mp3|m4a|ogg|flac|mp4|mov|webm)$/i;
const ler = (f) => (existsSync(f) ? readFileSync(f, "utf8").replace(/^\uFEFF/, "") : "");
const json = (f) => {
  try {
    return JSON.parse(ler(f));
  } catch {
    return null;
  }
};
const pasta = (d) => (existsSync(d) ? readdirSync(d) : []);
const curto = (t, n) => String(t || "").trim().length < n;
const marca = (f) => {
  const s = statSync(f);
  return { tamanho: s.size, mudou: Math.round(s.mtimeMs) };
};
const linhaPor = (t) => t.toLowerCase().replace(/\s+/g, " ").trim();
// caminho de arquivo que a IA escreveu: só vale dentro da pasta do vídeo
const aqui = (dir, arq) => {
  const a = String(arq || "").replaceAll("\\", "/");
  return a && !a.startsWith("/") && !/^[a-z]:/i.test(a) && !a.split("/").includes("..") ? join(dir, a) : null;
};

export const previaDe = (dir, etapa) => join(dir, "previas", `${etapa}.mp4`);
/** A gravação mais nova: é ela que vale. */
export function gravacaoDe(dir) {
  const l = pasta(join(dir, "voz"))
    .filter((f) => SOM.test(f))
    .map((f) => join(dir, "voz", f));
  return l.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] || null;
}
export const conferencia = (dir, etapa) => join(dir, "conferencia", etapa);
export const marcaDe = marca;

// A medição existe, está completa e é do arquivo que está lá agora.
function medido(dir, etapa, arquivo) {
  const m = json(join(conferencia(dir, etapa), "medidas.json"));
  if (!m?.de) return ["o arquivo ainda não foi medido. Rode: node fluxo/olhar.mjs <vídeo> " + etapa];
  const agora = marca(arquivo);
  if (m.de.tamanho !== agora.tamanho || m.de.mudou !== agora.mudou)
    return ["o arquivo mudou depois da medição. Rode fluxo/olhar.mjs de novo"];
  return null;
}

// Cada folha de quadros olhada, com uma descrição própria.
function descricoes(vi, arquivos, onde) {
  const f = [],
    vistas = new Set();
  for (const a of arquivos) {
    const d = vi?.[a];
    if (curto(d, 25)) f.push(`${onde}: falta contar o que aparece em ${a}`);
    else if (vistas.has(linhaPor(d))) f.push(`${onde}: a descrição de ${a} é cópia de outra`);
    else vistas.add(linhaPor(d));
  }
  return f;
}

function comPrevia(dir, etapa) {
  const f = [],
    video = previaDe(dir, etapa),
    texto = TEXTO_DA_PREVIA[etapa];
  if (curto(ler(join(dir, texto)), 100)) f.push(`falta o ${texto}, contando o que foi feito`);
  if (!existsSync(video)) return [...f, `falta a prévia em previas/${etapa}.mp4`];
  const falta = medido(dir, etapa, video);
  if (falta) return [...f, ...falta];
  const cf = conferencia(dir, etapa),
    m = json(join(cf, "medidas.json")),
    vi = json(join(cf, "vi.json"));
  f.push(...medicao(m), ...descricoes(vi, m.folhas, "vi.json"));
  if (m.pretos?.length && curto(vi?.pretos, 25))
    f.push(
      `há tela preta em ${m.pretos.join(", ")}. Conserte ou explique em "pretos", no vi.json, por que é de propósito`,
    );
  const falado = json(join(conferencia(dir, "encaixe"), "medidas.json"))?.palavras;
  if (falado && m.palavras < falado * 0.8 && curto(vi?.cortes, 25))
    f.push(
      `a gravação tem ${falado} palavras e a prévia só ${m.palavras}. Conserte ou explique em "cortes", no vi.json, o que saiu`,
    );
  if (etapa === "som" && !m.sem_fala && m.voz_db - m.fundo_db < 8)
    f.push(`o fundo está a só ${m.voz_db - m.fundo_db} dB da voz. Abaixe a música: precisa de 8 ou mais`);
  return f;
}

// largura e altura de um PNG, direto do começo do arquivo
function medidasDoPng(f) {
  const b = readFileSync(f);
  return b.length > 24 && b.toString("latin1", 1, 4) === "PNG"
    ? [b.readUInt32BE(16), b.readUInt32BE(20)]
    : null;
}

const ETAPAS = {
  pauta: (dir) => (curto(ler(join(dir, "pauta.md")), 5) ? ["falta o pauta.md"] : []),

  inserts(dir) {
    const f = [],
      j = json(join(dir, "imagens.json")),
      l = Array.isArray(j?.imagens) ? j.imagens : [];
    if (curto(ler(join(dir, "imagens.md")), 60)) f.push("falta o imagens.md, a lista que a pessoa lê");
    if (!j) return [...f, "falta o imagens.json, ou ele está quebrado"];
    if (l.length < 3 && curto(j.porque_poucas, 40))
      f.push('são menos de 3 imagens. Ache mais ou explique em "porque_poucas"');
    const vistas = new Set();
    for (const [i, x] of l.entries()) {
      const n = x.arquivo || `imagem ${i + 1}`,
        arq = aqui(dir, x.arquivo);
      if (!arq || !existsSync(arq) || !statSync(arq).size)
        f.push(`${n}: o arquivo não está na pasta do vídeo`);
      if (!/^https?:\/\/\S+\.\S+/.test(x.origem || "") && !/^(da pessoa|feita aqui)/i.test(x.origem || ""))
        f.push(`${n}: diga a origem (o link, "da pessoa" ou "feita aqui")`);
      if (curto(x.momento, 4)) f.push(`${n}: diga em que momento do vídeo entra`);
      if (curto(x.vi, 25)) f.push(`${n}: abra e conte o que aparece nela`);
      else if (vistas.has(linhaPor(x.vi))) f.push(`${n}: a descrição é cópia de outra`);
      else vistas.add(linhaPor(x.vi));
    }
    return f;
  },

  roteiro(dir) {
    const f = [],
      t = ler(join(dir, "roteiro.txt")),
      palavras = t.split(/\s+/).filter(Boolean).length,
      j = json(join(dir, "fatos.json"));
    if (palavras < 80) f.push(`o roteiro tem ${palavras} palavras: curto demais para gravar`);
    const buraco = t.match(/\[[^\]\n]*\]/);
    if (buraco) f.push(`o roteiro ainda tem um buraco para preencher: ${buraco[0].slice(0, 60)}`);
    if (!Array.isArray(j?.fatos)) return [...f, "falta o fatos.json, com a fonte de cada afirmação"];
    if (!j.fatos.length && curto(j.sem_fatos, 40))
      f.push('nenhum fato com fonte. Se é só opinião ou história da pessoa, explique em "sem_fatos"');
    const corrido = linhaPor(t);
    for (const x of j.fatos) {
      const n = `"${String(x.trecho || "sem trecho").slice(0, 60)}"`;
      if (curto(x.trecho, 8) || !corrido.includes(linhaPor(x.trecho)))
        f.push(`${n}: esse trecho não está no roteiro`);
      if (!/^https?:\/\/\S+\.\S+/.test(x.fonte || "") && !/^da pessoa/i.test(x.fonte || ""))
        f.push(`${n}: falta o link da fonte`);
      if (curto(x.confere, 15)) f.push(`${n}: escreva o que a fonte diz`);
    }
    return f;
  },

  narracao: (dir) => (gravacaoDe(dir) ? [] : ["falta a gravação da voz"]),

  encaixe(dir) {
    const voz = gravacaoDe(dir),
      t = ler(join(dir, "voz-e-roteiro.md"));
    if (!voz) return ["falta a gravação da voz"];
    const f = [];
    if (curto(t, 120)) f.push("falta o voz-e-roteiro.md, com o que mudou, sobrou ou faltou");
    else if (!/\d+:\d{2}/.test(t)) f.push("o voz-e-roteiro.md precisa dizer o minuto de cada ponto");
    const falta = medido(dir, "encaixe", voz);
    if (falta) return [...f, ...falta];
    const m = json(join(conferencia(dir, "encaixe"), "medidas.json"));
    if (!m.palavras) f.push("a transcrição veio vazia");
    if (m.fala_ate < m.som_ate * 0.9) f.push("a transcrição parou antes do fim da gravação");
    if (m.repetiu) f.push("a transcrição travou repetindo a mesma frase");
    if (!existsSync(join(conferencia(dir, "encaixe"), "palavras.txt")))
      f.push("falta o palavras.txt, com o tempo de cada palavra");
    return f;
  },

  ...Object.fromEntries(COM_PREVIA.map((e) => [e, (dir) => comPrevia(dir, e)])),

  thumb(dir) {
    const f = [],
      capas = pasta(join(dir, "capas")).filter((x) => /\.png$/i.test(x)),
      titulos = ler(join(dir, "titulos.md"))
        .split("\n")
        .map((l) => l.match(/^\s*\d+[.)]\s+(.+)/)?.[1].trim())
        .filter(Boolean),
      descricao = ler(join(dir, "descricao.txt"));
    if (capas.length < 3) f.push(`são ${capas.length} capas: precisa de 3, em PNG`);
    for (const c of capas) {
      const m = medidasDoPng(join(dir, "capas", c));
      if (m?.[0] !== 1280 || m?.[1] !== 720) f.push(`${c} precisa ter 1280 por 720`);
    }
    f.push(...descricoes(json(join(dir, "capas", "vi.json")), capas, "capas/vi.json"));
    if (new Set(titulos.map(linhaPor)).size < 3)
      f.push("faltam 3 títulos diferentes, numerados, no titulos.md");
    for (const t of titulos) if (t.length > 100) f.push(`título passa de 100 letras: ${t.slice(0, 50)}…`);
    if (curto(descricao, 80)) f.push("falta a descricao.txt");
    else if (/\[[^\]\n]*\]/.test(descricao)) f.push("a descricao.txt ainda tem buraco para preencher");
    return f;
  },

  publicacao: () => [],

  depois(dir) {
    const t = ler(join(dir, "aprendizados.md"));
    if (curto(t, 150)) return ["falta o aprendizados.md, com o que levar para o próximo vídeo"];
    return /\d/.test(t) ? [] : ["o aprendizados.md não cita nenhum número"];
  },
};

/** O que falta nesta etapa. Lista vazia: passou. */
export function falta(dir, etapa) {
  if (!Object.hasOwn(ETAPAS, etapa)) return ["não conheço essa etapa"];
  try {
    return ETAPAS[etapa](dir);
  } catch (e) {
    return [`não consegui conferir: ${e.message}`];
  }
}

/** Anota a etapa no projeto.json. Só anota se passou no muro. Devolve o que falta. */
export function fechar(dir, etapa, { pedeAprovacao = false, aprovado = false, escolha = "" } = {}) {
  const f = falta(dir, etapa);
  if (f.length) return f;
  const arq = join(dir, "projeto.json"),
    p = json(arq);
  if (!p) return ["o projeto.json sumiu ou está quebrado"];
  const jaAprovado = p.etapas?.[etapa] === "concluido";
  p.etapas = {
    ...p.etapas,
    [etapa]: pedeAprovacao && !aprovado && !jaAprovado ? "aguardando_aprovacao" : "concluido",
  };
  if (escolha) p.escolhas = { ...p.escolhas, [etapa]: escolha }; // a capa e o título que a pessoa quis
  writeFileSync(arq + ".novo", JSON.stringify(p, null, 1));
  renameSync(arq + ".novo", arq);
  return [];
}

/** Confere, na ordem, todas as etapas de um pedido e anota as que passaram. Devolve o que falta. */
export function conferirCadeia(dir, cadeia, { pedeOk, nomeDe, resultado = "" }) {
  const f = [];
  for (const e of cadeia) {
    const l = fechar(dir, e, { pedeAprovacao: pedeOk(e) });
    f.push(...l.map((x) => `${nomeDe(e)}: ${x}`));
    if (l.length) break; // as próximas dependem desta
  }
  // parou no meio para perguntar: a etapa continua aberta, e não há entrega para conferir
  return /\[ESTUDIO:\s*precisa/i.test(resultado || "") ? [] : f;
}
