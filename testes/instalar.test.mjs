// Nada é instalado aqui: confere a lista, a recusa do que está fora dela e a impressão digital do que é baixado.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { RECEITAS, argsDaLoja, baixar, instalar } from "../escritorio/lib/instalar.mjs";
import { FERRAMENTAS } from "../escritorio/lib/ferramentas.mjs";
import { IAS } from "../escritorio/lib/ias.mjs";

test("todo programa da lista tem de onde vir, e um site oficial", () => {
  for (const f of FERRAMENTAS) if (f.id !== "ia") assert.ok(RECEITAS[f.id] && /^https:/.test(f.site), f.id);
  for (const id of Object.keys(IAS)) assert.ok(RECEITAS[id] && /^https:/.test(IAS[id].site), id);
});
test("o que não está na lista é recusado", () => {
  for (const id of ["qualquer", "__proto__", "constructor", "Gyan.FFmpeg & calc"])
    assert.throws(() => instalar(id, () => true), /Não conheço/);
});
test("a loja recebe o nome exato, e só da fonte oficial", () => {
  const a = argsDaLoja("Gyan.FFmpeg");
  assert.ok(a.includes("--exact"));
  assert.equal(a[a.indexOf("--source") + 1], "winget");
});
test("arquivo baixado diferente do original não fica no computador", async () => {
  const pasta = mkdtempSync(join(tmpdir(), "escritorio-")),
    certo = Buffer.from("arquivo certo"),
    sha256 = createHash("sha256").update(certo).digest("hex"),
    site = http.createServer((q, r) => r.end(q.url === "/certo" ? certo : "arquivo trocado"));
  await new Promise((ok) => site.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${site.address().port}`,
    f = join(pasta, "x.bin");
  try {
    await assert.rejects(baixar({ url: `${url}/trocado`, sha256 }, f), /não é igual/);
    assert.ok(!existsSync(f) && !existsSync(f + ".parte"));
    await baixar({ url: `${url}/certo`, sha256 }, f);
    assert.deepEqual(readFileSync(f), certo);
  } finally {
    site.close();
    rmSync(pasta, { recursive: true, force: true });
  }
});
