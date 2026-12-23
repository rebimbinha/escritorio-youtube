// O Arquivo: tudo que o canal já tem guardado, com nome de gente. Só leitura, e só o que está nesta lista pode ser aberto.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import { CANAL, PROJETO, TECNICO } from "./base.mjs";
import { tipoDe } from "./entrega.mjs";
import { lerRefs } from "./perfil.mjs";
import { semAcento } from "../publico/chamar.js";
const P = (...p) => join(PROJETO, ...p),
  arquivos = (d, re) => {
    try {
      return readdirSync(d, { withFileTypes: true })
        .filter((x) => x.isFile() && re.test(x.name))
        .map((x) => join(d, x.name));
    } catch {
      return [];
    }
  };
const limpo = (t) =>
    t
      .replace(/[*`#>|]+/g, "")
      .replace(/\s+/g, " ")
      .trim(),
  bonito = (f) => {
    const t = basename(f, extname(f)).replace(/[_-]+/g, " ");
    return t[0].toUpperCase() + t.slice(1);
  };
const item = (f, extra = {}) => {
  const s = statSync(f, { throwIfNoEntry: false });
  return s?.isFile() && tipoDe(f)
    ? {
        onde: relative(PROJETO, f).replaceAll("\\", "/"),
        tipo: tipoDe(f),
        em: Math.round(s.mtimeMs),
        tam: s.size,
        nome: bonito(f),
        diz: "",
        ...extra,
      }
    : null;
};
const itens = (l) => l.map((x) => (Array.isArray(x) ? item(x[0], x[1]) : item(x))).filter(Boolean);
const PAPEIS = {
  "pauta.md": "Assunto",
  "imagens.md": "Imagens e fontes",
  "roteiro.txt": "Roteiro",
  "voz-e-roteiro.md": "Sua voz contra o roteiro",
  "titulos.md": "Títulos e descrição",
  "aprendizados.md": "O que aprendemos",
};
const doVideo = (v) => {
  const d = join(TECNICO, v.id),
    t = arquivos(d, /\.(md|txt)$/i),
    papel = Object.keys(PAPEIS);
  return {
    id: v.id,
    titulo: v.titulo,
    publicado: v.publicado,
    emProducao: v.emProducao,
    capas: itens(arquivos(join(d, "capas"), /\.(png|jpe?g|webp)$/i)),
    docs: itens(
      papel
        .map((n) => join(d, n))
        .filter((f) => t.includes(f))
        .map((f) => [f, { nome: PAPEIS[basename(f)] }]),
    ),
    outros: itens(t.filter((f) => !papel.includes(basename(f)))),
    filme: null,
  };
};
let abertos = [];
export function acervo(videos) {
  const refs = lerRefs().filter((r) => !r.fora && r.arquivo),
    de = (t) =>
      itens(
        refs
          .filter((r) => r.tipo === t)
          .map((r, i) => [
            join(CANAL, r.arquivo),
            { nome: r.nota || `Referência ${i + 1}`, diz: (r.tags || []).join(", ") },
          ]),
      );
  const d = {
    videos: videos.map(doVideo),
    estantes: [
      {
        id: "regras",
        nome: "O jeito do canal",
        diz: "O guia que a equipe lê antes de cada trabalho.",
        itens: itens([[join(CANAL, "estilo.md"), { nome: "Estilo do canal" }]]),
      },
      {
        id: "licoes",
        nome: "O que aprendemos",
        diz: "As lições de cada vídeo.",
        itens: itens(videos.map((v) => [join(TECNICO, v.id, "aprendizados.md"), { nome: v.titulo }])),
      },
      { id: "capas", nome: "Capas de referência", diz: "As que você guardou.", itens: de("capa") },
      {
        id: "movimento",
        nome: "Animações de referência",
        diz: "Textos, efeitos e transições de que você gostou.",
        itens: de("movimento"),
      },
      {
        id: "sons",
        nome: "Sons de referência",
        diz: "Efeitos e músicas de que você gostou.",
        itens: de("som"),
      },
    ],
  };
  abertos = [
    ...d.videos.flatMap((v) => [...v.capas, ...v.docs, ...v.outros]),
    ...d.estantes.flatMap((e) => e.itens),
  ].map((x) => P(x.onde));
  return d;
}
// o estilo é da pessoa e abre sempre; o resto, só depois que o acervo mostrou
export const liberados = () => [join(CANAL, "estilo.md"), ...abertos];
export function procurar(d, q) {
  const alvo = semAcento(q).trim();
  if (alvo.length < 2) return [];
  const saida = [],
    vistos = new Set();
  for (const x of [
    ...d.videos.flatMap((v) => [...v.docs, ...v.outros, ...v.capas].map((y) => ({ ...y, de: v.titulo }))),
    ...d.estantes.flatMap((e) => e.itens.map((y) => ({ ...y, de: e.nome }))),
  ]) {
    if (vistos.has(x.onde)) continue;
    vistos.add(x.onde);
    const noNome = semAcento(`${x.nome} ${x.diz} ${x.de}`).includes(alvo);
    let trecho = null,
      vezes = 0;
    if (x.tipo === "texto") {
      let cru = "";
      try {
        cru = readFileSync(P(x.onde), "utf8");
      } catch {
        /* sumiu */
      }
      for (const l of cru.split(/\r?\n/)) {
        const i = semAcento(l).indexOf(alvo);
        if (i < 0) continue;
        vezes++;
        trecho ??= (i > 60 ? "…" : "") + limpo(l.slice(Math.max(0, i - 60), i + 130));
      }
    }
    if (noNome || vezes) saida.push({ ...x, trecho, vezes, peso: (noNome ? 50 : 0) + Math.min(vezes, 20) });
  }
  return saida.sort((a, b) => b.peso - a.peso).slice(0, 60);
}
