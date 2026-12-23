// O que o computador tem e o que falta. Só olha: não instala nem muda nada.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { IAS } from "./ias.mjs";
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
    tem: () => existsSync(join(pf, "FilmCraft", "filmcraft.exe")),
  },
  {
    id: "animacao",
    nome: "HyperFrames",
    papel: "As letras animadas",
    faz: "Desenha tudo que se mexe na tela.",
    tem: () => noCaminho("hyperframes"),
  },
  {
    id: "conversor",
    nome: "FFmpeg",
    papel: "O conversor",
    faz: "Abre e junta qualquer arquivo de vídeo ou som.",
    tem: () => noCaminho("ffmpeg"),
  },
  {
    id: "busca",
    nome: "yt-dlp",
    papel: "A busca",
    faz: "Acha os canais de que você gosta e traz os vídeos para estudar.",
    tem: () => noCaminho("yt-dlp"),
  },
  {
    id: "ouvido",
    nome: "Whisper",
    papel: "O ouvido",
    faz: "Escuta a sua gravação e escreve o que você falou.",
    tem: () => existsSync(join(homedir(), "whisper.cpp", "whisper-cli.exe")) || noCaminho("whisper"),
  },
  {
    id: "gravador",
    nome: "Audacity",
    papel: "O gravador",
    faz: "Grava a sua voz com o microfone.",
    tem: () => existsSync(join(pf, "Audacity", "Audacity.exe")),
  },
];
export const conferir = (fingir, ia) =>
  FERRAMENTAS.map(({ tem, ...f }) => ({
    ...f,
    nome: f.id === "ia" ? IAS[ia].nome : f.nome,
    tem: fingir ? false : tem(ia),
  }));
