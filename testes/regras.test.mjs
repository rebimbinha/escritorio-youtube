// As regras que não dependem de tela: entender a pessoa, o caminho do vídeo e os muros.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bloco, lerMarcas, semMarcas } from "../escritorio/lib/fluxo.mjs";
import { estiloFinal, leituraDoCanal, lerBloco, pautas } from "../escritorio/lib/muros.mjs";
import { entender } from "../escritorio/publico/chamar.js";
import { entenderCanal, separarNomes } from "../escritorio/publico/mestre/entender.js";

test("separa os canais ditos numa frase só", () => {
  assert.deepEqual(separarNomes("gosto do Canal Azul, do Mundo Torto e do @fulano"), [
    "Canal Azul",
    "Mundo Torto",
    "@fulano",
  ]);
});
test("entende o canal a partir de uma conversa solta", () => {
  const r = entenderCanal(
    "Quero contar histórias de naufrágio com suspense, sem mostrar meu rosto. Nunca editei.",
  );
  assert.equal(r.aparecer, "voz");
  assert.equal(r.nivel, "nunca");
  assert.ok(r.tema);
  assert.equal(entenderCanal("Vídeos de uns dez minutos").tamanho, "longo");
  assert.equal(entenderCanal("de cinco a oito minutos").tamanho, "medio");
});
test("a barra chama a pessoa certa pelo nome", () => {
  const l = entender("Capista, faz letras maiores. Sonoplasta, abaixa a música.", "chefe");
  assert.deepEqual(
    l.map((x) => x.quem),
    [["thumb"], ["som"]],
  );
});
test("o trabalho para onde a pessoa precisa aprovar", () => {
  const etapas = [{ id: "inserts" }, { id: "roteiro", aprovacao: true }];
  assert.deepEqual(bloco(etapas, "inserts"), ["inserts", "roteiro"]);
});
test("lê os recados da IA e tira do texto", () => {
  const t = "Pronto.\n[ESTUDIO: fez som | Pus a música; Baixei o volume]\n[ESTUDIO: pronto]";
  const m = lerMarcas(t);
  assert.deepEqual(m.fez, [{ id: "som", itens: ["Pus a música", "Baixei o volume"] }]);
  assert.equal(m.fim, "pronto");
  assert.equal(semMarcas(t), "Pronto.");
});

const link = (n) => `https://exemplo.com/${n}`;
const ideia = (mais = {}) => ({
  titulo: "Uma ideia",
  resumo: "Uma história contada com começo, meio e fim, em mais de sessenta letras.",
  combina: "Combina porque o canal conta histórias de mar com suspense.",
  risco: "sem risco aparente",
  fontes: [1, 2].map((n) => ({ link: link(n), data: "2026-01-10" })),
  ...mais,
});
const hoje = Date.parse("2026-01-12");
test("o muro das pautas aceita só fonte aberta e com data", () => {
  const j = { opcoes: [ideia(), ideia(), ideia()], nao_consegui: [] };
  assert.deepEqual(pautas(j, [link(1), link(2)], hoje), []);
  assert.ok(pautas(j, [link(1)], hoje).some((x) => /não foi aberta/.test(x)));
  assert.deepEqual(pautas(j, null, hoje), [], "nulo: esta IA não conta o que abriu");
  const futura = {
    ...j,
    opcoes: [ideia({ fontes: [1, 2].map((n) => ({ link: link(n), data: "2030-01-01" })) })],
  };
  assert.ok(pautas(futura, null, hoje).some((x) => /data/.test(x)));
});
test("o muro da leitura recusa quem não olhou tudo", () => {
  const videos = [{ id: "v1", duracao: 60, folhas: ["folha-1.jpg"] }];
  assert.ok(leituraDoCanal(null, { videos, capas: 0 }, []).length);
  const falta = leituraDoCanal({ folhas: [], itens: [] }, { videos, capas: 0 }, []);
  assert.ok(falta.some((x) => /não foram abertos/.test(x)));
});
test("o estilo final diz de qual canal veio cada regra", () => {
  assert.ok(
    estiloFinal({ resumo: "x".repeat(70), itens: [] }, { nomes: ["A"], comVideo: true }).length >= 10,
  );
});
test("bloco quebrado não derruba nada", () => assert.equal(lerBloco("```json\n{oi\n```"), null));
