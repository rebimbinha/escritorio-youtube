// Mede um vídeo de referência aqui no computador, sem IA: todos os quadros, a fala palavra por palavra e o som.
// No fim, provas() diz o que faltou. Quem usa o resultado só segue se a lista vier vazia.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ouvido } from "./voz.mjs";

const CORTE = 0.28; // diferença entre dois quadros seguidos que conta como troca de imagem
const POR_FOLHA = 30; // 6 por 5
const VIDEO = "video.mp4";
const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const media = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
const naPosicao = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)] ?? null;

/** Roda um programa com lista de argumentos (nunca pelo shell) e devolve o que ele escreveu. */
export function rodar(exe, args, { cwd, vivos, limite = 20 * 60e3 } = {}) {
  return new Promise((ok, nao) => {
    const p = spawn(exe, args, { cwd, windowsHide: true, shell: false, stdio: ["ignore", "pipe", "pipe"] });
    const relogioDeParada = setTimeout(() => p.kill(), limite);
    let saida = "",
      erros = "";
    vivos?.add(p);
    p.stdout.setEncoding("utf8").on("data", (d) => (saida += d));
    p.stderr.setEncoding("utf8").on("data", (d) => (erros = (erros + d).slice(-4e6)));
    const fim = () => {
      clearTimeout(relogioDeParada);
      vivos?.delete(p);
    };
    p.on("error", (e) => {
      fim();
      nao(e);
    });
    p.on("close", (codigo) => {
      fim();
      codigo === 0
        ? ok({ saida, erros })
        : nao(new Error(erros.trim().split("\n").at(-1) || `${exe}: ${codigo}`));
    });
  });
}

async function ficha(cwd, op) {
  const { saida } = await rodar(
    "ffprobe",
    ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries"].concat(
      "stream=nb_read_packets,avg_frame_rate,width,height:format=duration",
      ["-of", "json", VIDEO],
    ),
    { cwd, ...op },
  );
  const j = JSON.parse(saida),
    v = j.streams[0],
    [a, b] = v.avg_frame_rate.split("/").map(Number);
  return {
    duracao: Number(j.format.duration),
    quadros: Number(v.nb_read_packets),
    fps: a / (b || 1),
    largura: v.width,
    altura: v.height,
  };
}

// Compara cada quadro com o anterior. O arquivo quadros.txt guarda a nota de todos eles.
async function quadroAQuadro(cwd, op) {
  await rodar(
    "ffmpeg",
    ["-v", "error", "-y", "-i", VIDEO, "-an", "-vf"].concat(
      "scale=320:-2,select='gte(scene,0)',metadata=print:key=lavfi.scene_score:file=quadros.txt",
      ["-fps_mode", "passthrough", "-f", "null", "-"],
    ),
    { cwd, ...op },
  );
  const quadros = [];
  let tempo = 0;
  for (const linha of readFileSync(join(cwd, "quadros.txt"), "utf8").split("\n")) {
    const t = /pts_time:([\d.]+)/.exec(linha),
      n = /scene_score=([\d.]+)/.exec(linha);
    if (t) tempo = Number(t[1]);
    if (n) quadros.push([tempo, Number(n[1])]);
  }
  return quadros;
}

function acharCortes(quadros) {
  const cortes = [];
  for (const [t, nota] of quadros) if (nota >= CORTE && t - (cortes.at(-1) ?? -1) > 0.2) cortes.push(t);
  return cortes;
}

// Os trechos em que mais coisa se mexe sem trocar de cena: letra entrando, zoom, passagem.
function acharMovimento(quadros, cortes, quantos = 4) {
  const blocos = new Map();
  for (const [t, nota] of quadros) {
    if (nota >= CORTE || cortes.some((c) => Math.abs(c - t) < 0.07)) continue;
    const b = Math.floor(t);
    blocos.set(b, (blocos.get(b) || 0) + nota);
  }
  const escolhidos = [];
  for (const [b] of [...blocos].sort((x, y) => y[1] - x[1])) {
    if (escolhidos.every((e) => Math.abs(e - b) > 12)) escolhidos.push(b);
    if (escolhidos.length === quantos) break;
  }
  return escolhidos.sort((a, b) => a - b);
}

const LETRA = ["C\\:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Helvetica.ttc"].find((f) =>
  existsSync(f.replace("\\", "")),
);
const HORA = LETRA
  ? `,drawtext=fontfile='${LETRA}':text='%{pts\\:hms}':x=6:y=6:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=4`
  : "";

