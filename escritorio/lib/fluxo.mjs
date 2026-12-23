// O caminho do vídeo: quem vem depois de quem e onde o trabalho para para o dono conferir.
import { DO_DONO, IDS } from "./base.mjs";

// A pauta só para no radar; depois de escolhida, segue. O encaixe só para se houver dúvida (é o que diz a ficha dele).
const NAO_PARA = ["pauta", "encaixe"];
export const seguinte = (id) => (id === "encaixe" ? "inserts" : proxima(id)); // para onde o trabalho vai depois de um ok do dono
export const proxima = (id) => IDS[IDS.indexOf(id) + 1] || null;

// etapas que um clique faz de uma vez, até a próxima parada do dono
// estados: o andamento do vídeo. Depois da narração, o Caçador entra de novo: a fala mudou, então os inserts mudam junto.
export function bloco(etapas, id, estados = {}) {
  const b = [],
    gravou = estados.narracao === "feito";
  if (id === "inserts" && gravou)
    return estados.montagem === "feito" ? ["inserts"] : ["inserts", ...bloco(etapas, "montagem", estados)];
  if (id === "encaixe") return ["encaixe", "inserts", ...bloco(etapas, "montagem", estados)];
  for (let e = id; e && !DO_DONO.includes(e); e = proxima(e)) {
    b.push(e);
    if (etapas.find((x) => x.id === e)?.aprovacao && !NAO_PARA.includes(e)) break;
  }
  return b;
}

// lê num comando da IA qual etapa ele está começando ou fechando
export function lerComando(cmd) {
  const m = String(cmd || "").match(/etapa\.mjs["']?\s+(\S+)(?:\s+([a-z]+))?([^\n;&|]*)/);
  if (!m) return null;
  const etapa = m[1] === "pauta" ? "pauta" : m[2];
  return IDS.includes(etapa)
    ? {
        etapa,
        fecha: /--fechar/.test(m[3] || ""),
        video: m[1] === "pauta" ? null : m[1].replace(/["']/g, ""),
      }
    : null;
}

// recados da IA para o jogo, dentro do texto dele
export function lerMarcas(texto) {
  const r = { ver: [] };
  for (const [, corpo] of String(texto || "").matchAll(/\[ESTUDIO:\s*([^\]\n]*)\]/gi)) {
    const [a, b = ""] = corpo.split("|").map((x) => x.trim());
    let m;
    if ((m = a.match(/^etapa\s+([a-z]+)/i)) && IDS.includes(m[1].toLowerCase()))
      r.etapa = { id: m[1].toLowerCase(), recado: b.slice(0, 240) };
    else if ((m = a.match(/^fez\s+([a-z]+)/i)) && IDS.includes(m[1].toLowerCase()))
      (r.fez ??= []).push({
        id: m[1].toLowerCase(),
        itens: b
          .split(/\s*;\s*/)
          .map((x) => x.trim().slice(0, 200))
          .filter(Boolean)
          .slice(0, 6),
      });
    else if ((m = a.match(/^ver\s+(.+)/i)))
      r.ver.push({ arq: m[1].replace(/^[`"']|[`"']$/g, ""), legenda: b.slice(0, 200) });
    else if (/^pronto/i.test(a)) r.fim = "pronto";
    else if (/^precisa/i.test(a)) r.fim = "pergunta";
  }
  return r;
}
export const semMarcas = (t) =>
  String(t || "")
    .replace(/[ \t]*\[ESTUDIO:[^\]\n]*\][ \t]*\n?/gi, "")
    .trim();
