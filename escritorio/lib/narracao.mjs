// A cabine: guarda a gravação que o dono entregou na pasta do vídeo. Uma gravação nunca troca a outra.
import { execFile } from "node:child_process";
import { copyFileSync, createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { CANAL, TECNICO, erro, listar } from "./base.mjs";
const SOM = [".wav", ".mp3", ".m4a", ".ogg", ".flac", ".mp4", ".mov", ".webm"],
  pasta = (v) => join(TECNICO, v, "voz");
export const gravacoes = (video) =>
  listar(pasta(video))
    .map((nome) => {
      const s = statSync(join(pasta(video), nome));
      return { nome, tam: s.size, em: s.mtimeMs };
    })
    .sort((a, b) => b.em - a.em);
function lugar(video, ext) {
  mkdirSync(pasta(video), { recursive: true });
  let f;
  for (let i = 1; existsSync((f = join(pasta(video), `gravacao-${i}${ext}`))); i++);
  return f;
}
export function receber(req, video, nome) {
  const ext = extname(String(nome || "")).toLowerCase();
  if (!SOM.includes(ext)) throw erro("Preciso de um arquivo de som ou de vídeo, como WAV, MP3 ou MP4.", 415);
  const arq = lugar(video, ext);
  return new Promise((ok, ruim) => {
    let n = 0;
    const s = createWriteStream(arq);
    req.on("data", (d) => (n += d.length));
    req.on("error", () => ruim(erro("A gravação não chegou inteira. Tente de novo.")));
    s.on("error", () => ruim(erro("Não consegui guardar a gravação.")));
    s.on("finish", () =>
      n ? ok({ nome: arq.split(/[\\/]/).pop() }) : ruim(erro("Esse arquivo está vazio.")),
    );
    req.pipe(s);
  });
}
export function exemplo(video) {
  // cinco segundos de silêncio, para o ensaio andar sem microfone
  const n = 16000 * 5 * 2,
    b = Buffer.alloc(44 + n);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n, 40);
  const arq = lugar(video, ".wav");
  writeFileSync(arq, b);
  return { nome: arq.split(/[\\/]/).pop() };
}
/** Uma cópia da voz fora da pasta do vídeo, onde a IA não mexe. */
export function guardarCopia(video, { nome, arquivo }) {
  const d = join(CANAL, "gravacoes-guardadas", video);
  mkdirSync(d, { recursive: true });
  if (!existsSync(join(d, nome))) copyFileSync(arquivo, join(d, nome));
}
export function buscar(nome, video) {
  const g = gravacoes(video).find((x) => x.nome === nome);
  if (!g) throw erro("Não achei essa gravação. Entregue o arquivo de novo.", 404);
  const arquivo = join(pasta(video), nome);
  return new Promise((ok) =>
    execFile(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arquivo],
      { windowsHide: true, timeout: 20000 },
      (_e, s) => ok({ nome, arquivo, segundos: Math.round(parseFloat(s) || 0) }),
    ),
  );
}