// Folhas para a IA olhar: toda troca de imagem, e nunca mais de 2 segundos sem um quadro (0,5 s na abertura).
async function folhas(cwd, movimento, op) {
  for (const f of readdirSync(cwd)) if (/^(folha|movimento)-.*\.jpg$/.test(f)) rmSync(join(cwd, f));
  const escolhe = `gt(scene,${CORTE})+isnan(prev_selected_t)+gte(t-prev_selected_t,if(lt(t,30),0.5,2))`;
  await rodar(
    "ffmpeg",
    ["-v", "error", "-y", "-i", VIDEO, "-an", "-vf"].concat(
      `select='${escolhe}',scale=300:300:force_original_aspect_ratio=decrease${HORA},tile=6x5:padding=4`,
      ["-fps_mode", "vfr", "-q:v", "4", "folha-%02d.jpg"],
    ),
    { cwd, ...op },
  );
  for (const s of movimento)
    await rodar(
      "ffmpeg",
      ["-v", "error", "-y", "-ss", String(s), "-t", "1.05", "-copyts", "-i", VIDEO, "-an", "-vf"].concat(
        `fps=30,scale=300:300:force_original_aspect_ratio=decrease${HORA},tile=6x5:padding=4`,
        ["-frames:v", "1", "-q:v", "4", `movimento-${String(s).padStart(4, "0")}.jpg`],
      ),
      { cwd, ...op },
    );
  return readdirSync(cwd)
    .filter((f) => /^(folha|movimento)-.*\.jpg$/.test(f))
    .sort();
}

async function som(cwd, op, arquivo = VIDEO) {
  await rodar("ffmpeg", ["-v", "error", "-y", "-i", arquivo, "-vn", "-ac", "1", "-ar", "16000", "fala.wav"], {
    cwd,
    ...op,
  });
  const { erros } = await rodar(
    "ffmpeg",
    [
      "-hide_banner",
      "-nostats",
      "-i",
      arquivo,
      "-vn",
      "-af",
      "silencedetect=n=-38dB:d=0.35,ebur128=framelog=quiet",
    ].concat(["-f", "null", "-"]),
    { cwd, ...op },
  );
  const wav = readFileSync(join(cwd, "fala.wav")),
    amostras = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) >> 1),
    niveis = [];
  for (let i = 0; i + 1600 <= amostras.length; i += 1600) {
    let soma = 0;
    for (let k = i; k < i + 1600; k++) soma += (amostras[k] / 32768) ** 2;
    niveis.push(10 * Math.log10(soma / 1600 + 1e-10));
  }
  const volume = [...erros.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1);
  return {
    volume_lufs: volume ? Number(volume[1]) : null,
    silencios: [...erros.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => ({
      fim: Number(m[1]),
      dura: Number(m[2]),
    })),
    voz_db: Math.round(naPosicao(niveis, 0.6)),
    fundo_db: Math.round(naPosicao(niveis, 0.06)),
  };
}

