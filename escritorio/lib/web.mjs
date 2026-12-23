// O básico da página: tipos de arquivo, cabeçalhos de segurança, ler pedidos e mandar arquivos.

import { erro } from "./base.mjs";
import { timingSafeEqual } from "node:crypto";
import { extname } from "node:path";
import { createReadStream, readFileSync } from "node:fs";
export const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".ogg": "audio/ogg",
  ".ttf": "font/ttf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};
export const SEGURANCA = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store",
  "Permissions-Policy": "microphone=(self), camera=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
export const json = (res, dados, codigo = 200) => {
  res.writeHead(codigo, { ...SEGURANCA, "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(dados));
};
export const bruto = (req, max) =>
  new Promise((ok, nao) => {
    const p = [];
    let n = 0;
    req.on("data", (d) => {
      n += d.length;
      if (n > max) {
        nao(erro("Pedido grande demais.", 413));
        req.destroy();
      } else p.push(d);
    });
    req.on("end", () => ok(Buffer.concat(p)));
    req.on("error", nao);
  });
export const corpo = async (req, max) => {
  let j;
  try {
    j = JSON.parse((await bruto(req, max)).toString("utf8") || "{}");
  } catch (e) {
    throw e.codigo ? e : erro("Pedido inválido.");
  }
  if (!j || typeof j !== "object") throw erro("Pedido inválido.");
  return j;
};
export const igual = (a, b) => {
  const x = Buffer.from(String(a || "")),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export const texto = (v, max) => {
  if (v === undefined || v === null || v === "") return "";
  if (typeof v !== "string") throw erro("Texto inválido.");
  return v
    .replace(/[\u0000-\u0009\u000b-\u001f]/g, " ")
    .trim()
    .slice(0, max);
};

export function mandarArquivo(req, res, a) {
  // com pedaços, para o vídeo poder avançar
  const tipo = TIPOS[extname(a.arq).toLowerCase()];
  if (!tipo) return json(res, { erro: "Esse arquivo só abre no programa dele." }, 415);
  if (a.tipo === "texto") {
    res.writeHead(200, { ...SEGURANCA, "Content-Type": tipo });
    return res.end(readFileSync(a.arq).subarray(0, 400e3));
  }
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ""),
    ini = m ? Number(m[1]) : 0,
    fim = m && m[2] ? Math.min(Number(m[2]), a.tam - 1) : a.tam - 1;
  if (ini > fim) {
    res.writeHead(416, SEGURANCA);
    return res.end();
  }
  res.writeHead(m ? 206 : 200, {
    ...SEGURANCA,
    "Cache-Control": "private, max-age=60",
    "Content-Type": tipo,
    "Accept-Ranges": "bytes",
    "Content-Length": fim - ini + 1,
    ...(m ? { "Content-Range": `bytes ${ini}-${fim}/${a.tam}` } : {}),
  });
  const f = createReadStream(a.arq, { start: ini, end: fim });
  f.on("error", () => res.destroy());
  res.on("close", () => f.destroy());
  f.pipe(res);
}
