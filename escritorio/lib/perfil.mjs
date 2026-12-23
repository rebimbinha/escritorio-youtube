// O que o dono contou ao Mestre e as referências que ele juntou. Tudo em meu-canal/, em arquivos que dá para abrir.
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { randomBytes } from "node:crypto";
import { extname, join } from "node:path";
import { CANAL, PROJETO, ajustarEquipe, erro, lerJson } from "./base.mjs";

const ARQ = () => join(CANAL, "perfil.json"),
  REFS = () => join(CANAL, "referencias", "referencias.json");
const CAMPOS = [
  "nivel",
  "tema",
  "temaId",
  "publico",
  "aparecer",
  "tamanho",
  "tom",
  "nome",
  "cor",
  "boneco",
  "canais",
  "sons",
  "ritmo",
  "cartela",
  "capa",
  "cores",
  "notas",
  "ia",
  "ferramentas",
  "vistos",
  "conversa",
  "ouvido",
  "jeito",
  "caminho",
  "pesquisa",
  "estudo",
];
export const TIPOS_REF = { capa: ["imagem"], movimento: ["imagem", "video"], som: ["som", "video"] };
const TIPO = {
  "image/png": [".png", "imagem"],
  "image/jpeg": [".jpg", "imagem"],
  "image/webp": [".webp", "imagem"],
  "video/mp4": [".mp4", "video"],
  "video/webm": [".webm", "video"],
  "audio/mpeg": [".mp3", "som"],
  "audio/wav": [".wav", "som"],
  "audio/ogg": [".ogg", "som"],
};
const guarda = (f, d) => {
  mkdirSync(join(f, ".."), { recursive: true });
  writeFileSync(f + ".novo", JSON.stringify(d, null, 1));
  renameSync(f + ".novo", f);
};
const limpo = (v, n = 0) =>
  typeof v === "string"
    ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").slice(0, 1500)
    : typeof v === "boolean" || Number.isFinite(v)
      ? v
      : n > 3
        ? null
        : Array.isArray(v)
          ? v.slice(0, 40).map((x) => limpo(x, n + 1))
          : v && typeof v === "object"
            ? Object.fromEntries(
                Object.entries(v)
                  .slice(0, 30)
                  .map(([k, x]) => [k.slice(0, 40), limpo(x, n + 1)]),
              )
            : null;

