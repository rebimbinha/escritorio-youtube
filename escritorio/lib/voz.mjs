// Fala vira texto aqui mesmo, com o Whisper instalado no computador. O som não vai para a internet e some depois de escrito.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { PROJETO, erro } from "./base.mjs";

const casa = join(homedir(), "whisper.cpp"),
  acha = (l) => l.find(existsSync) || null;
const EXE = () =>
  acha([
    join(casa, "whisper-cli.exe"),
    join(casa, "Release", "whisper-cli.exe"),
    join(casa, "build", "bin", "Release", "whisper-cli.exe"),
    join(casa, "build", "bin", "whisper-cli"),
  ]);
const MODELO = () =>
  acha(
    ["ggml-small.bin", "ggml-medium.bin", "ggml-base.bin", "ggml-large-v3-turbo.bin"].flatMap((m) => [
      join(casa, "models", m),
      join(PROJETO, "ferramentas", "modelos", m),
    ]),
  );
export const ouvido = () => (EXE() && MODELO() ? { exe: EXE(), modelo: MODELO() } : null);
export const ouvidoEm = () => ({ exe: EXE(), modelo: MODELO() });
export const temOuvido = () => !!ouvido();
let ocupado = false;
export async function transcrever(som, pastaTmp, palavras = "") {
  if (som.length < 44 || som.toString("latin1", 0, 4) !== "RIFF" || som.toString("latin1", 8, 12) !== "WAVE")
    throw erro("O som não chegou direito. Tente de novo.");
  if (!temOuvido())
    throw erro(
      "Falta instalar o Whisper, que é o meu ouvido: ele está na lista de programas, no menu Mais. Por enquanto, clique no campo e aperte Windows + H: o próprio Windows escreve o que você fala.",
      501,
    );
  if (ocupado) throw erro("Ainda estou escrevendo a fala anterior. Um instante.", 409);
  ocupado = true;
  mkdirSync(pastaTmp, { recursive: true });
  const f = join(pastaTmp, `fala-${process.pid}.wav`);
  try {
    writeFileSync(f, som);
    const t = await new Promise((ok, nao) =>
      execFile(
        EXE(),
        [
          "-m",
          MODELO(),
          "-l",
          "pt",
          "-nt",
          "-np",
          "-t",
          "8",
          "-sns",
          "--prompt",
          `${palavras ? palavras + ", " : ""}canal, vídeo, roteiro, capa, edição, YouTube, FilmCraft.`,
          "-f",
          f,
        ],
        { windowsHide: true, timeout: 180000, encoding: "utf8" },
        (e, s) => (e ? nao(erro("Não consegui escrever a sua fala. Tente de novo ou digite.", 500)) : ok(s)),
      ),
    );
    const limpo = t.replace(/\s+/g, " ").trim();
    if (!limpo || /^(\[.*\]|\(.*\)|Legendas? (pela|por) .*|Obrigad[oa]\.?|E aí\.?)$/i.test(limpo))
      throw erro("Não ouvi nada. Confira o microfone e fale de novo.", 422);
    return limpo;
  } finally {
    ocupado = false;
    rmSync(f, { force: true });
  }
}
