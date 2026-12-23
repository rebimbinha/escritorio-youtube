// O que cada um faz no escritório: livre, fica quase sempre na própria mesa fingindo que trabalha e de vez em quando levanta para uma pausa.
// Com trabalho vai para a mesa; ao terminar, leva a pasta ao próximo.
import { POSTOS, rota } from "./desenho.js";
import { criarPausas } from "./pausas.js";

// cantinho de cada um: x, y, para onde olha, o que faz, o que segura (ou uma lista), ícone que aparece, usa a animação de trabalho?
const CASA = {
  pauta: [
    [128, 356, -1, "prega ideia no mural", "papel", "duvida"],
    [196, 344, 1, "lê as notícias", "pergaminho"],
    [66, 300, 1, "espia pela janela", null, "duvida"],
  ],
  inserts: [
    [326, 354, -1, "guarda um clipe", "bau"],
    [356, 336, 1, "procura uma cena", "lupa"],
    [414, 300, 1, "confere uma etiqueta", "papel"],
  ],
  roteiro: [
    [508, 356, -1, "ensaia em voz alta", "papel", "balao"],
    [560, 340, 1, "anda pensando", "livro_v", "duvida"],
    [596, 372, -1, "anda pensando", "livro_v"],
  ],
  encaixe: [
    [716, 342, 1, "examina uma frase", "lupa"],
    [780, 352, -1, "marca o roteiro", "papel"],
    [966, 340, 1, "escuta a porta da cabine", null, "nota"],
  ],
  montagem: [
    [128, 632, -1, "bate o ponto do corte", null, null, true],
    [86, 560, 1, "afia a tesoura", "tesoura"],
    [232, 634, -1, "conta os quadros", "papel"],
  ],
  motion: [
    [372, 640, 1, "testa o movimento", null, "estrela", true],
    [482, 640, -1, "olha a curva", "pincel"],
    [350, 616, 1, "rabisca um quadro", "papel"],
  ],
  personagem: [
    [536, 652, 1, "ensaia o personagem", "fantoche"],
    [664, 636, -1, "brinca com o fantoche", "fantoche", "coracao"],
    [524, 624, 1, "ajeita o fantoche", "fantoche"],
  ],
  som: [
    [718, 646, 1, "ouve uma música", null, "nota"],
    [810, 600, -1, "marca o ritmo", null, "nota2", true],
    [698, 622, 1, "caça um meme", "livro_p", "nota"],
  ],
  thumb: [
    [1026, 606, 1, "pinta uma capa", null, "estrela", true],
    [1168, 590, -1, "olha de longe", null, "duvida"],
    [1230, 586, 1, "procura cor", "livro_a"],
  ],
  depois: [
    [1412, 782, -1, "lê o gráfico", "papel", "estrela"],
    [1228, 690, 1, "rega a planta", "regador"],
    [1296, 780, -1, "faz conta", "livro_a", "moeda"],
  ],
  mestre: [
    [632, 372, 1, "observa a equipe"],
    [600, 346, 1, "olha o quadro", "papel"],
    [676, 384, -1, "faz anotações", "livro_v"],
  ],
  dono: [
    [560, 372, 1, "dá uma volta"],
    [860, 620, -1, "olha a equipe"],
    [560, 816, 1, "descansa", "cafe"],
  ],
};
// pausas, espalhadas pelo escritório: x, y, para onde olha (1 direita, -1 esquerda), o que faz, e o par de quem faz junto
const LUGARES = [
  [140, 786, 1, "cafe"],
  [214, 786, 1, "comer"],
  [284, 786, -1, "comer"],
  [128, 866, 1, "comer", "a"],
  [282, 866, -1, "comer", "a"],
  [560, 816, 1, "sofa", "b"],
  [628, 816, -1, "sofa", "b"],
  [790, 826, 1, "jogar"],
  [720, 820, 1, "olhar"],
  [468, 854, 1, "sofa"],
  [660, 246, -1, "agua"],
  [612, 112, 1, "quadro"],
  [712, 112, -1, "quadro"],
  [600, 930, 1, "papo", "g"],
  [664, 930, -1, "papo", "g"],
  [-228, 262, 1, "fogo", "h"],
  [-112, 262, -1, "fogo", "h"],
  [-296, 552, 1, "ping", "i"],
  [-40, 552, -1, "ping", "i"],
  [-190, 884, 1, "comer"],
  [-90, 926, 1, "olhar"],
  [1392, 240, 1, "peixe", "j"],
  [1476, 240, -1, "peixe", "j"],
  [1356, 538, 1, "reuniao", "k"],
  [1588, 538, -1, "reuniao", "k"],
  [1530, 880, -1, "olhar"],
].map(([x, y, vira, faz, par]) => ({ x, y, vira, faz, par, de: null }));
const TEMPO = {
  cafe: [6, 11],
  comer: [8, 15],
  sofa: [10, 22],
  jogar: [12, 24],
  olhar: [4, 9],
  agua: [4, 8],
  papo: [9, 17],
  quadro: [7, 11],
  fogo: [12, 24],
  ping: [14, 26],
  peixe: [8, 16],
  reuniao: [12, 20],
};
const COMIDA = [
    "maca",
    "rosquinha",
    "biscoito",
    "sanduiche",
    "lamen",
    "bolo",
    "pizza",
    "croissant",
    "lanche",
  ],
  GOSTO = {
    pauta: "maca",
    inserts: "sanduiche",
    roteiro: "cha",
    encaixe: "biscoito",
    montagem: "lanche",
    motion: "rosquinha",
    personagem: "bolo",
    som: "lamen",
    thumb: "croissant",
    depois: "cafe",
  };