export const lerPerfil = () => {
  const p = lerJson(ARQ()) || {};
  return {
    passo: String(p.passo || ""),
    concluido: p.concluido === true,
    respostas: p.respostas && typeof p.respostas === "object" ? p.respostas : {},
  };
};
export const acertarEquipe = () => ajustarEquipe(lerPerfil().respostas.aparecer === "personagem");
export function mudarPerfil({ passo, respostas = {}, concluido }) {
  const p = lerPerfil();
  if (typeof passo === "string" && /^[a-z]{0,20}$/.test(passo)) p.passo = passo;
  if (concluido === true) p.concluido = true;
  if (respostas && typeof respostas === "object")
    for (const k of CAMPOS)
      if (Object.hasOwn(respostas, k))
        p.respostas[k] =
          k === "conversa"
            ? String(respostas[k] ?? "")
                .replace(/[\u0000-\u0008\u000b-\u001f]/g, " ")
                .slice(0, 5000)
            : limpo(respostas[k]);
  if (p.respostas.cor && !/^#[0-9a-f]{6}$/i.test(p.respostas.cor)) delete p.respostas.cor;
  guarda(ARQ(), p);
  acertarEquipe();
  return p;
}
export const lerRefs = () => {
  const l = lerJson(REFS());
  return Array.isArray(l) ? l : [];
};
const visiveis = () => lerRefs().filter((r) => !r.fora);
export function receberRef(req, tipo, nome) {
  // o arquivo que o dono colou, arrastou ou escolheu
  const t = TIPO[String(req.headers["content-type"]).split(";")[0]];
  if (!TIPOS_REF[tipo]) throw erro("Não conheço esse tipo de referência.");
  if (!t || !TIPOS_REF[tipo].includes(t[1]))
    throw erro(
      tipo === "capa"
        ? "Aqui eu só entendo imagem: PNG, JPG ou WEBP."
        : tipo === "som"
          ? "Aqui eu só entendo som ou vídeo: MP3, WAV, OGG ou MP4."
          : "Aqui eu só entendo imagem ou vídeo: PNG, JPG, MP4 ou WEBM.",
      415,
    );
  const pasta = join(CANAL, "referencias", tipo === "capa" ? "capas" : tipo === "som" ? "sons" : "movimento"),
    id = randomBytes(6).toString("hex"),
    arq = join(pasta, `${tipo}-${id}${t[0]}`);
  mkdirSync(pasta, { recursive: true });
  return new Promise((ok, ruim) => {
    let n = 0;
    const s = createWriteStream(arq),
      falha = (m, c) => {
        s.destroy();
        req.unpipe(s);
        ruim(erro(m, c));
      };
    req.on("data", (d) => {
      n += d.length;
      if (n > 150e6) falha("Esse arquivo é grande demais. Um trecho de até 30 segundos já basta.", 413);
    });
    req.on("error", () => falha("O arquivo não chegou inteiro. Tente de novo."));
    s.on("error", () => falha("Não consegui guardar esse arquivo."));
    s.on("finish", () => {
      if (!n) return ruim(erro("Esse arquivo está vazio."));
      const r = {
        id,
        tipo,
        forma: t[1],
        arquivo: arq.slice(CANAL.length + 1).replaceAll("\\", "/"),
        nome: String(nome || "").slice(0, 80),
        nota: "",
        tags: [],
        em: Date.now(),
      };
      guarda(REFS(), [...lerRefs(), r]);
      ok(r);
    });
    req.pipe(s);
  });
}
export function linkRef({ tipo, link, trecho }) {
  if (!TIPOS_REF[tipo]) throw erro("Não conheço esse tipo de referência.");
  const l = String(link || "").trim();
  if (!/^https?:\/\/[^\s<>"]{4,300}$/.test(l))
    throw erro("Isso não parece um link. Copie o endereço inteiro, começando com https.");
  const r = {
    id: randomBytes(6).toString("hex"),
    tipo,
    forma: "link",
    link: l,
    trecho: String(trecho || "").slice(0, 60),
    nota: "",
    tags: [],
    em: Date.now(),
  };
  guarda(REFS(), [...lerRefs(), r]);
  return r;
}
export function mudarRef({ id, nota, tags, fora }) {
  // tirar só esconde: o arquivo continua na pasta e dá para desfazer
  const l = lerRefs(),
    r = l.find((x) => x.id === id);
  if (!r) throw erro("Não achei essa referência.", 404);
  if (typeof nota === "string") r.nota = nota.slice(0, 300);
  if (Array.isArray(tags)) r.tags = tags.slice(0, 8).map((x) => String(x).slice(0, 40));
  if (typeof fora === "boolean") r.fora = fora;
  guarda(REFS(), l);
  return r;
}
export function arquivoRef(id) {
  const r = lerRefs().find((x) => x.id === id);
  if (!r?.arquivo) return null;
  const arq = join(CANAL, r.arquivo),
    s = statSync(arq, { throwIfNoEntry: false });
  return s && { arq, tam: s.size, tipo: extname(arq) };
}

export const DIZ = {
  nivel: { nunca: "Nunca editei", pouco: "Já mexi um pouco", canal: "Já tenho canal" },
  publico: {
    fas: "Quem já gosta do assunto",
    novos: "Quem está começando agora",
    todos: "Qualquer pessoa curiosa",
  },
  aparecer: { voz: "Só a voz", rosto: "O rosto e a voz", personagem: "Um personagem e a voz" },
  tamanho: { curto: "Curto, em pé, até 1 minuto", medio: "De 5 a 8 minutos", longo: "De 10 a 20 minutos" },
  tom: { amigo: "Conversa de amigo", direto: "Direto ao ponto", suspense: "Com suspense" },
  ritmo: {
    calmo: "Calmo: imagem na tela por uns 5 segundos",
    medio: "Equilibrado: troca a cada 3 segundos",
    rapido: "Acelerado: troca a cada 1 ou 2 segundos",
  },
  cartela: { limpa: "Limpa", papel: "Recorte de papel", impacto: "Impacto" },
  capa: { grande: "Uma coisa bem grande", dupla: "Dois lados", misterio: "Mistério" },
  sons: {
    impacto: "Impacto",
    passagem: "Passagem",
    estalo: "Estalo",
    suspense: "Suspense",
    trilha: "Música de fundo",
  },
};
// as regras que saíram dos canais de que a pessoa gosta; o que ela mudou depois vale mais
const doEstudo = (r) =>
  !r.estudo?.itens?.length
    ? ""
    : `## O estilo, a partir dos canais de que você gosta\n${r.estudo.exemplo ? "EXEMPLO DO ENSAIO: estas regras não vieram de canal nenhum.\n" : ""}${r.estudo.resumo}\n\n${r.estudo.itens
        .map((i) => {
          const meu = r.jeito?.["estudo-" + i.id];
          return `### ${i.nome}\n${meu ? `O dono pediu assim, e isto vale mais: ${meu}\nBase das referências: ` : ""}${i.regra}${i.porque ? ` Motivo: ${i.porque}` : ""}${i.de && i.de !== "exemplo" ? ` (de ${i.de})` : ""}`;
        })
        .join("\n\n")}\n\nQuadros, falas e medidas de cada canal: pasta referencias/estudo/.\n\n`;
export function escreverEstilo() {
  // o guia que a equipe lê antes de cada trabalho
  const { respostas: r } = lerPerfil(),
    refs = visiveis(),
    d = (k) => {
      const a = DIZ[k][r[k]],
        b = r.jeito?.[k];
      return a && b ? `${a}. Nas palavras do dono: ${b}` : b || a || "ainda não decidido";
    },
    linha = (x) =>
      `- ${x.arquivo || x.link}${x.trecho ? ` (${x.trecho})` : ""}${x.tags?.length ? `: ${x.tags.join(", ")}` : ""}${x.nota ? `. ${x.nota}` : ""}`,
    grupo = (t, n) => {
      const l = refs.filter((x) => x.tipo === t);
      return `\n### ${n}\n${l.length ? l.map(linha).join("\n") : "- nenhuma ainda"}\n`;
    };
  const txt = `# Estilo do canal ${r.nome || "(sem nome ainda)"}\n\nEscrito pelo Mestre com as suas respostas. Pode mudar à vontade: a equipe lê este arquivo antes de cada trabalho.\n\n## O canal\n- Assunto: ${r.tema || "ainda não decidido"}\n${r.caminho?.nome ? `- Caminho escolhido: ${r.caminho.nome}. ${r.caminho.porque || ""}\n` : ""}- Para quem: ${d("publico")}\n- Como aparece: ${d("aparecer")}\n- Tamanho dos vídeos: ${d("tamanho")}\n- Jeito de falar: ${d("tom")}\n- Cor: ${r.cor || "ainda não decidida"}\n\n${doEstudo(r)}## O jeito de editar\n- Ritmo: ${d("ritmo")}\n- Letras e quadros animados: ${d("cartela")}\n- Capa: ${d("capa")}\n- Sons: ${
    (r.sons || [])
      .map((x) => DIZ.sons[x])
      .filter(Boolean)
      .join(", ") || "ainda não decidido"
  }\n${r.cores?.length ? `- Cores que mais aparecem nas capas guardadas: ${r.cores.join(", ")}\n` : ""}${r.conversa ? `\n## Como o dono contou o canal\n${r.conversa}\n` : ""}${r.notas ? `\n## O que mais o dono disse\n${r.notas}\n` : ""}${[
    ["aula-apoio", "Imagens de apoio"],
    ["aula-cortes", "Cortes"],
    ["aula-camera", "Câmera"],
    ["aula-motion", "Letras animadas"],
    ["aula-vfx", "Efeitos"],
    ["aula-som", "Som"],
    ["aula-legenda", "Legendas"],
    ["capas", "Sobre as capas"],
    ["movimento", "Sobre letras e efeitos"],
    ["sons", "Sobre o som"],
    ["canais", "Sobre os canais de que gosta"],
  ]
    .filter(([k]) => r.jeito?.[k])
    .map(([k, n]) => `\n### ${n}, nas palavras do dono\n${r.jeito[k]}\n`)
    .join(
      "",
    )}\n## Referências\nServem para entender o gosto. Aprender o jeito, nunca copiar.\n\n### Canais\n${
    (r.canais || [])
      .filter((c) => c.link)
      .map(
        (c) =>
          `- ${c.nome && c.nome !== c.link ? c.nome + " " : ""}${c.link}${c.gosto?.length ? `: ${c.gosto.join(", ")}` : ""}`,
      )
      .join("\n") || "- nenhum ainda"
  }\n${grupo("capa", "Capas")}${grupo("movimento", "Animações e efeitos")}${grupo("som", "Sons")}`;
  mkdirSync(CANAL, { recursive: true });
  writeFileSync(join(CANAL, "estilo.md"), txt);
  return txt;
}
export function recomecar() {
  // só no ensaio: guarda o que havia e começa vazio, sem apagar nada
  if (!existsSync(CANAL)) return;
  const d = join(PROJETO, "ensaios-guardados");
  mkdirSync(d, { recursive: true });
  renameSync(CANAL, join(d, new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")));
  acertarEquipe();
}
