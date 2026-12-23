// Os muros das etapas: sem prova, não fecha.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";
import { conferirCadeia, falta, fechar, marcaDe } from "../escritorio/lib/provas.mjs";

let dir;
const criadas = [];
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "video-"));
  criadas.push(dir);
  poe("projeto.json", { titulo: "Teste", etapas: {} });
});
after(() => criadas.forEach((d) => rmSync(d, { recursive: true, force: true })));
function poe(nome, conteudo) {
  const f = join(dir, nome);
  mkdirSync(join(f, ".."), { recursive: true });
  writeFileSync(
    f,
    typeof conteudo === "string" || Buffer.isBuffer(conteudo) ? conteudo : JSON.stringify(conteudo),
  );
  return f;
}
const tem = (etapa, trecho) =>
  assert.ok(
    falta(dir, etapa).some((x) => x.includes(trecho)),
    `esperava "${trecho}" em: ${falta(dir, etapa).join(" | ")}`,
  );
const TEXTO = "Uma frase comprida que descreve o que apareceu neste quadro";

test("etapa vazia nunca passa", () => {
  for (const e of [
    "inserts",
    "roteiro",
    "narracao",
    "encaixe",
    "montagem",
    "motion",
    "personagem",
    "som",
    "thumb",
    "depois",
  ])
    assert.ok(falta(dir, e).length, e);
  assert.ok(falta(dir, "inventada").length);
});
test("imagens: o arquivo existe, tem origem e foi olhado", () => {
  poe("imagens.md", "x".repeat(80));
  for (const n of [1, 2, 3]) poe(`imagens/${n}.jpg`, "foto");
  const l = [1, 2, 3].map((n) => ({
    arquivo: `imagens/${n}.jpg`,
    origem: "https://exemplo.org/a",
    momento: "Abertura",
    vi: `${TEXTO} ${n}`,
  }));
  poe("imagens.json", { imagens: l });
  assert.deepEqual(falta(dir, "inserts"), []);
  poe("imagens.json", {
    imagens: [l[0], { ...l[1], vi: l[0].vi }, { ...l[2], arquivo: "../../fora.jpg", origem: "" }],
  });
  tem("inserts", "cópia de outra");
  tem("inserts", "não está na pasta do vídeo");
  tem("inserts", "origem");
});
test("roteiro: sem buraco e com fonte em cada fato", () => {
  const corpo = "palavra ".repeat(90);
  poe("roteiro.txt", `${corpo} O farol foi aceso em 1892.`);
  poe("fatos.json", {
    fatos: [
      {
        trecho: "farol foi aceso em 1892",
        fonte: "https://exemplo.org/farol",
        confere: "A página traz a data de 1892",
      },
    ],
  });
  assert.deepEqual(falta(dir, "roteiro"), []);
  poe("roteiro.txt", `${corpo} [complete aqui]`);
  tem("roteiro", "buraco");
  tem("roteiro", "não está no roteiro");
});
test("aprovação é da pessoa: a IA fecha, mas a etapa espera", () => {
  poe("roteiro.txt", "palavra ".repeat(90));
  poe("fatos.json", { fatos: [], sem_fatos: "É uma história da própria pessoa, contada por ela mesma." });
  const estado = () => JSON.parse(readFileSync(join(dir, "projeto.json"), "utf8")).etapas.roteiro;
  assert.deepEqual(fechar(dir, "roteiro", { pedeAprovacao: true }), []);
  assert.equal(estado(), "aguardando_aprovacao");
  fechar(dir, "roteiro", { pedeAprovacao: true, aprovado: true });
  assert.equal(estado(), "concluido");
});
test("prévia: medida, olhada folha por folha e sem música em cima da voz", () => {
  const video = poe("previas/som.mp4", "video"),
    m = {
      de: marcaDe(video),
      quadros_no_arquivo: 100,
      quadros_medidos: 100,
      folhas: ["folha-01.jpg", "folha-02.jpg"],
      palavras: 50,
      fala_ate: 10,
      som_ate: 10,
      voz_db: -20,
      fundo_db: -40,
    };
  poe("som.md", "x".repeat(120));
  poe("conferencia/som/medidas.json", m);
  poe("conferencia/som/vi.json", { "folha-01.jpg": TEXTO + " um", "folha-02.jpg": TEXTO + " dois" });
  assert.deepEqual(falta(dir, "som"), []);
  poe("conferencia/som/vi.json", { "folha-01.jpg": TEXTO, "folha-02.jpg": TEXTO });
  tem("som", "cópia de outra");
  poe("conferencia/som/medidas.json", { ...m, fundo_db: -24, quadros_medidos: 40, pretos: ["0:12 (1.0 s)"] });
  tem("som", "Abaixe a música");
  tem("som", "40 de 100 quadros");
  tem("som", "tela preta");
  utimesSync(video, new Date(), new Date(Date.now() + 5000));
  tem("som", "mudou depois da medição");
});
test("capas: três, no tamanho certo e com descrição", () => {
  const png = (l, a) => {
    const b = Buffer.alloc(40);
    b.write("\x89PNG", 0, "latin1");
    b.writeUInt32BE(l, 16);
    b.writeUInt32BE(a, 20);
    return b;
  };
  for (const n of [1, 2, 3]) poe(`capas/capa-${n}.png`, png(1280, 720));
  poe("capas/vi.json", Object.fromEntries([1, 2, 3].map((n) => [`capa-${n}.png`, `${TEXTO} ${n}`])));
  poe("titulos.md", "# Títulos\n\n1. Um título\n2. Outro título\n3. Mais um título\n");
  poe("descricao.txt", "x".repeat(100));
  assert.deepEqual(falta(dir, "thumb"), []);
  poe("capas/capa-3.png", png(640, 360));
  tem("thumb", "1280 por 720");
});

test("um pedido com várias etapas para na primeira que não passou", () => {
  const confere = (resultado) =>
    conferirCadeia(dir, ["roteiro", "thumb"], { pedeOk: () => true, nomeDe: (e) => e, resultado });
  assert.ok(confere("Pronto!").every((x) => x.startsWith("roteiro:")));
  assert.deepEqual(confere("Qual final você prefere? [ESTUDIO: precisa do dono]"), []);
  assert.equal(JSON.parse(readFileSync(join(dir, "projeto.json"), "utf8")).etapas.roteiro, undefined);
});