const FORA = 3; // no máximo três de pé ao mesmo tempo: assim dá para achar todo mundo
const VONTADE = { ping: 5, jogar: 5, cafe: 4, papo: 2, peixe: 2 }; // o que chama mais gente; o resto vale 1
const CONVITE = [
  ["Bora uma partida?", "Bora!"],
  ["Pingue-pongue?", "Prepara para perder."],
  ["Cinco pontos, rápido?", "Já vou."],
];
const FINGE = [
  ["finge que trabalha"],
  ["finge que lê", "livro_p"],
  ["joga paciência escondido", null, "duvida"],
  ["cochila sentado", null, "sono"],
  ["toma um cafezinho", "cafe"],
  ["olha para a tela, sério"],
  ["responde mensagem", null, "balao"],
  ["belisca um biscoito", "biscoito"],
  ["arruma a mesa", "papel"],
  ["conta as horas", null, "sono"],
];
const PAPO = [
  ["Café novo?", "Acabei de passar."],
  ["Viu a pauta?", "Vi. Vai render."],
  ["E o jogo?", "Perdi de novo."],
  ["Ficou bom o corte?", "Ficou seco, do jeito certo."],
  ["Quem comeu meu pão?", "Que pão?"],
  ["Mais meme?", "Sempre mais meme."],
  ["O som bateu?", "No quadro certinho."],
  ["E a capa?", "Três opções, como manda."],
  ["Hoje tem gravação?", "Fala baixo, então."],
  ["Que horas acaba?", "Quando sair o ok."],
];
const OFICIO = {
  // conversa de trabalho, cada um na sua função
  pauta: ["De olho no que está bombando.", "Boato não vira pauta."],
  inserts: ["Guardei o link da fonte.", "Clipe bom é clipe que prova."],
  roteiro: ["Cortei uma frase dura.", "Tem que soar como gente fala."],
  encaixe: ["Número eu confiro duas vezes.", "Improviso bom a gente mantém."],
  montagem: ["Respiro também é corte.", "Cada corte tem um porquê."],
  motion: ["Card limpo, um destaque só.", "Quase lá esse movimento."],
  personagem: ["A boca tem que bater com a voz.", "Pose repetida, não."],
  som: ["Baixa a trilha na fala.", "Meme na hora certa vale dois."],
  thumb: ["No celular tem que ler.", "Três opções, sempre."],
  depois: ["Vou ver onde o pessoal saiu.", "Anotei para o próximo."],
};
const OUVI = ["Isso aí.", "Boa!", "Fechado.", "Também acho.", "Anotado."];
const canto = (id, i) => {
  const [x, y, vira, faz, mao, icone, age] = CASA[id][i];
  return { x, y, vira, faz, mao: mao || null, icone, age, casa: true, i, de: null };
};
const SEM_MESA = ["dono", "mestre"];
const naMesa = (id) =>
  SEM_MESA.includes(id)
    ? canto(id, 0)
    : {
        x: POSTOS[id][0],
        y: POSTOS[id][1],
        vira: 1,
        mesa: true,
        casa: true,
        faz: FINGE[0][0],
        mao: null,
        de: null,
      };
