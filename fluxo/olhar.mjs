// Mede o que foi feito, para ninguém dizer que conferiu sem conferir.
//   node fluxo/olhar.mjs <video> encaixe                            a gravação, palavra por palavra
//   node fluxo/olhar.mjs <video> montagem|motion|personagem|som     a prévia, quadro a quadro
// O resultado fica em conferencia/<etapa>/, na pasta do vídeo.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TECNICO } from "../escritorio/lib/base.mjs";
import { idsDeVideo } from "../escritorio/lib/videos.mjs";
import { medir, medirVoz, telaPreta } from "../escritorio/lib/medir.mjs";
import { COM_PREVIA, conferencia, gravacaoDe, marcaDe, previaDe } from "../escritorio/lib/provas.mjs";

const [video, etapa] = process.argv.slice(2);
const erro = (t) => {
  console.log(t);
  process.exit(1);
};
if (!idsDeVideo().includes(video)) erro(`Não conheço o vídeo "${video || ""}".`);
if (etapa !== "encaixe" && !COM_PREVIA.includes(etapa))
  erro(`Aqui só se mede: encaixe, ${COM_PREVIA.join(", ")}.`);

const dir = join(TECNICO, video),
  sai = conferencia(dir, etapa),
  arquivo = etapa === "encaixe" ? gravacaoDe(dir) : previaDe(dir, etapa);
if (!arquivo || !existsSync(arquivo))
  erro(
    etapa === "encaixe" ? "Não há gravação na pasta voz/." : `Não achei a prévia em previas/${etapa}.mp4.`,
  );
mkdirSync(sai, { recursive: true });

const de = marcaDe(arquivo);
let m;
try {
  if (etapa === "encaixe") m = await medirVoz(sai, arquivo);
  else {
    copyFileSync(arquivo, join(sai, "video.mp4"));
    m = await medir(sai, { diz: console.log });
    m.pretos = await telaPreta(sai);
  }
} catch (e) {
  erro(`Não consegui medir: ${e.message}`);
}
writeFileSync(join(sai, "medidas.json"), JSON.stringify({ ...m, de }, null, 1));
console.log(`Medido. Está em conferencia/${etapa}/.`);
if (m.folhas)
  console.log(
    `Agora abra uma por uma e conte em conferencia/${etapa}/vi.json o que aparece em cada: ${m.folhas.join(", ")}`,
  );
else console.log(readFileSync(join(sai, "fala.txt"), "utf8"));
