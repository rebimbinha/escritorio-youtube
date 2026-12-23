// Os muros: o que a IA tem de provar para um trabalho valer. Quem confere é este programa, não a palavra dela.
// Cada função devolve a lista do que falta. Vazia: passou.

export const ELEMENTOS = {
  gancho: "Começo do vídeo",
  fala: "Jeito de falar",
  apoio: "Imagens de apoio",
  cortes: "Cortes",
  camera: "Movimento de câmera",
  motion: "Letras animadas",
  vfx: "Efeitos",
  som: "Som",
  legenda: "Legenda",
  capas: "Capas",
};
const IDS = Object.keys(ELEMENTOS);
const segundos = (t) => {
  const p = String(t || "").match(/^(?:(\d+):)?(\d{1,2}):(\d{2})/);
  return p ? Number(p[1] || 0) * 3600 + Number(p[2]) * 60 + Number(p[3]) : NaN;
};
const curto = (t, n) => String(t || "").trim().length < n;

/** A leitura de um canal: olhou todas as folhas, leu a fala inteira e provou cada afirmação com o minuto. */
export function leituraDoCanal(j, { videos, capas }, abertos) {
  const f = [];
  if (!j || typeof j !== "object") return ["o bloco json não veio, ou veio quebrado"];
  for (const v of videos) {
    const vi = new Map((j.folhas || []).filter((x) => x.video === v.id).map((x) => [x.arquivo, x.vi]));
    const sem = v.folhas.filter((a) => curto(vi.get(a), 25));
    if (sem.length) f.push(`no vídeo ${v.id}, falta contar o que apareceu em: ${sem.join(", ")}`);
    const fechadas = !abertos
      ? []
      : [...v.folhas, "fala.txt"].filter((a) => !abertos.some((x) => x.includes(`${v.id}/${a}`)));
    if (fechadas.length) f.push(`no vídeo ${v.id}, estes arquivos não foram abertos: ${fechadas.join(", ")}`);
  }
  for (const id of IDS) {
    if (id === "capas" ? !capas : !videos.length) continue;
    const i = (j.itens || []).find((x) => x.id === id);
    if (!i || curto(i.achei, 40)) {
      f.push(`falta explicar melhor "${ELEMENTOS[id]}" (${id})`);
      continue;
    }
    if (id === "capas") continue;
    const boas = (i.provas || []).filter((p) => {
      const v = videos.find((x) => x.id === p.video);
      return v && segundos(p.tempo) <= v.duracao && !curto(p.vi, 12);
    });
    if (boas.length < 2)
      f.push(`"${ELEMENTOS[id]}" (${id}) precisa de 2 provas, com o vídeo, o minuto e o que se vê ali`);
  }
  return f;
}

/** O estilo final: uma regra clara para cada parte, e de qual canal veio. */
export function estiloFinal(j, { nomes, comVideo }) {
  if (!j || typeof j !== "object") return ["o bloco json não veio, ou veio quebrado"];
  const f = [];
  if (curto(j.resumo, 60)) f.push("o resumo está curto demais");
  for (const id of comVideo ? IDS : ["capas"]) {
    const i = (j.itens || []).find((x) => x.id === id);
    if (!i || curto(i.regra, 40)) f.push(`falta a regra de "${ELEMENTOS[id]}" (${id}), dizendo como fazer`);
    else if (!nomes.some((n) => String(i.de || "").includes(n)))
      f.push(`"${ELEMENTOS[id]}" (${id}) não diz de qual canal veio`);
  }
  return f;
}

/** As pautas do radar: fonte aberta de verdade, data, e o motivo de combinar com este canal. */
export function pautas(j, abertos, hoje = Date.now()) {
  const l = j?.opcoes;
  if (!Array.isArray(l)) return ["o bloco json não veio, ou veio quebrado"];
  const f = [];
  if (l.length < 3 && curto(j.porque_poucas, 40)) f.push("vieram menos de 3 ideias, sem explicar por quê");
  for (const o of l) {
    const n = `"${String(o.titulo || "sem título").slice(0, 60)}"`,
      fontes = (o.fontes || []).filter((x) => /^https:\/\//.test(x.link || ""));
    if (fontes.length < 2) f.push(`${n} precisa de 2 fontes com link`);
    for (const x of fontes) {
      if (abertos && !abertos.some((a) => a.includes(x.link.split("#")[0])))
        f.push(`${n}: a fonte ${x.link} não foi aberta`);
      const d = Date.parse(x.data);
      if (!d || d > hoje + 864e5) f.push(`${n}: falta a data da fonte ${x.link}`);
    }
    if (curto(o.resumo, 60)) f.push(`${n}: conte melhor a história`);
    if (curto(o.combina, 40)) f.push(`${n}: diga por que combina com este canal`);
    if (curto(o.risco, 8)) f.push(`${n}: diga o risco, ou escreva "sem risco aparente"`);
  }
  if (!Array.isArray(j.nao_consegui)) f.push('falta a lista "nao_consegui" (vazia, se abriu tudo)');
  return f;
}
export const lerBloco = (t) => {
  const m = [...String(t || "").matchAll(/```json\s*([\s\S]+?)```/g)].at(-1);
  try {
    return m && JSON.parse(m[1]);
  } catch {
    return null;
  }
};
