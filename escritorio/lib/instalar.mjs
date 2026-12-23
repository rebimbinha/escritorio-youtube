// Instala os programas que faltam. Só roda com o clique da pessoa, um por vez, e só o que está nesta lista.
// Quase tudo vem pelo winget, o instalador da Microsoft que já existe no Windows. O Whisper não está lá: vem do site oficial, com a impressão digital conferida.
// O OpenCV e o earshot são peças do Python: ficam só na pasta ferramentas/python/, sem mexer em outro Python do computador.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { PROJETO, erro } from "./base.mjs";
import { ouvidoEm } from "./voz.mjs";

const loja = (id) => ({ loja: id });
export const RECEITAS = {
  claude: loja("Anthropic.ClaudeCode"),
  codex: loja("OpenAI.Codex"),
  antigravity: loja("Google.AntigravityCLI"),
  corte: loja("ArtCraft.FilmCraft"),
  conversor: loja("Gyan.FFmpeg"),
  busca: loja("yt-dlp.yt-dlp"),
  gravador: loja("Audacity.Audacity"),
  animacao: { npm: "hyperframes" },
  capas: loja("ArtCraft.PhotoCraft"),
  oficina: { python: ["opencv-python-headless", "numpy", "scipy", "pillow"] },
  // a versão é fixa: sempre o mesmo código, o que nós usamos
  sons: {
    python: ["https://github.com/Leonxlnx/earshot/archive/7a7f7c5c70d4a763a1eca4b3666af7c77e313f97.zip"],
  },
  ouvido: { whisper: true },
};
const WHISPER = {
  programa: {
    url: "https://github.com/ggml-org/whisper.cpp/releases/download/v1.9.2/whisper-bin-x64.zip",
    sha256: "49dcc16de826f20bd53d44f947a1ae49dfa81f86cad67a64d80820cb192d674a",
  },
  idioma: {
    url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-small.bin",
    sha256: "1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b",
  },
};

export const argsDaLoja = (id) => [
  "install",
  "--id",
  id,
  "--exact",
  "--source",
  "winget",
  "--accept-package-agreements",
  "--accept-source-agreements",
  "--disable-interactivity",
];
const rodar = (exe, args) =>
  new Promise((ok) =>
    execFile(
      exe,
      args,
      { windowsHide: true, timeout: 30 * 60e3, maxBuffer: 50e6, encoding: "utf8" },
      (e, saida, queixa) =>
        ok({ codigo: e ? e.code : 0, falhou: !!e, texto: `${saida || ""}\n${queixa || ""}`.trim() }),
    ),
  );

/** O Windows guarda o caminho dos programas novos, mas quem já está aberto não vê. Aqui o escritório lê de novo. */
async function lerCaminhos() {
  const lugares = [
    "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment",
    "HKCU\\Environment",
  ];
  const novos = [];
  for (const l of lugares) {
    const { texto } = await rodar("reg.exe", ["query", l, "/v", "Path"]);
    const v = /REG_(?:EXPAND_)?SZ\s+(.+)/.exec(texto)?.[1] || "";
    novos.push(...v.split(";").map((p) => p.trim().replace(/%([^%]+)%/g, (t, n) => process.env[n] ?? t)));
  }
  process.env.PATH = [
    ...new Set([...(process.env.PATH || "").split(delimiter), ...novos].filter(Boolean)),
  ].join(delimiter);
}

async function daLoja(id) {
  const r = await rodar("winget.exe", argsDaLoja(id));
  if (r.codigo === "ENOENT") throw erro("Este Windows não tem o instalador da Microsoft. Baixe você mesmo.");
  return r;
}
async function doNpm(nome) {
  const npm = join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  if (!existsSync(npm)) throw erro("Não achei o npm, que vem junto com o Node. Instale o Node de novo.");
  return rodar(process.execPath, [npm, "install", "--global", nome]);
}

/** O Python da equipe: uma cópia só do escritório. */
export const CASA_PYTHON = join(PROJETO, "ferramentas", "python");
const PYTHON = join(CASA_PYTHON, "Scripts", "python.exe");
export const temPeca = (...caminho) => existsSync(PYTHON) && existsSync(join(CASA_PYTHON, ...caminho));
const pythonDoWindows = () =>
  ["Python313", "Python312"]
    .flatMap((v) => [
      join(process.env.LOCALAPPDATA || "", "Programs", "Python", v, "python.exe"),
      join(process.env.ProgramFiles || "C:\\Program Files", v, "python.exe"),
    ])
    .find(existsSync);
