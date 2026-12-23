// O que o dono pode conferir: arquivos que o trabalho criou ou apontou. Só leitura.
import { readdirSync, realpathSync, statSync } from "node:fs";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import { PROJETO, TECNICO } from "./base.mjs";

const TIPO = {
  imagem: [".png", ".jpg", ".jpeg", ".webp"],
  video: [".mp4", ".webm"],
  som: [".wav", ".mp3", ".ogg"],
  texto: [".md", ".txt"],
  projeto: [".fcproj", ".pcraft", ".psd"],
};
export const tipoDe = (f) =>
  Object.keys(TIPO).find((t) => TIPO[t].includes(extname(f).toLowerCase())) || null;
const pastas = (video) => [join(TECNICO, video)];
const FORA =
  /[\\/](_lixo|_estado-anterior|_backup|_historico|node_modules|cache|quadros?|frames?|tmp|temp|\.[^\\/]+)([\\/]|$)/i;

// só abre o que está mesmo dentro das pastas do vídeo (ou é a nota do radar) e tem tipo conhecido
export function validar(arq, video, extras = []) {
  try {
    const r = realpathSync(resolve(PROJETO, arq)),
      s = statSync(r),
      b = r.toLowerCase();
    const ok =
      s.isFile() &&
      tipoDe(r) &&
      (extras.some((e) => resolve(e).toLowerCase() === b) ||
        (video && pastas(video).some((p) => b.startsWith(p.toLowerCase() + sep))));
    return ok
      ? {
          arq: r,
          tipo: tipoDe(r),
          nome: basename(r),
          onde: relative(PROJETO, r).replaceAll("\\", "/"),
          tam: s.size,
          em: s.mtimeMs,
        }
      : null;
  } catch {
    return null;
  }
}

function varrer(d, desde, saida, nivel = 0) {
  if (nivel > 5 || saida.length > 400) return;
  let itens = [];
  try {
    itens = readdirSync(d, { withFileTypes: true });
  } catch {
    return;
  }
  for (const i of itens) {
    const f = join(d, i.name);
    if (FORA.test(f.slice(PROJETO.length))) continue;
    if (i.isDirectory()) varrer(f, desde, saida, nivel + 1);
    else if (tipoDe(i.name)) {
      const m = statSync(f, { throwIfNoEntry: false })?.mtimeMs || 0;
      if (m >= desde) saida.push([f, m]);
    }
  }
}

// primeiro o que o funcionário apontou, com a legenda dele; depois o que mudou na pasta enquanto ele trabalhava
export function juntar(video, desde, apontados = [], extras = []) {
  const itens = [],
    tem = new Set(),
    poe = (v, o) => {
      if (v && !tem.has(v.arq)) {
        tem.add(v.arq);
        itens.push({ ...v, ...o });
      }
    };
  for (const a of apontados.slice(0, 24))
    poe(validar(a.arq, video, extras), { legenda: a.legenda, apontado: true });
  if (video && desde) {
    const s = [];
    for (const p of pastas(video)) varrer(p, desde, s);
    s.sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .forEach(([f]) => poe(validar(f, video), { legenda: "" }));
  }
  return itens.slice(0, 48);
}

// o que já existe de cada etapa, para conferir mesmo sem trabalho recente
export const doVideo = (video, entrega) => {
  const s = [];
  for (const c of entrega) {
    const p = resolve(PROJETO, c.replaceAll("{video}", video)),
      d = resolve(p, ".."),
      re = new RegExp(
        "^" +
          basename(p)
            .replace(/[.+^${}()|[\]\\]/g, "\\$&")
            .replaceAll("*", ".*") +
          "$",
        "i",
      );
    try {
      for (const n of readdirSync(d))
        if (re.test(n)) {
          const v = validar(join(d, n), video);
          if (v) s.push({ ...v, legenda: "" });
        }
    } catch {
      /* pasta ainda não existe */
    }
  }
  return s.sort((a, b) => b.em - a.em).slice(0, 24);
};