// Palavra por palavra, com o tempo de cada uma.
async function fala(cwd, op) {
  const o = ouvido();
  if (!o) throw new Error("Falta o Whisper, que é quem escuta a fala.");
  await rodar(
    o.exe,
    [
      "-m",
      o.modelo,
      "-l",
      "auto",
      "-t",
      "8",
      "-np",
      "-sns",
      "-ml",
      "1",
      "-sow",
      "-oj",
      "-of",
      "fala",
      "-f",
      "fala.wav",
    ],
    { cwd, limite: 60 * 60e3, ...op },
  );
  const palavras = JSON.parse(readFileSync(join(cwd, "fala.json"), "utf8"))
    .transcription.map((x) => [x.offsets.from / 1000, x.offsets.to / 1000, x.text.trim()])
    .filter((x) => x[2] && !/^[[(♪]/.test(x[2]));
  writeFileSync(
    join(cwd, "palavras.txt"),
    palavras.map(([a, b, t]) => `${a.toFixed(2)}\t${b.toFixed(2)}\t${t}`).join("\n"),
  );
  // o texto corrido, com o relógio a cada pausa, para a IA ler sem gastar com um número por palavra
  let texto = "",
    ultimo = -9,
    marcou = -99;
  for (const [a, b, t] of palavras) {
    if (a - ultimo > 0.45 || a - marcou > 15) {
      texto += `${texto ? "\n" : ""}[${relogio(a)}]`;
      marcou = a;
    }
    texto += " " + t;
    ultimo = b;
  }
  writeFileSync(join(cwd, "fala.txt"), texto);
  return palavras;
}

/** O que falta para a medição valer. Lista vazia: pode seguir. */
export function provas(m) {
  const f = [];
  if (!(m.quadros_no_arquivo > 0) || m.quadros_medidos < m.quadros_no_arquivo * 0.98)
    f.push(`foram comparados ${m.quadros_medidos} de ${m.quadros_no_arquivo} quadros`);
  if (!m.folhas.some((x) => x.startsWith("folha"))) f.push("faltam as folhas de quadros");
  if (!m.sem_fala && m.fala_ate < m.som_ate * 0.9)
    f.push(`a fala foi escrita até ${relogio(m.fala_ate)}, mas o som vai até ${relogio(m.som_ate)}`);
  if (m.repetiu) f.push("a transcrição travou repetindo a mesma frase");
  return f;
}

function travou(palavras) {
  const l = palavras.map((x) => x[2].toLowerCase());
  let seguidas = 0;
  for (let i = 4; i < l.length; i++) {
    seguidas = l[i] === l[i - 4] && l[i - 1] === l[i - 5] ? seguidas + 1 : 0;
    if (seguidas > 24) return true;
  }
  return false;
}

export async function medir(cwd, { diz = () => {}, vivos } = {}) {
  mkdirSync(cwd, { recursive: true });
  const op = { vivos };
  diz("Comparando todos os quadros");
  const f = await ficha(cwd, op),
    quadros = await quadroAQuadro(cwd, op),
    cortes = acharCortes(quadros),
    movimento = acharMovimento(quadros, cortes);
  diz("Separando os quadros para olhar");
  const imagens = await folhas(cwd, movimento, op);
  diz("Escrevendo a fala, palavra por palavra");
  const s = await som(cwd, op),
    palavras = await fala(cwd, op),
    planos = [0, ...cortes, f.duracao].slice(1).map((t, i, l) => t - (i ? l[i - 1] : 0)),
    falando = palavras.reduce((a, x) => a + Math.max(0, x[1] - x[0]), 0),
    ultimoSilencio = s.silencios.at(-1),
    m = {
      duracao: +f.duracao.toFixed(1),
      quadros_no_arquivo: f.quadros,
      quadros_medidos: quadros.length,
      trocas_de_imagem: cortes.length,
      trocas_por_minuto: +((cortes.length / f.duracao) * 60).toFixed(1),
      trocas_nos_30s_iniciais: cortes.filter((t) => t < 30).length,
      plano_tipico_s: +naPosicao(planos, 0.5).toFixed(1),
      plano_mais_longo_s: +Math.max(...planos).toFixed(1),
      cortes: cortes.map((t) => +t.toFixed(2)),
      momentos_de_movimento: movimento.map(relogio),
      palavras: palavras.length,
      palavras_por_minuto: Math.round(palavras.length / (f.duracao / 60)),
      fala_ate: palavras.at(-1)?.[1] || 0,
      som_ate:
        ultimoSilencio && f.duracao - ultimoSilencio.fim < 0.3
          ? ultimoSilencio.fim - ultimoSilencio.dura
          : f.duracao,
      sem_fala: falando < f.duracao * 0.08,
      repetiu: travou(palavras),
      pausas_maiores_que_1s: s.silencios.filter((x) => x.dura > 1).length,
      pausa_media_s: +media(s.silencios.map((x) => x.dura)).toFixed(2),
      volume_lufs: s.volume_lufs,
      voz_db: s.voz_db,
      fundo_db: s.fundo_db,
      folhas: imagens,
    };
  writeFileSync(join(cwd, "medidas.json"), JSON.stringify(m, null, 1));
  rmSync(join(cwd, "fala.wav"), { force: true });
  return m;
}
/** Só a voz: transcreve palavra por palavra e diz até onde a fala vai. */
export async function medirVoz(cwd, arquivo) {
  mkdirSync(cwd, { recursive: true });
  const s = await som(cwd, {}, arquivo),
    palavras = await fala(cwd, {}),
    duracao = (statSync(join(cwd, "fala.wav")).size - 44) / 32000,
    fim = s.silencios.at(-1),
    m = {
      duracao: +duracao.toFixed(1),
      palavras: palavras.length,
      fala_ate: palavras.at(-1)?.[1] || 0,
      som_ate: fim && duracao - fim.fim < 0.3 ? fim.fim - fim.dura : duracao,
      repetiu: travou(palavras),
      pausas_maiores_que_1s: s.silencios.filter((x) => x.dura > 1).length,
      volume_lufs: s.volume_lufs,
    };
  rmSync(join(cwd, "fala.wav"), { force: true });
  return m;
}

/** Trechos de tela preta, em minuto e segundo. */
export async function telaPreta(cwd) {
  const { erros } = await rodar(
    "ffmpeg",
    ["-hide_banner", "-nostats", "-i", VIDEO, "-an", "-vf", "blackdetect=d=0.15:pix_th=0.06"].concat([
      "-f",
      "null",
      "-",
    ]),
    { cwd },
  );
  return [...erros.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map(
    (m) => `${relogio(Number(m[1]))} (${(m[2] - m[1]).toFixed(1)} s)`,
  );
}
export { relogio, POR_FOLHA };
