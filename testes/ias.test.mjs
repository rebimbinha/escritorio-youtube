// As três IAs, sem chamar nenhuma: os argumentos que recebem, a tradução do que contam e o muro no fim do trabalho.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { IAS } from "../escritorio/lib/ias.mjs";
import { criarCerebro } from "../escritorio/lib/cerebro.mjs";
import { criarTrabalhos } from "../escritorio/lib/trabalhos.mjs";

const TMP = mkdtempSync(join(tmpdir(), "escritorio-"));
after(() => rmSync(TMP, { recursive: true, force: true }));

const PEDIDO = {
  pedido: 'Faça "isto" & aquilo; $(nada)',
  porEntrada: false,
  soLe: false,
  aviso: "AVISO",
  titulo: "Teste",
  pasta: "/projeto/videos/x",
  vazia: "/vazia",
  cerebro: { modelo: "opus", esforco: "medium", ultra: false },
  ponte: {},
};
const FALAS = {
  codex: [
    { type: "thread.started", thread_id: "conversa-1" },
    { type: "item.started", item: { id: "a", type: "command_execution", command: "ls" } },
    { type: "item.completed", item: { id: "a", type: "command_execution", command: "ls" } },
    { type: "item.completed", item: { id: "b", type: "agent_message", text: "Fiz.\n[ESTUDIO: pronto]" } },
    { type: "turn.completed", usage: { input_tokens: 100, cached_input_tokens: 80, output_tokens: 5 } },
  ],
  antigravity: [
    { event: "init", conversation_id: "conversa-1", init: {} },
    {
      event: "step_update",
      step_update: {
        step_index: 1,
        state: "ACTIVE",
        step_type: "tool",
        tool_name: "run_command",
        tool_info: { parameters: { CommandLine: "ls" } },
      },
    },
    {
      event: "step_update",
      step_update: {
        step_index: 1,
        state: "DONE",
        step_type: "tool",
        tool_name: "run_command",
        tool_info: { parameters: { CommandLine: "ls" } },
      },
    },
    {
      event: "step_update",
      step_update: { step_index: 2, state: "ACTIVE", step_type: "agent_response", text_delta: "Fi" },
    },
    {
      event: "step_update",
      step_update: { step_index: 2, state: "DONE", step_type: "agent_response", text_delta: "z." },
    },
    {
      event: "result",
      result: {
        status: "SUCCESS",
        response: "Fiz.\n[ESTUDIO: pronto]",
        usage: { input_tokens: 20, cache_read_tokens: 80, output_tokens: 5 },
      },
    },
  ],
};

test("nenhuma IA recebe opção que pule as permissões", () => {
  for (const [id, ia] of Object.entries(IAS))
    for (const soLe of [true, false])
      for (const sessao of [null, "conversa-1"]) {
        const { args } = ia.comando({ ...PEDIDO, soLe, sessao, internet: true });
        assert.ok(!args.some((a) => /dangerous|bypass|full-access|skip-permissions/i.test(a)), id);
      }
});
test("Codex só escreve na pasta do vídeo, e só usa a internet quando busca imagens", () => {
  const c = (o) => IAS.codex.comando({ ...PEDIDO, ...o }).args.join(" ");
  assert.match(c({}), /--sandbox workspace-write -C \/projeto\/videos\/x/);
  assert.doesNotMatch(c({}), /network_access/);
  assert.match(c({ internet: true }), /network_access=true/);
  assert.match(c({ soLe: true, internet: true }), /--sandbox read-only/);
  assert.doesNotMatch(c({ soLe: true, internet: true }), /network_access/);
  assert.match(c({ sessao: "conversa-1" }), /resume conversa-1 -$/);
});
test("o que Codex e Antigravity contam vira o mesmo formato", () => {
  for (const id of ["codex", "antigravity"]) {
    const l = FALAS[id].flatMap(IAS[id].tradutor());
    assert.deepEqual(
      l.map((e) => e.message?.content[0].type || e.type),
      ["system", "tool_use", "text", "result"],
      id,
    );
    assert.equal(l[0].session_id, "conversa-1");
    assert.equal(l[1].message.content[0].input.command, "ls");
    assert.match(l[2].message.content[0].text, /^Fiz\./);
    assert.deepEqual(l[3].modelUsage.ia, { inputTokens: 20, cacheReadInputTokens: 80, outputTokens: 5 });
  }
});
test("falha da IA aparece como problema", () => {
  const [c] = IAS.codex.tradutor()({ type: "turn.failed", error: { message: "usage limit" } });
  assert.equal(c.is_error, true);
  assert.equal(c.result, "usage limit");
  const [a] = IAS.antigravity.tradutor()({
    event: "result",
    result: { status: "ERROR", error: "authentication required" },
  });
  assert.equal(a.is_error, true);
});

// uma IA de mentira: um programa que só repete as falas acima
function imitar(id) {
  const f = join(TMP, `${id}.mjs`);
  writeFileSync(
    f,
    `process.stdin.resume(); process.stdin.on("end", () => { for (const e of ${JSON.stringify(FALAS[id])}) console.log(JSON.stringify(e)); process.exit(0); });`,
  );
  return {
    [id]: {
      ...IAS[id],
      achar: () => [process.execPath, [f]],
      comando: () => ({ cwd: TMP, args: [], entrada: "" }),
    },
    claude: IAS.claude,
  };
}
const rodar = (id, confere) =>
  new Promise((ok) => {
    const pastaDados = join(TMP, `${id}-${Math.random()}`);
    mkdirSync(pastaDados);
    let t;
    const trabalhos = criarTrabalhos({
      modo: "claude",
      ias: imitar(id),
      qualIA: () => id,
      pastaDados,
      porta: 0,
      idsDeVideo: () => [],
      cerebro: criarCerebro(join(pastaDados, "m.json"), join(pastaDados, "c.json")),
      avisar() {
        if (!t || ["trabalhando", "permissao"].includes(t.estado)) return;
        setImmediate(() => {
          trabalhos.descansar();
          ok(t);
        });
      },
    });
    t = trabalhos.iniciar({ etapa: "chefe", pensa: "chefe", raia: "mestre", pedido: "oi", confere });
  });
for (const id of ["codex", "antigravity"]) {
  test(`um trabalho com ${id} começa, anda e termina`, async () => {
    const t = await rodar(id);
    assert.equal(t.estado, "pronto", t.resultado);
    assert.equal(t.sessao, "conversa-1");
    assert.equal(t.resultado, "Fiz.");
  });
  test(`o muro devolve o trabalho do ${id} e não aceita na terceira`, async () => {
    const vistos = [];
    const t = await rodar(id, (_texto, abertos) => (vistos.push(abertos), ["falta a prova"]));
    assert.equal(vistos.length, 3);
    assert.ok(
      vistos.every((a) => a === null),
      "essa IA não conta o que abriu, e o muro sabe disso",
    );
    assert.equal(t.estado, "erro");
    assert.match(t.resultado, /falta a prova/);
  });
}