const sorteia = (v) => v[(Math.random() * v.length) | 0],
  entre = ([a, b]) => a + Math.random() * (b - a);

export function criarVida(ids, { som, calmo, noticia = () => null }) {
  const g = Object.fromEntries(
    ids.map((id, i) => {
      const l = naMesa(id);
      return [
        id,
        {
          id,
          x: l.x,
          y: l.y,
          vira: l.vira < 0,
          jeito: l.mesa ? "sentado" : "parado",
          ausente: false,
          quadro: i * 3,
          fase: Math.random() * 5,
          lugar: l,
          mao: l.mao,
          icone: null,
          faz: l.faz,
          espera: 5 + Math.random() * 34,
          rota: null,
          posto: null,
          entrega: null,
          folga: false,
          fala: null,
          falaAte: 0,
        },
      ];
    }),
  );
  const fagulhas = [];
  let onda = null,
    agora = 0,
    primeiro = true,
    limite = [-400, 1690];
  const solta = (p) => {
    if (p.lugar) {
      p.lugar.de = null;
      p.lugar = null;
    }
  };
  function ir(p, x, y, chegou, vel = 74) {
    const r = rota(p.x, p.y, x, y);
    p.mao = p.entrega ? "pasta" : p.leva || null;
    p.leva = null;
    p.icone = null;
    if (!r || calmo()) {
      p.x = x;
      p.y = y;
      p.rota = null;
      p.chegou = null;
      chegou();
      return;
    }
    p.rota = r;
    p.chegou = chegou;
    p.vel = vel;
    p.gesto = null;
  }
  const cabe = (l) => l.x > limite[0] && l.x < limite[1];
  const porVontade = (l) => sorteia(l.flatMap((x) => Array(VONTADE[x.faz] || 1).fill(x)));
  const livreNaMesa = (p) => !p.ausente && !p.posto && !p.entrega && !p.rota && p.lugar?.mesa;
  let quietos = false; // na chegada, o Mestre e a pessoa ficam lado a lado, conversando
  function passear(p) {
    if (quietos && SEM_MESA.includes(p.id)) {
      p.espera = 6 + Math.random() * 6;
      if (Math.random() < 0.4) gesto(p, "acenando", 1.4);
      return;
    }
    const fora = Object.values(g).filter((q) => q !== p && q.lugar && !q.lugar.casa && !q.posto).length,
      livres = LUGARES.filter(
        (l) =>
          !l.de &&
          l !== p.ultimo &&
          cabe(l) &&
          // pingue-pongue só com parceiro: ou já tem alguém lá, ou alguém está livre para ir junto
          (l.faz !== "ping" ||
            LUGARES.some((o) => o !== l && o.par === l.par && o.de) ||
            Object.values(g).some((q) => q !== p && !SEM_MESA.includes(q.id) && livreNaMesa(q))),
      );
    const comPar = livres.filter(
      (l) => l.par && LUGARES.some((o) => o !== l && o.par === l.par && o.de && g[o.de] && !g[o.de].rota),
    );
    const cafe = p.folga && livres.filter((l) => ["cafe", "comer", "sofa", "fogo"].includes(l.faz));
    p.folga = false; // depois de entregar, a pausa é merecida
    const sentado = p.lugar?.mesa || SEM_MESA.includes(p.id),
      podeSair = sentado && fora < FORA + (comPar.length ? 1 : 0);
    let l = null;
    if (podeSair && cafe?.length) l = sorteia(cafe);
    else if (podeSair && Math.random() < 0.6)
      l =
        comPar.length && Math.random() < 0.75
          ? sorteia(comPar)
          : !SEM_MESA.includes(p.id) && Math.random() < 0.22
            ? canto(p.id, (Math.random() * CASA[p.id].length) | 0)
            : porVontade(livres.length ? livres : [naMesa(p.id)]);
    if (l && !cabe(l)) l = null;
    if (!l && p.lugar?.mesa) {
      const [faz, mao, icone] = sorteia(FINGE);
      p.faz = faz;
      p.mao = mao || null;
      p.icone = icone || null;
      p.iconeAte = agora + (icone === "sono" ? 14 : 4);
      p.espera = 16 + Math.random() * 24;
      p.jeito = Math.random() < 0.3 ? "agindo" : "sentado";
      if (Math.random() < 0.16 && OFICIO[p.id]) falar(p, sorteia(OFICIO[p.id]), 3.6);
      return;
    }
    l ||= naMesa(p.id);
    if (l.faz === "ping") convidar(p, l);
    if (p.lugar?.faz === "cafe" && p.mao === "cafe" && l.mesa) l.mao = "cafe"; // leva o café para a mesa
    levar(p, l);
  }
  function convidar(p, l) {
    const outro = LUGARES.find((o) => o !== l && o.par === l.par);
    if (outro.de) return;
    const q = sorteia(Object.values(g).filter((x) => x !== p && !SEM_MESA.includes(x.id) && livreNaMesa(x))),
      [a, b] = sorteia(CONVITE);
    if (!q) return;
    outro.de = q.id;
    falar(p, a, 2.6);
    setTimeout(() => {
      if (!livreNaMesa(q)) return void (outro.de = null);
      falar(q, b, 2.4);
      levar(q, outro);
    }, 1300);
  }
  function levar(p, l) {
    solta(p);
    p.lugar = l;
    if (!l.casa) {
      p.ultimo = l;
      l.de = p.id;
    }
    if (l.casa) p.leva = l.mao;
    ir(p, l.x, l.y, () => {
      p.jeito = l.mesa
        ? "sentado"
        : l.age
          ? "costas"
          : l.faz === "sofa"
            ? "sentado"
            : ["fogo", "quadro", "jogar", "cafe", "peixe"].includes(l.faz)
              ? "costas"
              : "parado";
      p.vira = l.vira < 0;
      p.espera = l.mesa ? 18 + Math.random() * 26 : l.casa ? 7 + Math.random() * 9 : entre(TEMPO[l.faz]);
      p.faz =
        {
          cafe: "passa um café",
          comer: "faz um lanche",
          sofa: "descansa",
          jogar: "joga fliperama",
          olhar: "dá uma olhada",
          agua: "bebe água",
          papo: "bate papo",
          quadro: "olha o quadro",
          fogo: "se esquenta na lareira",
          ping: "joga pingue-pongue",
          peixe: "olha os peixes",
          reuniao: "faz reunião",
        }[l.faz] || l.faz;
      p.mao = l.casa
        ? l.mao
        : {
            comer: Math.random() < 0.6 ? GOSTO[p.id] || "maca" : sorteia(COMIDA),
            agua: "cha",
            fogo: "cha",
            jogar: null,
            reuniao: "papel",
          }[l.faz] || null;
      p.icone = l.icone || { sofa: Math.random() < 0.5 ? "sono" : null, peixe: "coracao" }[l.faz] || null;
      p.iconeAte = agora + (l.faz === "sofa" ? p.espera : 3.6);
      if (["comer", "agua"].includes(l.faz)) som("copo", p, 0.1);
      if (l.casa && !l.mesa && Math.random() < 0.3 && OFICIO[p.id]) falar(p, sorteia(OFICIO[p.id]), 3.6);
      if (l.faz === "quadro" && !SEM_MESA.includes(p.id)) {
        const n = noticia();
        if (n) falar(p, n, 5);
        som("folha", p, 0.16);
      }
      conversar(p);
    });
  }
  function conversar(p) {
    const o = p.lugar?.par && LUGARES.find((l) => l !== p.lugar && l.par === p.lugar.par)?.de,
      q = o && g[o];
    if (!q || q.rota || q.posto) return;
    const oficio = OFICIO[q.id] && Math.random() < 0.6,
      [a, b] = oficio ? [sorteia(OFICIO[q.id]), sorteia(OUVI)] : sorteia(PAPO);
    falar(q, a, 3.4);
    setTimeout(() => {
      if (!p.rota && !p.posto) falar(p, b, 3.6);
    }, 1900);
    p.espera = q.espera = Math.max(p.espera, q.espera, 9);
  }
  // começo e fim de trabalho: pulo, luz e papel picado
  const gesto = (p, jeito, s) => {
    if (!calmo()) p.gesto = { jeito, ate: agora + s, ini: agora };
  };
  const pula = (p, n) => {
    if (!calmo()) {
      p.pulos = n;
      p.pulo = n * 0.36;
    }
  };
  function comeca(p) {
    p.icone = "estrela";
    p.iconeAte = agora + 1.8;
    pula(p, 2);
    onda = { x: p.x, y: p.y - 70, em: agora, t: 0 };
    estoura(p.x, p.y - 96, ["#5fd47f", "#c9f0a8", "#fff6e8"], 26);
  }
  function termina(p, bom = true) {
    if (bom) {
      gesto(p, "pulando", 1.1);
      setTimeout(() => {
        if (!p.rota) gesto(p, "acenando", 1.6);
      }, 1100);
    }
    p.icone = bom ? "trofeu2" : "duvida";
    p.iconeAte = agora + 3.2;
    pula(p, bom ? 4 : 1);
    if (!bom) return;
    onda = { x: p.x, y: p.y - 40, em: agora, t: 0 };
    for (const [dx, n] of [
      [-46, 22],
      [46, 22],
      [0, 16],
    ])
      estoura(p.x + dx, p.y - 70, ["#ffc936", "#f03a1d", "#5fd47f", "#6db6ff", "#ff9ad0", "#fff6e8"], n);
  }
  const falar = (p, t, s) => {
    p.fala = t;
    p.falaAte = agora + s;
  };
  const estoura = (x, y, cores, n = 18) => {
    if (calmo()) return;
    for (let i = 0; i < n; i++)
      fagulhas.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 150,
        vy: -40 - Math.random() * 120,
        t: 3 + Math.random() * 4,
        cor: sorteia(cores),
        vida: 1,
      });
  };

  const pausas = criarPausas({ som, falar, estoura, comemora: (p) => gesto(p, "pulando", 1.4) });

  return {
    // entrar: quem ainda não foi contratado fica fora; quando chega, vem andando da porta
    ausentar(ids) {
      for (const id of ids)
        if (g[id]) {
          g[id].ausente = true;
          g[id].rota = null;
          g[id].fala = null;
        }
    },
    chegar(id, espera = 0) {
      const p = g[id];
      if (!p || !p.ausente) return;
      setTimeout(() => {
        p.ausente = false;
        p.x = limite[0] + 20;
        p.y = 930;
        solta(p);
        const l = naMesa(id);
        p.lugar = l;
        ir(
          p,
          l.x,
          l.y,
          () => {
            p.jeito = l.mesa ? "sentado" : "parado";
            p.faz = l.faz;
            p.espera = 14 + Math.random() * 20;
            gesto(p, "acenando", 1.4);
            p.icone = "mao";
            p.iconeAte = agora + 1.8;
            som("mesa", p, 0.3);
          },
          210,
        );
      }, espera);
    },
    festa() {
      for (const p of Object.values(g)) if (!p.ausente) setTimeout(() => termina(p), Math.random() * 500);
    },
    gesto(id, jeito, s) {
      if (g[id]) gesto(g[id], jeito, s);
    },
    gente: g,
    fagulhas,
    falar,
    estoura,
    onda: () => (onda && (onda.t = (agora - onda.em) / 1.5) < 1 ? onda : null),
    // só passeia onde a janela mostra: quem ficou fora volta
    enquadrar(de, ate) {
      limite = [de, ate];
      for (const p of Object.values(g))
        if (!p.posto && !p.entrega && ((p.lugar && !cabe(p.lugar)) || p.x < de || p.x > ate)) {
          p.espera = 0;
          p.rota = null;
          p.jeito = "parado";
        }
    },
    pausas,
    // clicar num canto do escritório chama alguém livre para lá
    chamar(faz) {
      const vagas = LUGARES.filter((l) => l.faz === faz && !l.de && cabe(l)),
        livres = Object.values(g).filter((p) => !SEM_MESA.includes(p.id) && livreNaMesa(p));
      if (!vagas.length || !livres.length || calmo()) return false;
      const p = sorteia(livres),
        l = vagas[0];
      l.de = p.id;
      if (faz === "ping") convidar(p, l);
      levar(p, l);
      return true;
    },
    // carinho: clicar em quem está livre arranca uma reação
    conversar(sim) {
      quietos = sim;
    },
    reage(id) {
      const p = g[id];
      if (!p || p.ausente) return;
      if (!p.rota) gesto(p, "acenando", 1.5);
      som("clique", p, 0.2);
      if (!p.fala && !p.posto && Math.random() < 0.7)
        falar(
          p,
          sorteia(
            p.lugar?.mesa
              ? ["Oi! Precisa de mim?", "Fala comigo!", "Tô por aqui.", "Opa, tudo certo?"]
              : ["Só uma pausa!", "Já volto pra mesa.", "Oi! Tudo bem?"],
          ),
          2.4,
        );
      p.icone = sorteia(["coracao", "estrela", "joinha"]);
      p.iconeAte = agora + 2.5;
      estoura(p.x, p.y - 50, ["#ffc936", "#ff9ad0", "#fff6e8"], 10);
    },
    terminou(id, bom) {
      if (g[id]) termina(g[id], bom);
    },
    // posto: quem precisa estar em qual mesa agora, vindo dos trabalhos de verdade
    ordenar(posto) {
      for (const p of Object.values(g)) {
        const q = posto.get(p.id) || null;
        if (q?.onde === p.posto?.onde) {
          if (p.posto && q) {
            p.posto = q;
            if (!p.rota) {
              p.jeito = q.agindo ? "agindo" : "sentado";
              if (q.agindo && q.chave && p.feita !== q.chave) {
                p.feita = q.chave;
                if (!primeiro) comeca(p);
              }
            }
          }
          continue;
        }
        p.posto = q;
        if (q) {
          if (p.entrega) p.entrega = null;
          solta(p);
          p.fala = null;
          p.faz = null;
          const [x, y] = POSTOS[q.onde],
            chega = () => {
              p.jeito = p.posto?.agindo ? "agindo" : "sentado";
              p.vira = false;
              p.mao = null;
              p.icone = null;
              if (p.posto?.chave && p.feita !== p.posto.chave && p.posto.agindo) {
                p.feita = p.posto.chave;
                if (!primeiro) comeca(p);
              } else if (!primeiro) som("mesa", p, 0.35);
            };
          if (primeiro) {
            p.x = x;
            p.y = y;
            p.rota = null;
            chega();
          } else ir(p, x, y, chega, 170);
        } else if (!p.entrega) {
          p.jeito = "parado";
          p.folga = true;
          p.espera = 5;
          p.rota = null;
          p.lugar = naMesa(p.id);
          p.faz = null;
        }
      }
      primeiro = false;
    },
    // o bastão: quem acabou leva a pasta até a mesa do próximo e dá o recado
    entregar(de, para, recado) {
      const p = g[de],
        q = g[para];
      if (!q) return;
      const [x, y] = POSTOS[para] || [q.x, q.y];
      if (!p) {
        falar(q, recado || "Deixa comigo!", 7);
        return;
      }
      termina(p);
      solta(p);
      p.lugar = naMesa(de);
      p.posto = null;
      p.entrega = para;
      p.jeito = "parado";
      p.folga = true;
      som("papel", p, 0.4);
      ir(
        p,
        x - 54,
        y + 4,
        () => {
          p.jeito = "parado";
          p.vira = false;
          p.mao = null;
          p.entrega = null;
          falar(p, recado || "Toma, agora é com você.", 7.5);
          p.espera = 8;
          som("entrega", p, 0.5);
          onda = { x: x - 10, y: y - 30, em: agora, t: 0 };
          estoura(x - 20, y - 34, ["#ffc936", "#fff6e8", "#f03a1d", "#5fd47f"]);
        },
        150,
      );
    },
    passo(dt) {
      agora += dt;
      const lista = Object.values(g).filter((p) => !p.ausente);
      for (const p of lista) {
        if (p.fala && agora > p.falaAte) p.fala = null;
        if (p.icone && agora > p.iconeAte) p.icone = null;
        if (p.gesto && agora > p.gesto.ate) p.gesto = null;
        p.fase += dt * (p.gesto ? 9 : p.rota ? (p.vel > 100 ? 14 : 10) : 5);
        p.quadro = Math.floor(p.fase);
        p.salto = 0;
        if (p.pulo > 0) {
          p.pulo -= dt;
          p.salto = p.pulo > 0 ? Math.abs(Math.sin((p.pulo / 0.36) * Math.PI)) * 20 : 0;
          if (p.rota) continue;
        } // comemora antes de sair andando
        if (p.rota) {
          let anda = p.vel * dt,
            dir = null;
          while (anda > 0 && p.rota.length) {
            const [x, y] = p.rota[0],
              dx = x - p.x,
              dy = y - p.y,
              d = Math.hypot(dx, dy);
            if (d > 0.5)
              dir =
                Math.abs(dy) > Math.abs(dx) * 1.2
                  ? dy < 0
                    ? "subindo"
                    : "descendo"
                  : p.vel > 100
                    ? "correndo"
                    : "andando";
            if (d <= anda) {
              p.x = x;
              p.y = y;
              anda -= d;
              p.rota.shift();
            } else {
              p.x += (dx / d) * anda;
              p.y += (dy / d) * anda;
              if (Math.abs(dx) > 2) p.vira = dx < 0;
              anda = 0;
            }
          }
          p.jeito = dir || p.jeito;
          if ((p.pisada = (p.pisada || 0) + dt) > (p.vel > 100 ? 0.24 : 0.42)) {
            p.pisada = 0;
            p.pe = !p.pe;
            som("passo", p, p.vel > 100 ? 0.2 : 0.05);
            if (p.entrega && !calmo())
              fagulhas.push({
                x: p.x + (Math.random() - 0.5) * 20,
                y: p.y - 26,
                vx: 0,
                vy: 10,
                t: 3,
                cor: "#ffc936",
                vida: 0.9,
              });
            if (p.vel > 100 && !calmo())
              fagulhas.push({ x: p.x, y: p.y - 3, vx: 0, vy: -14, t: 5, cor: "#fff6e8", vida: 0.5 });
          }
          if (!p.rota.length) {
            const f = p.chegou;
            p.rota = null;
            p.chegou = null;
            p.jeito = p.lugar?.mesa || p.posto ? "sentado" : "parado";
            f?.();
          }
        } else if (p.jeito === "agindo" && !SEM_MESA.includes(p.id) && p.posto) {
          if ((p.tecla = (p.tecla ?? 0) - dt) < 0) {
            som("tecla", p, 0.05);
            p.tecla = Math.random() < 0.14 ? 0.7 + Math.random() * 1.6 : 0.09 + Math.random() * 0.13;
          }
        } // digita em rajadas, como gente
        if (p.lugar?.mesa && !p.posto && !p.rota)
          p.salto ||= Math.sin(agora * 1.4 + p.x) > 0.7 ? Math.abs(Math.sin(agora * 13)) * 2 : 0; // umas tecladas para disfarçar
        if (!p.posto && !p.entrega && !p.rota && (p.espera -= dt) < 0) calmo() ? (p.espera = 60) : passear(p);
      }
      if (!calmo()) pausas.passo(dt, lista);
      for (const p of lista) {
        if (p.rota || p.posto) p.mexe = 0;
        p.mostra = p.gesto ? p.gesto.jeito : p.jeito;
        if (p.gesto) p.quadro = Math.floor((agora - p.gesto.ini) * 9);
      }
      for (let i = fagulhas.length; i--;) {
        const f = fagulhas[i];
        f.vida -= dt * 0.9;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 260 * dt * (f.vx ? 1 : 0);
        if (f.vida <= 0) fagulhas.splice(i, 1);
      }
      return lista;
    },
  };
}
