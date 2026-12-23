// As ideias de vídeo que a pauteira deixou em meu-canal/pautas.json. Só leitura.
import { statSync } from "node:fs";
import { RADAR, lerJson } from "./base.mjs";
const t = (x) =>
  String(x || "")
    .replace(/\s+/g, " ")
    .trim();
export function lerRadar() {
  const d = lerJson(RADAR);
  if (!Array.isArray(d?.opcoes) || !d.opcoes.length)
    return {
      ok: false,
      erro: "Ainda não tem nenhuma ideia na mesa. Peça para a pauteira procurar.",
      cartoes: [],
      decisoes: [],
    };
  return {
    ok: true,
    erro: null,
    rodada: t(d.rodada),
    naoConsegui: (Array.isArray(d.nao_consegui) ? d.nao_consegui : []).map(t).filter(Boolean),
    escolha: t(d.escolha),
    decisoes: [],
    em: statSync(RADAR).mtimeMs,
    cartoes: d.opcoes
      .filter((o) => t(o.titulo))
      .map((o, id) => ({
        id,
        titulo: t(o.titulo),
        tipo: t(o.tipo),
        nota: Number(o.nota) || null,
        resumo: t(o.resumo),
        jaEscolhida: null,
        links: (Array.isArray(o.fontes) ? o.fontes : [])
          .filter((f) => /^https:\/\//.test(f?.link || ""))
          .slice(0, 5)
          .map((f) => ({
            nome: [t(f.nome) || "Fonte", t(f.data).split("-").reverse().join("/")].filter(Boolean).join(", "),
            url: f.link,
          })),
        detalhes: [
          ["O seu jeito de contar", o.angulo],
          ["Por que combina com você", o.combina || o.porque],
          ["Até quando vale", o.prazo],
          ["Cuidado", o.risco],
        ]
          .filter(([, x]) => x)
          .map(([rotulo, x]) => ({ rotulo, texto: t(x) })),
      })),
  };
}
