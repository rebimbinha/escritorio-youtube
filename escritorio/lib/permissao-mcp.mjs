// Ponte entre o Claude Code e o jogo: cada pedido de permissão vira uma pergunta na tela do dono.
// Fala MCP por entrada e saída padrão (uma mensagem JSON por linha). Não decide nada sozinha; se o jogo sumir, a resposta é "não".
import http from "node:http";
import { createInterface } from "node:readline";

const manda = (o) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...o }) + "\n");
const FERRAMENTA = {
  name: "perguntar_ao_dono",
  description: "Mostra ao dono do canal um pedido de permissão e espera a resposta dele.",
  inputSchema: {
    type: "object",
    properties: { tool_name: { type: "string" }, input: { type: "object" }, tool_use_id: { type: "string" } },
    required: ["tool_name", "input"],
  },
};
const perguntar = (a) =>
  new Promise((ok) => {
    const nao = (m) => ok({ behavior: "deny", message: m });
    const corpo = JSON.stringify({ ferramenta: a.tool_name, entrada: a.input || {} });
    const r = http.request(
      {
        host: "127.0.0.1",
        port: Number(process.env.ESTUDIO_PORTA),
        path: "/interno/permissao",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(corpo),
          "X-Estudio-Trabalho": process.env.ESTUDIO_CHAVE || "",
        },
      },
      (res) => {
        let t = "";
        res.setEncoding("utf8");
        res.on("data", (d) => (t += d));
        res.on("end", () => {
          try {
            const j = JSON.parse(t);
            res.statusCode === 200 && j.behavior ? ok(j) : nao("O estúdio recusou o pedido.");
          } catch {
            nao("O estúdio não respondeu direito.");
          }
        });
      },
    );
    r.on("error", () => nao("O estúdio foi fechado antes de o dono responder."));
    r.end(corpo);
  });
const entrada = createInterface({ input: process.stdin });
entrada.on("line", async (l) => {
  let m;
  try {
    m = JSON.parse(l);
  } catch {
    return;
  }
  if (m.id === undefined) return;
  if (m.method === "initialize")
    return manda({
      id: m.id,
      result: {
        protocolVersion: m.params?.protocolVersion || "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "estudio", version: "1.0.0" },
      },
    });
  if (m.method === "tools/list") return manda({ id: m.id, result: { tools: [FERRAMENTA] } });
  if (m.method === "ping") return manda({ id: m.id, result: {} });
  if (m.method === "tools/call" && m.params?.name === FERRAMENTA.name)
    return manda({
      id: m.id,
      result: {
        content: [{ type: "text", text: JSON.stringify(await perguntar(m.params.arguments || {})) }],
      },
    });
  manda({ id: m.id, error: { code: -32601, message: "Não conheço esse pedido." } });
});
entrada.on("close", () => process.exit(0));
