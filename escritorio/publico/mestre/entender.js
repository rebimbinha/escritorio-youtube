// O que o Mestre entende de uma conversa livre, na hora e sem gastar nada. Só reconhece o que a pessoa disse mesmo; o resto ele pergunta.
const NUMEROS = { cinco: 5, seis: 6, sete: 7, oito: 8, dez: 10, doze: 12, quinze: 15, vinte: 20, trinta: 30 };
const sem = (t) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
// "uns dez minutos" vira "uns 10 minutos"; fora do tempo, a palavra fica como está
const comNumeros = (t) =>
  t.replace(/\b(\w+)(?= (?:(?:a|ou) \w+ )?minut)/g, (p) => (Object.hasOwn(NUMEROS, p) ? NUMEROS[p] : p));
// não vale quando a pessoa diz que NÃO quer
const diz = (t, re) => {
  for (const m of t.matchAll(new RegExp(re.source, "g")))
    if (
      !/\b(nao|nunca|sem|nem|nada de|em vez de|detesto|odeio)\b[^,.;!?]{0,28}$/.test(
        t.slice(Math.max(0, m.index - 40), m.index),
      )
    )
      return true;
  return false;
};
const nega = (t, re) => {
  for (const m of t.matchAll(new RegExp(re.source, "g")))
    if (
      /\b(nao|nunca|sem|nem|vergonha de|medo de)\b[^,.;!?]{0,28}$/.test(
        t.slice(Math.max(0, m.index - 40), m.index),
      )
    )
      return true;
  return false;
};
const ASSUNTO = [
  [
    "jogos",
    /\b(jogos?|games?|gameplay|gamer|minecraft|roblox|fortnite|valorant|league of legends|lol|rpg|playstation|xbox|nintendo|videogames?|e-?sports?|speedrun)\b/,
    "Jogos",
  ],
  [
    "comida",
    /\b(comidas?|receitas?|cozinh\w+|culinaria|gastronomia|bolos?|doces|churrasco|restaurantes?|confeitaria|marmitas?|cafe especial)\b/,
    "Comida",
  ],
  [
    "filmes",
    /\b(filmes?|series?|cinema|animes?|mangas?|novelas?|doramas?|marvel|terror no cinema|desenhos animados)\b/,
    "Filmes e séries",
  ],
  [
    "tecnologia",
    /\b(tecnologia|celular(es)?|computador(es)?|programa(cao|r|dor)|aplicativos?|inteligencia artificial|gadgets?|eletronicos?|robos?|hardware)\b/,
    "Tecnologia",
  ],
  [
    "historias",
    /\b(historias?|curiosidades?|misterios?|crimes?|lendas?|casos reais|folclore|biografias?|guerras?|sobrenatural|true crime)\b/,
    "Histórias e curiosidades",
  ],
  ["humor", /\b(humor|comedia|engracad\w+|piadas?|memes?|zoeira|parodias?|esquetes?)\b/, "Humor"],
  [
    "educacao",
    /\b(ensinar|ensino|aulas?|explicar|tutorial|tutoriais|dicas|passo a passo|estud\w+|concursos?|matematica|ingles|ciencia)\b/,
    "Ensinar algo",
  ],
];
const REGRAS = {
  aparecer: [
    ["personagem", /\b(personagem|avatar|vtuber|pngtuber|boneco|mascote|desenho que fala)\b/],
    [
      "rosto",
      /\b(meu rosto|mostrar o rosto|aparecer na camera|minha cara|vlogs?|webcam|na frente da camera|de cara)\b/,
    ],
    ["voz", /\b(so (a )?(minha )?voz|narra\w+|sem aparecer|sem mostrar|anonim\w+|dark)\b/],
  ],
  publico: [
    [
      "novos",
      /\b(iniciantes?|quem (esta|ta) comecando|do zero|leig[oa]s?|quem nao (sabe|entende)|idosos|criancas)\b/,
    ],
    ["fas", /\b(fas|quem ja (gosta|joga|assiste|conhece|entende)|nichad\w+|entendidos|comunidade de)\b/],
    ["todos", /\b(todo mundo|qualquer (pessoa|um)|publico geral|curios[oa]s|familia)\b/],
  ],
  tamanho: [
    ["curto", /\b(shorts?|reels?|tik ?tok|curt(o|os|inhos?)|1 minuto|um minuto|30 segundos)\b/],
    ["longo", /\b(longos?|documentarios?|(10|12|15|20|30|40) ?min\w*|meia hora|uma hora|video ?essays?)\b/],
    ["medio", /\b(medios?|(5|6|7|8) ?(a (7|8|10) )?min\w*)\b/],
  ],
  tom: [
    ["suspense", /\b(suspense|sombri\w+|tens\w+|arrepi\w+|assustador\w*)\b/],
    ["direto", /\b(diret[oa]s?|sem enrola\w+|objetiv\w+|rapido e simples|seri[oa]s?)\b/],
    [
      "amigo",
      /\b(amig\w+|leves?|descontraid\w+|engracad\w+|conversa\w*|bate ?papo|zoeira|divertid\w+|humor|informal)\b/,
    ],
  ],
  ritmo: [
    ["rapido", /\b(acelerad\w+|dinamic\w+|frenetic\w+|cortes rapidos|agitad\w+|edicao rapida)\b/],
    ["calmo", /\b(calm\w+|tranquil\w+|relaxant\w+|devagar|aconchegant\w+)\b/],
  ],
};
const maiuscula = (t) => t.replace(/^./, (x) => x.toUpperCase());
function assunto(cru) {
  // a frase da própria pessoa vale mais que uma categoria
  const limpo = cru.replace(/\s+/g, " "),
    PARE =
      /(?:[.!?;\n]|,? tipo |, (?:direto|shorts?|gosto|bem|leve|vídeos?)|,? (?:e )?com (?:um |uma )?(?:pouco |pitada )?(?:de )?(?:tom|avatar|personagem|cortes?|edição|humor|suspense|voz)| direto ao |,? (?:e|mas|só que|porque|pra|para|com|que seja|sem|num tom|bem) (?:eu|quero|queria|a gente|ser|os vídeos|vídeos|quem|todo|aparecer|mostrar|minha|meu|um jeito|calm|rápid|engraçad|leve))/i;
  for (const re of [
    /(?:falar|falasse|fale|conte|contar histórias?|vídeos?|canal|conteúdo|dicas)\s+(?:sobre|de|do|da|dos|das|com)\s+(.{3,160})/i,
    /(?:ensinar|mostrar)\s+(?!o rosto|meu rosto|minha cara)(.{3,160})/i,
  ]) {
    const m = limpo.match(re);
    if (!m) continue;
    let x = m[1]
      .split(PARE)[0]
      .replace(/^(?:um |uma |o |a )?(?:canal|coisas?) (?:de|sobre) /i, "")
      .replace(/[,\s]+$/, "")
      .trim();
    if (x.length > 90) x = x.slice(0, 90).replace(/\s\S*$/, "");
    if (x.length > 2 && !/^(minutos?|\d)/i.test(x)) return maiuscula(x);
  }
  return "";
}
export function entenderCanal(texto) {
  // devolve só o que foi dito
  const cru = String(texto || "").trim(),
    t = comNumeros(sem(cru)),
    r = {};
  if (!cru) return r;
  const cat = ASSUNTO.map(([id, re, nome]) => [id, nome, [...t.matchAll(new RegExp(re.source, "g"))]])
      .filter((x) => x[2].length)
      .sort((a, b) => b[2].length - a[2].length || a[2][0].index - b[2][0].index)[0],
    frase = assunto(cru);
  if (cat || frase) {
    r.temaId = cat?.[0] || "outro";
    r.tema = frase || cat[1];
  }
  for (const [k, l] of Object.entries(REGRAS))
    for (const [v, re] of l)
      if (diz(t, re)) {
        r[k] = v;
        break;
      }
  if (
    nega(t, /\b(aparecer|mostrar (o |meu )?(rosto|cara)|camera|meu rosto)\b/) &&
    r.aparecer !== "personagem"
  )
    r.aparecer = "voz";
  const n = cru.match(
    /(?:vai se chamar|se chama(?:r|ria)?|nome (?:do canal )?(?:é|seria|vai ser)|chamado)\s+["“']?([^"”'.,;!?\n]{2,40})/i,
  );
  if (n) r.nome = n[1].replace(/\s+(?:e|mas|porque|que)\s.*$/i, "").trim();
  const c = [...cru.matchAll(/@[\w.-]{2,39}\w|https?:\/\/(?:www\.)?youtube\.com\/[^\s,;)]+/g)]
    .map((x) => x[0])
    .slice(0, 3);
  if (c.length) r.canais = c.map((link) => ({ link, gosto: [] }));
  if (/\b(ja tenho (um )?canal|meu canal (ja|tem)|canal que eu ja)\b/.test(t)) r.nivel = "canal";
  else if (/\b(nunca editei|nao sei editar|nunca mexi|nao sei nada|comecar do zero|primeira vez)\b/.test(t))
    r.nivel = "nunca";
  else if (/\b(ja (editei|mexi)|sei o basico|um pouco de edicao)\b/.test(t)) r.nivel = "pouco";
  return r;
}

