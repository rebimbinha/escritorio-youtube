// Entende quem o dono chamou na barra: "ô capista, faz as capas. Sonoplasta, arruma o som" vira dois recados.
// Usado pela página (para mostrar quem vai receber) e pelo servidor (que é quem decide).
const NOMES = {
  pauta: "pauteiro|pauteira|pautista|cara d[ao]s? pautas?",
  inserts: "cacador|cacadora|cara dos? (?:inserts?|clipes?)",
  roteiro: "roteirista|cara do roteiro",
  encaixe: "conferente|cara do encaixe",
  montagem: "montador|montadora|editor|editora|cara dos cortes",
  motion: "animador|animadora|cara dos? motions?",
  personagem: "bonequeiro|bonequeira",
  som: "sonoplasta|sonoplasa|sonoplastia|cara do som",
  thumb: "capista|capistas|cara das? (?:capas?|thumbs?)",
  depois: "analista|cara dos numeros",
  chefe: "mestre|chefe",
  todos: "galera|pessoal|equipe|time|turma|gente|todo mundo|rapaziada",
};
const LONGOS = Object.entries(NOMES).flatMap(([id, v]) =>
  v
    .split("|")
    .filter((n) => /^[a-z]{8,}$/.test(n))
    .map((n) => [n, id]),
);
export const semAcento = (t) =>
  String(t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const NOME = `(?:${Object.values(NOMES).join("|")})`;
const OI =
  "(?:(?:o|oh|ou|oi|ola|ei|hey|opa|e ai|eai|fala|bora|vamos|vai|entao|agora|ai|beleza|valeu|blz|e|tambem|chama|avisa|manda|pede (?:pro|pra|para o)|fala (?:pro|pra|com o)|meu|minha|seu|a|as|os|@)[ ,!]*)*";
const ABRE = new RegExp(`^\\s*${OI}@?(${NOME})\\b((?:\\s*(?:,|e|,\\s*e)\\s*(?:o |a |ô )?@?${NOME}\\b)*)`);
const quemE = (n) => Object.keys(NOMES).find((id) => new RegExp(`^(?:${NOMES[id]})$`).test(n)) || null;
function perto(a, b) {
  // quantas letras de diferença: o ditado às vezes erra uma ou duas
  if (Math.abs(a.length - b.length) > 2) return 9;
  let l = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++)
      n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    l = n;
  }
  return l[b.length];
}
function abre(frase) {
  let t = semAcento(frase);
  const cru = t; // semAcento mantém o tamanho nos textos em português
  t = t.replace(/^((?:\W*\w+){0,3}?\W*)\b([a-z]{8,})\b/, (tudo, a, p) => {
    if (quemE(p)) return tudo;
    const c = LONGOS.map(([n, id]) => [perto(p, n), n, id]).sort((x, y) => x[0] - y[0])[0];
    return c[0] <= (p.length > 9 ? 2 : 1) ? a + c[1] : tudo;
  });
  const m = t.match(ABRE);
  if (!m) return null;
  const nomes = [m[1], ...(m[2].match(new RegExp(NOME, "g")) || [])],
    quem = [...new Set(nomes.map(quemE).filter(Boolean))],
    fim = m[0].length,
    resto = t.slice(fim);
  // "o capista fez o quê?" é pergunta sobre ele, não um chamado
  if (
    /^\s*(?:o|a|os|as)\s/.test(cru) &&
    !/^\s*[,:!.]/.test(resto) &&
    /^\s+(?:ja |nao |ainda )?(?:fez|faz o que|terminou|acabou|esta|ta|entregou|vai|pode|errou|deixou|falou|disse|foi)\b/.test(
      resto,
    )
  )
    return null;
  if (/^\s+(?:que|d[oae]s?)\b/.test(resto) && (quem.includes("todos") || /^\s*(?:o|a)\s/.test(cru)))
    return null; // "a equipe do vizinho", "o editor do jogo"
  if (
    quem.includes("todos") &&
    (/^\s*a gente\b/.test(cru) ||
      (/\b(?:time|turma|gente|equipe)$/.test(m[0]) && !/^\s*(?:[,:!.]|$|vamos|bora|pode|comeca)/.test(resto)))
  )
    return null;
  return quem;
}
// devolve [{ quem: [ids] | ["todos"] | ["chefe"], texto, chamou }]
export function entender(texto, padrao = "chefe") {
  const frases = String(texto || "")
      .trim()
      .split(/(?<=[.!?;\n])\s+/)
      .filter((f) => f.trim()),
    saida = [];
  for (const f of frases) {
    const q = abre(f);
    if (q) saida.push({ quem: q, texto: f.trim(), chamou: true });
    else if (saida.length) saida.at(-1).texto += " " + f.trim();
    else saida.push({ quem: [padrao], texto: f.trim(), chamou: false });
  }
  if (saida.length > 1 && !saida[0].chamou && saida[0].texto.length < 40) {
    saida[1].texto = saida[0].texto + " " + saida[1].texto;
    saida.shift();
  } // "Beleza! Capista, ..."
  // "galera, ..." vale para todos; quem mais for chamado junto já está dentro
  return saida.map((s) => ({ ...s, quem: s.quem.includes("todos") ? ["todos"] : s.quem }));
}
export const querVideoNovo = (t) =>
  /\b(?:(?:video|pauta|assunto|tema)s? nov[oa]s?|nov[oa]s? (?:video|pauta|assunto)s?|outro video|proximo video|outra pauta|radar|achar? (?:uma )?pauta)\b/.test(
    semAcento(t),
  );
export const soEsteVideo = (t) =>
  /\b(?:(?:n?esse|n?este|d?esse|d?este) video|ultimo video)\b/.test(semAcento(t));
