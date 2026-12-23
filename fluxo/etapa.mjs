// Confere uma etapa do vídeo e, com --fechar, anota que ela acabou. Sem prova, não fecha.
//   node fluxo/etapa.mjs <video> <etapa>            mostra a ficha e o que falta
//   node fluxo/etapa.mjs <video> <etapa> --fechar   fecha, se não faltar nada
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { IDS, TECNICO, lerEtapas } from "../escritorio/lib/base.mjs";
import { idsDeVideo } from "../escritorio/lib/videos.mjs";
import { DA_PESSOA, falta, fechar } from "../escritorio/lib/provas.mjs";

const [video, etapa] = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  querFechar = process.argv.includes("--fechar");
const sair = (texto, codigo = 1) => {
  console.log(texto);
  process.exit(codigo);
};

if (!idsDeVideo().includes(video))
  sair(`Não conheço o vídeo "${video || ""}". Os que existem: ${idsDeVideo().join(", ") || "nenhum"}`);
if (!IDS.includes(etapa)) sair(`Não conheço a etapa "${etapa || ""}". As que existem: ${IDS.join(", ")}`);
if (querFechar && DA_PESSOA.includes(etapa)) sair("Essa etapa é da pessoa. Quem fecha é o escritório.");

const dir = join(TECNICO, video),
  pedeAprovacao = lerEtapas().etapas.find((e) => e.id === etapa).aprovacao;
if (!querFechar) {
  const ficha = fileURLToPath(new URL(`etapas/${etapa}.md`, import.meta.url));
  if (existsSync(ficha)) console.log(readFileSync(ficha, "utf8"));
}
const f = querFechar ? fechar(dir, etapa, { pedeAprovacao }) : falta(dir, etapa);
if (f.length) sair(`${querFechar ? "NÃO FECHOU" : "AINDA FALTA"}:\n- ${f.join("\n- ")}`, querFechar ? 1 : 0);
sair(
  !querFechar
    ? "Não falta nada. Pode fechar com --fechar."
    : pedeAprovacao
      ? "Fechada. Agora espera a aprovação da pessoa, no escritório."
      : "Fechada.",
  0,
);
