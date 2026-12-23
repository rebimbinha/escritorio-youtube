// Os programas que a equipe usa: o que este computador já tem e o que falta. Quem instala é o instalar.mjs.
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { IAS } from "./ias.mjs";
import { instalar, situacao, temPeca } from "./instalar.mjs";
import { temOuvido } from "./voz.mjs";
const noCaminho = (n) =>
  (process.env.PATH || "")
    .split(delimiter)
    .some((d) => d && [".exe", ".cmd", ""].some((e) => existsSync(join(d, n + e))));
const pf = process.env.ProgramFiles || "C:\\Program Files";
export const FERRAMENTAS = [
  {
    id: "ia",
    nome: "A sua IA",
    papel: "Quem pensa",
    faz: "Escreve, pesquisa e comanda as outras ferramentas.",
    tem: (ia) => !!IAS[ia].achar(),
  },
  {
    id: "corte",
    nome: "FilmCraft",
    papel: "A mesa de edição",
    faz: "É onde o vídeo é montado e onde você assiste.",
    site: "https://getartcraft.com/apps/filmcraft",
    tem: () => existsSync(join(pf, "FilmCraft", "filmcraft.exe")),
  },
  {
    id: "animacao",
    nome: "HyperFrames",
    papel: "As letras animadas",
    faz: "Desenha tudo que se mexe na tela.",
    site: "https://hyperframes.heygen.com",
    tem: () => noCaminho("hyperframes"),
  },
  {
    id: "oficina",
    nome: "OpenCV",
    papel: "O olho da equipe",
    faz: "Dá movimento às imagens e passa o marca-texto. Vem com o Python.",
    site: "https://opencv.org",
    tem: () => ["cv2", "numpy", "scipy", "PIL"].every((p) => temPeca("Lib", "site-packages", p)),
  },
  {
    id: "capas",
    nome: "PhotoCraft",
    papel: "O ateliê das capas",
    faz: "Monta a capa em camadas, para você poder mudar depois.",
    site: "https://getartcraft.com/apps/photocraft",
    tem: () => existsSync(join(pf, "PhotoCraft", "photocraft.exe")),
  },
  {
    id: "sons",
    nome: "earshot",
    papel: "A caixa de sons",
    faz: "Cria os efeitos de som do vídeo a partir de uma descrição.",
    site: "https://github.com/Leonxlnx/earshot",
    tem: () => temPeca("Scripts", "earshot.exe"),
  },
  {
    id: "conversor",
    nome: "FFmpeg",
    papel: "O conversor",
    faz: "Abre e junta qualquer arquivo de vídeo ou som.",
    site: "https://ffmpeg.org/download.html",
    tem: () => noCaminho("ffmpeg"),
  },
  {
    id: "busca",
    nome: "yt-dlp",
    papel: "A busca",
    faz: "Acha os canais de que você gosta e traz os vídeos para estudar.",
    site: "https://github.com/yt-dlp/yt-dlp",
    tem: () => noCaminho("yt-dlp"),
  },
  {
    id: "ouvido",
    nome: "Whisper",
    papel: "O ouvido",
    faz: "Escuta a sua gravação e escreve o que você falou.",
    site: "https://github.com/ggml-org/whisper.cpp/releases/tag/v1.9.2",
    tem: temOuvido,
  },
  {
    id: "gravador",
    nome: "Audacity",
    papel: "O gravador",
    faz: "Grava a sua voz com o microfone.",
    site: "https://www.audacityteam.org/download/",
    tem: () => existsSync(join(pf, "Audacity", "Audacity.exe")),
  },
];
const receita = (f, ia) => (f.id === "ia" ? ia : f.id);
export const conferir = (fingir, ia) =>
  FERRAMENTAS.map(({ tem, ...f }) => ({
    ...f,
    nome: f.id === "ia" ? IAS[ia].nome : f.nome,
    site: f.id === "ia" ? IAS[ia].site : f.site,
    tem: fingir ? false : tem(ia),
    ...(({ indo, fase, erro }) => ({ indo, fase, erro }))(situacao(receita(f, ia)) || {}),
  }));
/** Só o que falta e a pessoa pediu com um clique. */
export function porNoLugar(ids, ia) {
  for (const f of FERRAMENTAS)
    if (ids.includes(f.id) && !f.tem(ia)) instalar(receita(f, ia), () => f.tem(ia));
}