async function doPython(pecas, andar) {
  if (!existsSync(PYTHON)) {
    let base = pythonDoWindows();
    if (!base) {
      andar("Python");
      await daLoja("Python.Python.3.13");
      base = pythonDoWindows();
    }
    if (!base) throw erro("Não consegui instalar o Python. Tente de novo ou baixe você mesmo.");
    const r = await rodar(base, ["-m", "venv", CASA_PYTHON]);
    if (r.falhou) throw erro("Não consegui preparar a pasta do Python.");
  }
  andar("instalando");
  return rodar(PYTHON, ["-m", "pip", "install", "--disable-pip-version-check", "--no-input", ...pecas]);
}

export async function baixar({ url, sha256 }, destino, andar = () => {}) {
  const parte = destino + ".parte";
  try {
    const r = await fetch(url);
    if (!r.ok) throw erro("O site não entregou o arquivo. Tente de novo mais tarde.");
    const total = Number(r.headers.get("content-length")) || 0,
      conta = createHash("sha256");
    let foi = 0;
    await pipeline(
      Readable.fromWeb(r.body),
      async function* (pedacos) {
        for await (const p of pedacos) {
          conta.update(p);
          foi += p.length;
          if (total) andar(Math.floor((foi / total) * 100));
          yield p;
        }
      },
      createWriteStream(parte),
    );
    if (conta.digest("hex") !== sha256)
      throw erro("O arquivo baixado não é igual ao original. Não instalei, por segurança.");
    renameSync(parte, destino);
  } catch (e) {
    rmSync(parte, { force: true });
    throw e;
  }
}
async function doWhisper(andar) {
  const casa = join(homedir(), "whisper.cpp"),
    modelos = join(casa, "models"),
    tem = ouvidoEm();
  mkdirSync(modelos, { recursive: true });
  if (!tem.exe) {
    const zip = join(casa, "whisper-bin-x64.zip");
    await baixar(WHISPER.programa, zip, (n) => andar(`programa ${n}%`));
    const tar = join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"),
      r = await rodar(tar, ["-xf", zip, "-C", casa]);
    if (r.falhou) throw erro("Não consegui abrir o arquivo do Whisper.");
  }
  if (!tem.modelo)
    await baixar(WHISPER.idioma, join(modelos, "ggml-small.bin"), (n) => andar(`idioma ${n}%`));
  const { exe } = ouvidoEm();
  if (exe && (await rodar(exe, ["--help"])).falhou) {
    andar("peça do Windows"); // num Windows novo falta uma peça da Microsoft que o Whisper usa
    await daLoja("Microsoft.VCRedist.2015+.x64");
    if ((await rodar(exe, ["--help"])).falhou) throw erro("O Whisper foi instalado, mas não abriu.");
  }
}

const andamento = new Map(); // id -> { indo, fase, erro }
let vez = Promise.resolve();
export const situacao = (id) => andamento.get(id) || null;
/** Põe na fila. `tem` confere no fim: vale o que está no computador, não o que o instalador disse. */
export function instalar(id, tem) {
  const receita = Object.hasOwn(RECEITAS, id) && RECEITAS[id];
  if (!receita) throw erro("Não conheço esse programa.", 404);
  if (process.platform !== "win32") throw erro("Por enquanto, só instalo no Windows. Baixe você mesmo.");
  if (andamento.get(id)?.indo) return vez;
  const a = { indo: true, fase: "na fila" };
  andamento.set(id, a);
  vez = vez.then(async () => {
    a.fase = "instalando";
    try {
      if (receita.loja) a.log = (await daLoja(receita.loja)).texto;
      else if (receita.npm) a.log = (await doNpm(receita.npm)).texto;
      else if (receita.python) a.log = (await doPython(receita.python, (f) => (a.fase = f))).texto;
      else await doWhisper((f) => (a.fase = f));
      await lerCaminhos();
      if (!tem()) throw erro("Não deu certo. Tente de novo ou baixe você mesmo.");
      andamento.delete(id);
    } catch (e) {
      console.error(`Instalar ${id}: ${e.message}\n${(a.log || "").slice(-1500)}`);
      andamento.set(id, {
        indo: false,
        erro: e.codigo ? e.message : "A internet falhou no meio. Tente de novo.",
      });
    }
  });
  return vez;
}
