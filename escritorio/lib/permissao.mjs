// Regras do jogo sobre pedidos de permissão. Aqui só se PROÍBE ou se explica; quem permite é o dono, no clique.
import { basename, resolve, sep } from "node:path";
import { CANAL, PROJETO, TECNICO } from "./base.mjs";

const dentro = (arq, pasta) => {
  const a = resolve(PROJETO, arq).toLowerCase(),
    p = resolve(pasta).toLowerCase();
  return a === p || a.startsWith(p + sep);
};
const EDITA = ["Edit", "Write", "NotebookEdit", "MultiEdit"];
const arquivo = (e) => e?.file_path || e?.notebook_path || e?.path || "";
const APAGA =
  /(^|[\s;&|("'])(rm|del|erase|rmdir|rd|unlink|shred|ri)\s|remove-item|clear-content|rmtree|os\.(remove|unlink)|(rm|unlink)Sync|\.unlink\(|--apagar\b|find\b.*-delete/i;
const PUBLICA =
  /publish|video_upload|upload_video|update_video|reply_to_comment|comment_remove|social_post|make_public/i;
const EXPORTA = /(ffmpeg|filmcraft)[\s\S]*final[\\/][^\s"']+[\\/][^"'\\/]*\.mp4/i;

export function proibido(ferramenta, entrada = {}) {
  if (EDITA.includes(ferramenta)) {
    if (dentro(arquivo(entrada), resolve(CANAL, "referencias")))
      return "As suas referências são só para leitura.";
    if (["escritorio", "fluxo"].some((d) => dentro(arquivo(entrada), resolve(PROJETO, d))))
      return "Nenhum trabalho pode mudar o próprio escritório.";
    if (
      /[\\/]voz[\\/]/.test(arquivo(entrada)) ||
      dentro(arquivo(entrada), resolve(CANAL, "gravacoes-guardadas"))
    )
      return "A sua gravação ninguém muda.";
  }
  if (["Bash", "PowerShell"].includes(ferramenta)) {
    const c = String(entrada.command || "");
    if (APAGA.test(c))
      return "O escritório nunca apaga arquivos. Mova para a pasta _lixo do vídeo e avise o dono.";
    if (EXPORTA.test(c))
      return "O escritório nunca renderiza o vídeo final. Quem faz isso é o dono, no programa de edição.";
  }
  if (/^mcp__/.test(ferramenta) && PUBLICA.test(ferramenta))
    return "O escritório nunca publica nada. Quem publica é o dono.";
  return null;
}

// edição de arquivo dentro da pasta do próprio vídeo: única coisa que o dono pode liberar para o trabalho inteiro
export function ehEdicaoDoVideo(ferramenta, entrada, video) {
  return (
    !!video &&
    EDITA.includes(ferramenta) &&
    [resolve(TECNICO, video), resolve(PROJETO, "previas", video)].some((p) => dentro(arquivo(entrada), p))
  );
}

// "deixar sempre" para um comando: só um programa conhecido + um script exato do projeto, sem nada emendado
export function chaveDoComando(ferramenta, entrada = {}) {
  if (ferramenta === "WebSearch")
    return { chave: "WebSearch", texto: "Deixar pesquisar na internet até o fim" };
  if (ferramenta === "Workflow") return { chave: "Workflow", texto: "Deixar montar equipes até o fim" };
  if (ferramenta === "WebFetch") {
    try {
      const h = new URL(entrada.url).hostname;
      return { chave: "site:" + h, texto: `Deixar abrir páginas de ${h} até o fim` };
    } catch {
      return null;
    }
  }
  if (!["Bash", "PowerShell"].includes(ferramenta)) return null;
  const c = String(entrada.command || "").trim();
  if (/[;&|<>`$\n\r(){}]/.test(c)) return null;
  const m = c.match(
    /^(node|python|py)\s+(?:-X utf8\s+)?"?((?:\.\/)?fluxo[\\/][^"\s]+\.(?:mjs|py))"?(?=\s|$)/i,
  );
  if (!m || m[2].includes("..")) return null;
  const script = m[2].replaceAll("\\", "/").replace(/^\.\//, "");
  return {
    chave: `${ferramenta}:${m[1].toLowerCase()} ${script.toLowerCase()}`,
    texto: `Deixar sempre o ${basename(script)} até o fim`,
  };
}

const NOMES = {
    "imagens.md": "a lista de imagens",
    "roteiro.txt": "o roteiro",
    "estilo.md": "o seu estilo",
    "conferencia.md": "a conferência da voz",
  },
  FALA = { "estilo.md": "o seu estilo", "roteiro.txt": "o roteiro", "imagens.md": "a lista de imagens" };
export function explicar(ferramenta, entrada = {}) {
  const arq = arquivo(entrada),
    curto = arq ? basename(arq) : "";
  const cauda = (t, n = 1500) => {
    t = String(t ?? "");
    return t.length > n ? t.slice(0, n) + "\n… (continua, " + t.length + " letras no total)" : t;
  };
  if (ferramenta === "Write")
    return {
      titulo: `Quer guardar ${NOMES[curto] || `o arquivo ${curto}`} na pasta ${/[\\/]videos[\\/]/.test(arq) ? "deste vídeo" : "do escritório"}`,
      detalhe: `${arq}\n\n${cauda(entrada.content)}`,
    };
  if (EDITA.includes(ferramenta))
    return {
      titulo: `Quer mudar um trecho do arquivo ${curto}`,
      detalhe: `${arq}\n\nANTES:\n${cauda(entrada.old_string, 700)}\n\nDEPOIS:\n${cauda(entrada.new_string, 700)}`,
    };
  if (["Bash", "PowerShell"].includes(ferramenta))
    return {
      titulo: "Quer rodar um comando no seu computador",
      porque: String(entrada.description || ""),
      detalhe: cauda(entrada.command, 4000),
    };
  if (ferramenta === "WebFetch")
    return { titulo: "Quer abrir uma página da internet", detalhe: String(entrada.url || "") };
  if (ferramenta === "WebSearch")
    return { titulo: "Quer pesquisar na internet", detalhe: String(entrada.query || "") };
  if (ferramenta === "Skill")
    return {
      titulo: `Quer abrir a receita de trabalho "${entrada.skill || ""}"`,
      detalhe: cauda(JSON.stringify(entrada, null, 1)),
    };
  if (ferramenta === "Workflow")
    return {
      titulo: "Quer montar uma equipe de ajudantes ",
      porque:
        "Várias IAs trabalham ao mesmo tempo nesta parte. Fica mais caprichado e gasta mais do seu plano.",
      detalhe: cauda(JSON.stringify(entrada, null, 1), 4000),
    };
  if (ferramenta === "Read") return { titulo: `Quer ler o arquivo ${curto}`, detalhe: arq };
  const m = ferramenta.match(/^mcp__(.+?)__(.+)$/);
  return {
    titulo: m
      ? `Quer usar a ferramenta "${m[2].replace(/_/g, " ")}"`
      : `Quer usar a ferramenta ${ferramenta}`,
    detalhe: cauda(JSON.stringify(entrada, null, 1)),
  };
}

export function passo(ferramenta, entrada = {}) {
  // frase curta para o balão
  const f = basename(String(arquivo(entrada) || "")).slice(0, 40);
  const m = {
    Read: `Lendo ${FALA[f] || f}`,
    Write: `Escrevendo ${FALA[f] || f}`,
    Edit: `Ajustando ${f}`,
    Bash: entrada.description || "Rodando um comando",
    PowerShell: entrada.description || "Rodando um comando",
    Grep: "Procurando nos arquivos",
    Glob: "Procurando arquivos",
    WebSearch: `Pesquisando: ${entrada.query || ""}`,
    WebFetch: "Abrindo uma página",
    Skill: "Abrindo a receita da etapa",
    Agent: "Chamando um ajudante",
    Task: "Chamando um ajudante",
    Workflow: "Montando uma equipe de ajudantes",
    TodoWrite: "Organizando a lista",
    ToolSearch: "Pegando uma ferramenta",
  }[ferramenta];
  return String(m || `Usando ${ferramenta.replace(/^mcp__.+?__/, "").replace(/_/g, " ")}`).slice(0, 120);
}