/** "gosto do Kill na Voz, do Lip e do @fulano" vira ["Kill na Voz", "Lip", "@fulano"]. */
export function separarNomes(texto) {
  const vistos = new Set();
  return String(texto || "")
    .split(/[,;\n]|\s+e\s+(?=(?:também\s+)?(?:d[oa]s?|n[oa]s?|[oa]s?|@|canal|[A-ZÀ-Ý0-9]))/)
    .map((p) =>
      p
        .replace(/^[\s.]+|[\s.!?]+$/g, "")
        .replace(
          /^(?:e\s+)?(?:também\s+)?(?:eu\s+)?(?:gosto|adoro|curto|assisto|amo|quero|vejo|sigo)\s+(?:muito\s+|bastante\s+|demais\s+)?/i,
          "",
        )
        .replace(
          /^(?:e\s+)?(?:também\s+)?(?:d[oa]s?\s+|n[oa]s?\s+|[oa]s?\s+)?(?:cana(?:l|is)\s+(?:d[oa]s?\s+)?|Canal\s+d[oa]s?\s+)?(?:d[oa]s?\s+(?=[@A-ZÀ-Ý0-9]))?/,
          "",
        )
        .trim(),
    )
    .filter(
      (n) => n.length > 1 && n.length < 80 && !vistos.has(n.toLowerCase()) && vistos.add(n.toLowerCase()),
    );
}
