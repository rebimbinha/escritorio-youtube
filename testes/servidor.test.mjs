// Abre o ensaio de verdade, numa pasta só de teste, e confere as portas: quem entra, quem não entra e um vídeo começando.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), ".."),
  PASTA = "teste-automatico",
  PORTA = 4839,
  URL_ = `http://127.0.0.1:${PORTA}`;
let filho, senha;
const limpar = () => rmSync(join(RAIZ, PASTA), { recursive: true, force: true });
const pede = (caminho, dados, mais = {}) =>
  fetch(URL_ + caminho, {
    method: dados ? "POST" : "GET",
    headers: {
      Origin: URL_,
      "X-Estudio": senha,
      ...(dados ? { "Content-Type": "application/json" } : {}),
      ...mais,
    },
    body: dados && JSON.stringify(dados),
  });

before(async () => {
  limpar();
  filho = spawn(
    process.execPath,
    [join(RAIZ, "escritorio", "servidor.mjs"), "--ensaio", "--pasta", PASTA, "--porta", String(PORTA)],
    { env: { ...process.env, ESTUDIO_RITMO: "0.02" }, stdio: ["ignore", "pipe", "inherit"] },
  );
  await new Promise((ok, nao) => {
    filho.stdout.once("data", ok);
    filho.once("exit", () => nao(new Error("o servidor não abriu")));
  });
  senha = /name="estudio" content="(\w+)"/.exec(await (await fetch(URL_)).text())[1];
});
after(async () => {
  const saiu = new Promise((ok) => filho.once("exit", ok));
  await pede("/api/fechar", {});
  await saiu;
  limpar();
});

test("sem a senha da página, ninguém lê nem manda nada", async () => {
  assert.equal((await pede("/api/estado", null, { "X-Estudio": "errada" })).status, 403);
  assert.equal((await pede("/api/tema", { titulo: "x" }, { "X-Estudio": "errada" })).status, 403);
  assert.equal((await pede("/api/tema", { titulo: "x" }, { Origin: "https://outro.site" })).status, 403);
});
test("no ensaio nada é instalado", async () => {
  assert.equal((await pede("/api/instalar", { ids: ["conversor"] })).status, 403);
});
test("não entrega arquivo de fora da pasta da página", async () => {
  for (const c of ["/..%2fservidor.mjs", "/assets/..%2f..%2fLICENSE", "/%2e%2e/servidor.mjs"])
    assert.equal((await fetch(URL_ + c)).status, 404, c);
});
test("todos os arquivos que a página usa existem", async () => {
  const vistos = new Set();
  const segue = async (caminho) => {
    if (vistos.has(caminho)) return;
    vistos.add(caminho);
    const r = await fetch(URL_ + caminho);
    assert.equal(r.status, 200, caminho);
    for (const [, x] of (await r.text()).matchAll(/from "(\.[^"]+)"/g))
      await segue(new URL(x, URL_ + caminho).pathname);
  };
  await segue("/jogo.js");
  assert.ok(vistos.size > 20);
});
test("o estilo do canal abre logo de cara", async () => {
  await pede("/api/perfil", { respostas: { nome: "Teste" }, estilo: true });
  const r = await pede(`/api/arquivo?f=${PASTA}/estilo.md`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Teste/);
  assert.equal((await pede("/api/arquivo?f=LICENSE")).status, 404);
});
test("recusa pedido que não faz sentido", async () => {
  assert.equal((await pede("/api/nao-existe", {})).status, 404);
  assert.equal((await pede("/api/trabalhar", { etapa: "narracao" })).status, 403, "gravar é com a pessoa");
  assert.equal((await pede("/api/trabalhar", { etapa: "roteiro", video: "../fora" })).status, 404);
});
test("um tema vira vídeo e a equipe entrega até o roteiro", async () => {
  const { video } = await (await pede("/api/tema", { titulo: "Teste de faróis" })).json();
  assert.ok(existsSync(join(RAIZ, PASTA, "videos", video, "projeto.json")));
  let trabalho;
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const e = await (await pede("/api/estado")).json();
    trabalho = e.trabalhos.find((t) => t.video === video);
    const pedido = trabalho.pedidos?.[0];
    if (pedido) await pede("/api/decidir", { id: trabalho.id, pedido: pedido.id, decisao: "sempre" });
    if (!["trabalhando", "permissao"].includes(trabalho.estado)) break;
  }
  assert.ok(["pronto", "pergunta"].includes(trabalho.estado), trabalho.estado + ": " + trabalho.resultado);
  assert.ok(
    trabalho.relatos.every((r) => r.fez.length),
    "cada pessoa conta o que fez",
  );
});
