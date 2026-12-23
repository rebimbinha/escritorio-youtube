// As três IAs que podem trabalhar aqui. Cada uma sabe: onde está o programa dela, como começar, como contar o que faz e como saber do login.
// Todas são traduzidas para o mesmo formato de recados, o do Claude Code. O resto do escritório não sabe qual está trabalhando.
import { execFile, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { NOME_CANAL, PROJETO } from "./base.mjs";

const NO_WINDOWS = process.platform === "win32";
const pastas = () => (process.env.PATH || "").split(delimiter).filter(Boolean);
const primeiro = (l) => l.find((f) => f && existsSync(f)) || null;
const noCaminho = (nome) => primeiro(pastas().map((d) => join(d, NO_WINDOWS ? nome + ".exe" : nome)));

const NEGAR = [
  "AskUserQuestion",
  `Edit(/${NOME_CANAL}/referencias/**)`,
  "Edit(/escritorio/**)",
  "Edit(/fluxo/**)",
  "Bash(rm *)",
  "Bash(rmdir *)",
  "Bash(del *)",
  "PowerShell(Remove-Item *)",
];
// Codex e Antigravity trabalham com a pasta do vídeo como área protegida: precisam saber onde está o resto.
const situar = (o) =>
  `${o.aviso}\n\nA raiz do projeto é ${PROJETO.replaceAll("\\", "/")}. Todos os caminhos do pedido partem dela${o.soLe ? "" : ", mas você só pode escrever na pasta do vídeo, que é onde você está"}. Leia o AGENTS.md da raiz antes de começar.\n\nO PEDIDO\n`;

// os recados no formato comum
const usou = (name, input) => ({
  type: "assistant",
  message: { content: [{ type: "tool_use", name, input }] },
});
const disse = (text) => ({ type: "assistant", message: { content: [{ type: "text", text }] } });
const comecou = (session_id) => ({ type: "system", subtype: "init", session_id });
const acabou = (result, erro, gasto) => ({
  type: "result",
  subtype: erro ? "error" : "success",
  is_error: !!erro,
  result,
  modelUsage: { ia: gasto },
});

function tradutorDoCodex() {
  let texto = "",
    queixa = "";
  const vistos = new Set();
  return (e) => {
    const i = e.item || {};
    if (e.type === "thread.started") return [comecou(e.thread_id)];
    if (e.type === "error") queixa = String(e.message || "");
    if (e.type === "turn.failed")
      return [acabou(String(e.error?.message || queixa || "A IA parou no meio."), true, {})];
    if (e.type === "turn.completed") {
      const u = e.usage || {},
        relido = u.cached_input_tokens || 0;
      return [
        acabou(texto, false, {
          inputTokens: Math.max(0, (u.input_tokens || 0) - relido),
          cacheReadInputTokens: relido,
          outputTokens: u.output_tokens || 0,
        }),
      ];
    }
    if (!/^item\.(started|completed)$/.test(e.type)) return [];
    if (i.type === "agent_message") {
      if (e.type !== "item.completed" || !i.text) return [];
      texto = i.text;
      return [disse(i.text)];
    }
    if (vistos.has(i.id)) return []; // já contado quando começou
    const m = {
      command_execution: () => usou("Bash", { command: String(i.command || "") }),
      web_search: () => i.query && usou("WebSearch", { query: i.query }),
      file_change: () => usou("Edit", { file_path: String(i.changes?.[0]?.path || "") }),
      mcp_tool_call: () => usou(`mcp__${i.server || "x"}__${i.tool || "ferramenta"}`, {}),
    }[i.type]?.();
    if (!m) return [];
    vistos.add(i.id);
    return [m];
  };
}

function tradutorDoAntigravity() {
  let falando = "";
  const vistos = new Set();
  return (e) => {
    if (e.event === "init") return [comecou(e.conversation_id || e.init?.conversation_id)];
    if (e.event === "result") {
      const r = e.result || {},
        u = r.usage || {},
        ruim = r.status !== "SUCCESS";
      return [
        acabou(String((ruim && r.error) || r.response || ""), ruim, {
          inputTokens: u.input_tokens || 0,
          cacheReadInputTokens: u.cache_read_tokens || 0,
          outputTokens: u.output_tokens || 0,
        }),
      ];
    }
    const s = e.event === "step_update" && e.step_update;
    if (!s) return [];
    if (s.step_type === "agent_response") {
      const d = s.text_delta || "";
      if (s.state !== "DONE") {
        falando += d;
        return [];
      }
      const t = d.length >= falando.length && d.startsWith(falando) ? d : falando + d; // o fim pode trazer o texto todo ou só o resto
      falando = "";
      return t.trim() ? [disse(t)] : [];
    }
    if (s.step_type !== "tool" || vistos.has(s.step_index)) return [];
    vistos.add(s.step_index);
    const p = s.tool_info?.parameters || {},
      nome = String(s.tool_name || s.tool_info?.name || "ferramenta");
    return [nome === "run_command" ? usou("Bash", { command: String(p.CommandLine || "") }) : usou(nome, {})];
  };
}

export const IAS = {
  claude: {
    nome: "Claude Code",
    site: "https://claude.com/claude-code",
    pergunta: true, // pede licença na tela, um a um
    provaAbertos: true, // conta quais arquivos e páginas abriu
    achar() {
      const f = primeiro([
        join(homedir(), ".local", "bin", NO_WINDOWS ? "claude.exe" : "claude"),
        noCaminho("claude"),
      ]);
      return f && [f, []];
    },
    comando: (o) => ({
      cwd: PROJETO,
      entrada: o.porEntrada ? o.pedido : "",
      args: [
        "-p",
        ...(o.porEntrada ? [] : [o.pedido]),
        "--output-format",
        "stream-json",
        "--verbose",
        ...(o.sessao ? ["--resume", o.sessao] : []),
        "--mcp-config",
        JSON.stringify({ mcpServers: { estudio: o.ponte } }),
        "--permission-prompt-tool",
        "mcp__estudio__perguntar_ao_dono",
        "--append-system-prompt",
        o.aviso,
        ...(o.cerebro
          ? [
              "--model",
              o.cerebro.modelo,
              "--effort",
              o.cerebro.esforco,
              "--settings",
              JSON.stringify({ ultracode: o.cerebro.ultra }),
            ]
          : []),
        "--name",
        o.titulo,
        "--disallowedTools",
        ...NEGAR,
        ...(o.soLe ? ["--allowedTools", "WebSearch", "WebFetch"] : []), // o clique já autorizou olhar a internet, e mais nada
      ],
    }),
    tradutor: () => (e) => [e],
    entrar: ["auth", "login"],
    logado: async ([exe, antes]) => {
      const { saida } = await perguntar(exe, [...antes, "auth", "status"]);
      try {
        return JSON.parse(saida).loggedIn === true;
      } catch {
        return null; // sem resposta: não atrapalha
      }
    },
  },

  codex: {
    nome: "Codex",
    site: "https://developers.openai.com/codex/cli",
    pergunta: false,
    provaAbertos: false,
    achar() {
      // no Windows o npm instala um .cmd, que só abre pelo shell. Aqui vai direto no programa que ele chama.
      const js = primeiro(
        pastas().map((d) => join(d, "node_modules", "@openai", "codex", "bin", "codex.js")),
      );
      const f = noCaminho("codex");
      return f ? [f, []] : js && [process.execPath, [js]];
    },
    comando: (o) => ({
      cwd: o.pasta,
      entrada: o.sessao ? o.pedido : situar(o) + o.pedido,
      args: [
        "exec",
        "--json",
        "--skip-git-repo-check",
        "--ignore-user-config", // sem as ferramentas extras da pessoa: elas rodam fora da área protegida e podem publicar
        "--sandbox",
        o.soLe ? "read-only" : "workspace-write",
        "-C",
        o.pasta,
        "-c",
        "web_search=live",
        "-c",
        `model_reasoning_effort=${o.cerebro?.esforco === "max" ? "xhigh" : o.cerebro?.esforco || "medium"}`,
        ...(o.internet && !o.soLe ? ["-c", "sandbox_workspace_write.network_access=true"] : []),
        ...(o.sessao ? ["resume", o.sessao] : []),
        "-",
      ],
    }),
    tradutor: tradutorDoCodex,
    entrar: ["login"],
    logado: async ([exe, antes]) => (await perguntar(exe, [...antes, "login", "status"])).codigo === 0,
  },

  antigravity: {
    nome: "Antigravity",
    site: "https://antigravity.google",
    pergunta: false,
    provaAbertos: false,
    achar() {
      const f = primeiro([
        noCaminho("agy"),
        join(homedir(), ".local", "bin", NO_WINDOWS ? "agy.exe" : "agy"),
      ]);
      return f && [f, []];
    },
    comando: (o) => ({
      cwd: o.soLe ? o.vazia : o.pasta, // para só ler, ela começa numa pasta vazia: escrever fora dela é negado
      entrada: "",
      args: [
        "-p",
        o.sessao ? o.pedido : situar(o) + o.pedido,
        "--output-format",
        "stream-json",
        "--sandbox",
        ...(o.cerebro ? ["--effort", o.cerebro.esforco] : []),
        ...(o.sessao ? ["--conversation", o.sessao] : []),
      ],
    }),
    tradutor: tradutorDoAntigravity,
    entrar: [],
    logado: async () => null, // o programa não tem como perguntar; se faltar, o trabalho avisa
  },
};

export const iaValida = (id) => (Object.hasOwn(IAS, id) ? id : "claude");

function perguntar(exe, args) {
  return new Promise((ok) =>
    execFile(exe, args, { windowsHide: true, timeout: 15000, encoding: "utf8" }, (e, saida) =>
      ok({ codigo: e ? (typeof e.code === "number" ? e.code : -1) : 0, saida: saida || "" }),
    ),
  );
}

/** Abre a janela de login do próprio programa. Quem entra é a pessoa; o escritório não vê nem guarda nada. */
export function abrirLogin(id) {
  const ia = IAS[id],
    p = ia.achar();
  if (!p) return false;
  const [exe, antes] = p;
  if (NO_WINDOWS)
    spawn(
      "cmd.exe",
      ["/c", "start", "Entrar na conta da IA", "cmd.exe", "/k", "call", exe, ...antes, ...ia.entrar],
      {
        cwd: PROJETO,
        detached: true,
        stdio: "ignore",
      },
    ).unref();
  return NO_WINDOWS;
}
