// Em que pé está cada vídeo. Lê meu-canal/videos/<vídeo>/projeto.json.
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CANAL, IDS, TECNICO, existe, lerJson, listar } from "./base.mjs";

const EH_VIDEO = /^\d{4}-\d{2}-\d{2}_[a-z0-9-]+$/,
  OK = ["concluido", "nao_precisa"];
export const idsDeVideo = () =>
  listar(TECNICO).filter((d) => EH_VIDEO.test(d) && existe(join(TECNICO, d, "projeto.json")));
const PUBLICADOS = () => join(CANAL, "publicados.json");
export const marcarPublicado = (id, link) =>
  writeFileSync(
    PUBLICADOS(),
    JSON.stringify(
      { ...(lerJson(PUBLICADOS()) || {}), [id]: { em: new Date().toISOString().slice(0, 10), link } },
      null,
      1,
    ),
  );

export function criarVideo({ titulo, resumo = "" }) {
  const apelido =
    titulo
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40)
      .replace(/-$/, "") || "video";
  const d = new Date(),
    dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let id = `${dia}_${apelido}`;
  for (let n = 2; existe(join(TECNICO, id)); n++) id = `${dia}_${apelido}-${n}`;
  mkdirSync(join(TECNICO, id), { recursive: true });
  writeFileSync(
    join(TECNICO, id, "projeto.json"),
    JSON.stringify({ titulo, criado: d.toISOString(), etapas: { pauta: "concluido" } }, null, 1),
  );
  writeFileSync(join(TECNICO, id, "pauta.md"), `# ${titulo}\n\n${resumo}\n`);
  return id;
}
export async function lerVideos({ ajuste = {} } = {}) {
  // ajuste: andamento de mentira do ensaio
  const publicados = lerJson(PUBLICADOS()) || {},
    ids = idsDeVideo(),
    criado = (id) => lerJson(join(TECNICO, id, "projeto.json"))?.criado || id;
  ids.sort((a, b) => criado(b).localeCompare(criado(a)));
  const producao = ids.find((id) => !publicados[id]);
  return ids.map((id) => {
    const pasta = join(TECNICO, id),
      proj = lerJson(join(pasta, "projeto.json")) || {},
      et = { ...proj.etapas, ...ajuste[id] },
      pub = publicados[id],
      etapas = {};
    IDS.forEach(
      (i) =>
        (etapas[i] = pub
          ? i === "depois" && !OK.includes(et.depois)
            ? et.depois === "aguardando_aprovacao"
              ? "aguardando"
              : "atual"
            : "feito"
          : OK.includes(et[i])
            ? "feito"
            : et[i] === "aguardando_aprovacao"
              ? "aguardando"
              : et[i] === "em_andamento"
                ? "atual"
                : "pendente"),
    );
    const atual = IDS.find((i) => etapas[i] !== "feito") || null;
    if (atual && etapas[atual] === "pendente") etapas[atual] = "atual";
    return {
      id,
      titulo: proj.titulo || id.slice(11).replace(/-/g, " "),
      publicado: pub ? pub.em.split("-").reverse().slice(0, 2).join("/") : null,
      emProducao: id === producao,
      atual,
      etapas,
      como: "",
      gravada: listar(join(pasta, "voz")).length > 0,
      formato: null,
      pedeFormato: false,
      ondeParou: "",
      mudou: statSync(join(pasta, "projeto.json")).mtimeMs,
      pendencias: [],
      grupo: pub ? "publicado" : id === producao ? "producao" : "fila",
    };
  });
}
