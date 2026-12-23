// O board do Analista: guarda cada análise que ele entrega e lê os números que já estão anotados no projeto.
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { IDS, lerJson, listar } from "./base.mjs";

const txt = (v, n) =>
  typeof v === "string" || typeof v === "number" ? String(v).replace(/\s+/g, " ").trim().slice(0, n) : "";
const vet = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const num = (v) => {
  const n =
    typeof v === "number"
      ? v
      : Number(
          String(v ?? "")
            .replace(/[^\d,.-]/g, "")
            .replace(/\.(?=\d{3}\b)/g, "")
            .replace(",", "."),
        );
  return Number.isFinite(n) ? n : null;
};

export const FORMA = `Termine a última mensagem com UM bloco \`\`\`json só com isto (é o que aparece no board; português simples, frases curtas):
{"estudio_analise":1,"titulo":"...","resumo":"2 ou 3 frases com a conclusão principal","numeros":[{"rotulo":"...","valor":"...","nota":"comparado com o quê"}],"graficos":[{"titulo":"...","unidade":"%","itens":[{"nome":"...","valor":0}]}],"conclusoes":[{"texto":"...","prova":"o número ou a cena que sustenta","forca":"forte|media|fraca"}],"fazer":[{"texto":"ação concreta para os próximos vídeos","etapa":"${IDS.join("|")}","porque":"..."}],"faltou":["o que não deu para ver e como conseguir"],"fontes":["de onde veio cada número e a data"]}
Até 6 números, 3 gráficos, 6 conclusões e 6 ações, a mais importante primeiro. Nunca invente nem estime número: o que não tiver, vai em "faltou". Com poucos vídeos ou poucas visualizações, a força é "fraca".`;

export function separar(texto) {
  // tira o bloco do texto e devolve a análise limpa
  for (const m of String(texto || "").matchAll(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/g)) {
    let j;
    try {
      j = JSON.parse(m[1]);
    } catch {
      continue;
    }
    if (!j?.estudio_analise) continue;
    const a = {
      titulo: txt(j.titulo, 120) || "Análise",
      resumo: txt(j.resumo, 700),
      numeros: vet(j.numeros, 6)
        .map((x) => ({ rotulo: txt(x?.rotulo, 60), valor: txt(x?.valor, 30), nota: txt(x?.nota, 120) }))
        .filter((x) => x.rotulo && x.valor),
      graficos: vet(j.graficos, 3)
        .map((g) => ({
          titulo: txt(g?.titulo, 100),
          unidade: txt(g?.unidade, 12),
          itens: vet(g?.itens, 12)
            .map((i) => ({ nome: txt(i?.nome, 60), valor: num(i?.valor) }))
            .filter((i) => i.nome && i.valor !== null && i.valor >= 0),
        }))
        .filter((g) => g.itens.length > 1),
      conclusoes: vet(j.conclusoes, 6)
        .map((x) => ({
          texto: txt(x?.texto, 400),
          prova: txt(x?.prova, 300),
          forca: ["forte", "media", "fraca"].includes(x?.forca) ? x.forca : "fraca",
        }))
        .filter((x) => x.texto),
      fazer: vet(j.fazer, 6)
        .map((x) => ({
          texto: txt(x?.texto, 400),
          porque: txt(x?.porque, 300),
          etapa: IDS.includes(x?.etapa) ? x.etapa : null,
        }))
        .filter((x) => x.texto),
      faltou: vet(j.faltou, 6)
        .map((x) => txt(x, 250))
        .filter(Boolean),
      fontes: vet(j.fontes, 8)
        .map((x) => txt(x, 250))
        .filter(Boolean),
    };
    return { analise: a, texto: String(texto).replace(m[0], "").trim() };
  }
  return { analise: null, texto };
}

export function criarAnalises(pasta) {
  const lista = listar(pasta)
    .filter((f) => f.endsWith(".json"))
    .map((f) => lerJson(join(pasta, f)))
    .filter((a) => a?.id && a.titulo)
    .sort((a, b) => b.em - a.em);
  return {
    lista: () => lista,
    guardar(a, sobre) {
      mkdirSync(pasta, { recursive: true });
      const x = { id: randomUUID(), em: Date.now(), ...sobre, ...a };
      writeFileSync(
        join(pasta, `${new Date().toISOString().slice(0, 10)}_${x.id.slice(0, 8)}.json`),
        JSON.stringify(x, null, 1),
      );
      lista.unshift(x);
      return x;
    },
  };
}
