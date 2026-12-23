// O que dá para ver no YouTube sem conta, sem cookie e sem insistir: canais, vídeos, capas e o vídeo em si.
// Recusou uma vez, descansa: o programa nunca tenta passar por cima do "você é um robô?".
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CANAL, erro, lerJson } from "./base.mjs";
import { rodar } from "./medir.mjs";

const DESCANSO = 12 * 3600e3;
const ARQ = () => join(CANAL, "referencias", "estudo", "descanso.json");
const RECUSA = /not a bot|HTTP Error 429|Too Many Requests|captcha/i;
const ID_CANAL = /^UC[\w-]{22}$/,
  ID_VIDEO = /^[\w-]{11}$/;
export const naoDeixou = () => Date.now() - (lerJson(ARQ())?.em || 0) < DESCANSO;

async function ytdlp(args, op) {
  try {
    const { saida } = await rodar(
      "yt-dlp",
      ["--no-config", "--no-warnings", "--js-runtimes", "node", "--socket-timeout", "20", ...args],
      op,
    );
    return saida;
  } catch (e) {
    if (e.code === "ENOENT") throw erro("Falta o yt-dlp, que é quem busca os vídeos.", 501);
    if (RECUSA.test(e.message)) {
      mkdirSync(join(ARQ(), ".."), { recursive: true });
      writeFileSync(ARQ(), JSON.stringify({ em: Date.now() }));
      throw Object.assign(erro("O YouTube não deixou baixar agora.", 429), { recusou: true });
    }
    throw erro("O YouTube não respondeu. Confira a internet e tente de novo.", 502);
  }
}
const lista = async (url, n, op) =>
  JSON.parse(await ytdlp(["--flat-playlist", "-J", "--playlist-items", `1-${n}`, "--", url], op)).entries ||
  [];

/** Procura pelo nome, do jeito que a pessoa falou. Devolve os mais parecidos, o melhor primeiro. */
export async function acharCanal(pedido, op) {
  const link = /(?:youtube\.com\/)?(@[\w.-]{3,60})|youtube\.com\/channel\/(UC[\w-]{22})/i.exec(pedido),
    nome = link?.[1] || pedido;
  const achados = await lista(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(link?.[2] || nome)}&sp=EgIQAg%3D%3D`,
    5,
    op,
  );
  const certo = (e) => link?.[1] && e.uploader_id?.toLowerCase() === link[1].toLowerCase();
  return achados
    .filter((e) => ID_CANAL.test(e.channel_id || ""))
    .sort((a, b) => !!certo(b) - !!certo(a))
    .map((e) => ({
      id: e.channel_id,
      nome: String(e.title || e.channel).slice(0, 80),
      arroba: e.uploader_id || "",
      inscritos: e.channel_follower_count || null,
      foto: String(e.thumbnails?.at(-1)?.url || "").replace(/^\/\//, "https://"),
    }));
}

/** Os vídeos que foram muito além do normal daquele canal. */
export async function destaques(canal, { curto = false, op } = {}) {
  if (!ID_CANAL.test(canal)) throw erro("Não conheço esse canal.");
  const v = (
    await lista(`https://www.youtube.com/channel/${canal}/${curto ? "shorts" : "videos"}`, 60, op)
  ).filter((e) => ID_VIDEO.test(e.id) && e.view_count > 0);
  const ordem = v.map((e) => e.view_count).sort((a, b) => a - b),
    normal = ordem[ordem.length >> 1] || 1;
  return {
    normal,
    olhados: v.length,
    videos: v
      .map((e) => ({
        id: e.id,
        titulo: String(e.title).slice(0, 140),
        vistas: e.view_count,
        vezes: +(e.view_count / normal).toFixed(1),
        dura: e.duration || null,
      }))
      .filter((e) => curto || (e.dura > 60 && e.dura < 40 * 60))
      .sort((a, b) => b.vezes - a.vezes)
      .slice(0, 8),
  };
}

export async function baixarVideo(id, pasta, op) {
  if (!ID_VIDEO.test(id)) throw erro("Não conheço esse vídeo.");
  mkdirSync(pasta, { recursive: true });
  const f = join(pasta, "video.mp4");
  if (existsSync(f)) return f;
  await ytdlp(
    [
      "-q",
      "--no-playlist",
      "-f",
      "bv*[height<=480]+ba/b[height<=480]",
      "--merge-output-format",
      "mp4",
    ].concat(
      ["--max-filesize", "900M", "-o", join(pasta, "chegando.%(ext)s"), "--"],
      [`https://www.youtube.com/watch?v=${id}`],
    ),
    op,
  );
  renameSync(join(pasta, "chegando.mp4"), f);
  return f;
}

async function imagem(url, arq) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !/(^|\.)(ggpht\.com|ytimg\.com|googleusercontent\.com)$/.test(u.hostname))
    return false;
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  if (!r.ok || !/^image\/jpeg/.test(r.headers.get("content-type") || "")) return false;
  writeFileSync(arq, Buffer.from(await r.arrayBuffer()));
  return true;
}
export const baixarFoto = (url, arq) => imagem(url, arq).catch(() => false);
export const baixarCapa = (id, arq) =>
  ID_VIDEO.test(id)
    ? imagem(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, arq).catch(() => false)
    : Promise.resolve(false);

/** Os 15 vídeos mais novos de um canal, com data e número exatos. É o canal oficial de notícias do YouTube (RSS). */
export async function novidades(canal) {
  if (!ID_CANAL.test(canal)) return [];
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${canal}`, {
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!r?.ok) return [];
  const limpo = (t) =>
    t.replace(
      /&(amp|lt|gt|quot|#39);/g,
      (_, x) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[x],
    );
  return [...(await r.text()).matchAll(/<entry>([\s\S]+?)<\/entry>/g)].map(([, e]) => ({
    id: /<yt:videoId>([\w-]{11})</.exec(e)?.[1],
    titulo: limpo(/<title>([^<]*)</.exec(e)?.[1] || ""),
    em: /<published>([^<]+)</.exec(e)?.[1],
    vistas: Number(/views="(\d+)"/.exec(e)?.[1] || 0),
  }));
}
export const buscarVideos = async (termo, n, op) =>
  (
    await lista(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(termo)}&sp=EgIIAw%3D%3D`, // esta semana
      n,
      op,
    )
  )
    .filter((e) => ID_VIDEO.test(e.id || "") && e.view_count)
    .map((e) => ({
      id: e.id,
      titulo: String(e.title).slice(0, 140),
      canal: e.channel || e.uploader || "",
      vistas: e.view_count,
    }));
