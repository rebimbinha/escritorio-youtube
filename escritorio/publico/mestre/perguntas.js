// Cada tela da conversa: o que o Mestre diz, o que pergunta e o que falta para seguir.

import { criarTelasDeEstudo } from "./estudo.js";
import { agora, cor, guarda, limpar, marca, painel, quem, r, tingir, txt } from "./memoria.js";
import { pintar } from "./mestre.js";
import { campo, escolhas, espaco, liberar } from "./pecas.js";
import { entendi, falta, livre } from "./conversa-livre.js";
import { CORES, TEMAS } from "./partes.js";
import { el, toca } from "../comum.js";
import { calmo, vida } from "../mapa/palco.js";
import { retrato } from "../paineis/topo.js";
import { escolhaDaIA } from "../paineis/ia.js";
import { pintarMarca } from "../telas.js";
import { aula } from "./aula.js";
import { coleta, doTipo, passos, tecla } from "./referencias.js";
import { capa, criarCartela, criarFilme, efeito } from "./filme.js";
import { guia } from "./guia.js";
import { elenco, ensaioFala, esquecerFerramentas, ferr, ferramentas } from "./ferramentas.js";
import { escolhido, primeiro } from "./primeiro-video.js";
const NOTICIA = {
  amigo: "“Cara, você não vai acreditar. Um dia o mar começou a soltar fumaça… e nasceu uma ilha!”",
  direto: "“Em 1963, um vulcão criou uma ilha na Islândia. Foi assim que aconteceu.”",
  suspense: "“Era uma manhã comum no mar. Até que a água começou a ferver.”",
};
export const telas = criarTelasDeEstudo({
  aoMudar: (e) => {
    const b = painel.querySelector(".andando");
    if (b) b.textContent = ["canais", "estudo"].includes(agora.passo) ? "" : telas.barra();
    painel.querySelector(".estudo")?.repinta?.();
    if (agora.passo === "estudo" && e.fase === "pronto" && !painel.querySelector(".descobertas"))
      pintar(false);
    liberar();
  },
});
export const TELAS = {
  oi: {
    fala: "Oi! Eu sou o Mestre. Que bom que você chegou.",
    titulo: "Vamos montar o seu canal?",
    segue: "Vamos lá",
    corpo: () => [
      txt(
        "Este escritório ainda está vazio. A gente conversa um pouco, eu te mostro como um vídeo é feito e a equipe vai chegando.",
      ),
      txt("No fim, você sai com um estilo só seu e o primeiro vídeo começado."),
      txt(
        "Não precisa saber editar. E pode parar quando quiser: eu guardo tudo e a gente continua de onde parou.",
        "nota",
      ),
    ],
  },
  nivel: {
    fala: "Antes de tudo, quero falar do jeito certo com você.",
    titulo: "Você já editou algum vídeo?",
    pronto: () => !r.nivel && "Escolha uma das três. Não tem resposta errada.",
    corpo: () =>
      escolhas(
        "nivel",
        [
          ["nunca", "Nunca editei", "Quero começar do zero."],
          ["pouco", "Já mexi um pouco", "Conheço o básico."],
          ["canal", "Já tenho um canal", "Quero ganhar tempo."],
        ],
        {
          reacao: {
            nunca: "Ótimo! Vou explicar cada coisa com exemplo.",
            pouco: "Boa, então a aula vai ser um passeio.",
            canal: "Que bom! Vamos direto ao seu estilo.",
          },
        },
      ),
  },
  livre: {
    fala: "Pode falar do seu jeito. Eu junto as peças.",
    titulo: "Que canal você quer fazer?",
    segue: "É isso, Mestre",
    pronto: () =>
      (r.conversa || "").trim().length < 12 && "Conte só um pouquinho, ou escolha responder perguntas.",
    corpo: livre,
  },
  entendi: {
    fala: () => (falta().length > 3 ? "Gostei! Só faltam alguns detalhes." : "Vê se eu entendi direito."),
    titulo: "Foi isso que eu entendi",
    segue: () => (falta().length ? "Certo, vamos ao que falta" : "Está certo, seguir"),
    corpo: entendi,
  },
  tema: {
    fala: "Todo canal começa por um assunto.",
    titulo: "Sobre o que você quer falar?",
    pronto: () =>
      !r.temaId
        ? "Escolha um assunto. Dá para mudar depois."
        : r.temaId === "outro" && !r.tema?.trim() && "Escreva qual é o assunto.",
    corpo: () => {
      const c = campo("tema", {
        rotulo: "Conte com as suas palavras",
        dica: "Ex.: histórias estranhas que aconteceram de verdade",
        max: 160,
        voz: true,
      });
      return [
        escolhas("temaId", TEMAS, {
          classe: "fichas",
          ao: (v) => {
            const nomes = TEMAS.map((x) => x[1]);
            if (!r.tema || nomes.includes(r.tema)) {
              const n = v === "outro" ? "" : TEMAS.find((x) => x[0] === v)[1];
              guarda({ tema: n });
              c.querySelector("textarea").value = n;
            }
          },
        }),
        c,
        el(
          "details",
          {},
          el("summary", {}, "Ainda não sei o meu assunto"),
          txt(
            "Responda para você mesmo: qual assunto você puxa numa conversa sem ninguém pedir? O que os amigos vêm te perguntar?",
          ),
          txt(
            "Escolha o que chegar mais perto. O primeiro vídeo serve justamente para descobrir se você gosta.",
          ),
        ),
      ];
    },
  },
  publico: {
    fala: "Agora imagine uma pessoa só, do outro lado da tela.",
    titulo: "Quem é essa pessoa?",
    pronto: () => !r.publico && "Escolha para quem você quer falar.",
    corpo: () =>
      escolhas(
        "publico",
        [
          ["fas", "Já gosta do assunto", "Dá para ir direto aos detalhes."],
          ["novos", "Está começando agora", "A equipe explica cada termo."],
          ["todos", "É só curiosa", "A história tem que prender qualquer um."],
        ],
        {
          livre: "Ex.: gente que trabalha e só assiste à noite",
          reacao: {
            fas: "Então nada de explicar o óbvio.",
            novos: "Então a gente explica tudo com carinho.",
            todos: "Então a história vem primeiro.",
          },
        },
      ),
  },
  aparecer: {
    fala: "Tem canal enorme que nunca mostrou o rosto.",
    titulo: "Como você quer aparecer?",
    pronto: () => !r.aparecer && "Escolha um jeito. Dá para mudar depois.",
    corpo: () =>
      escolhas(
        "aparecer",
        [
          ["voz", "Só a minha voz", "O mais simples para começar. Imagens contam o resto."],
          ["rosto", "Meu rosto e a minha voz", "Cria mais proximidade. Um celular já filma bem."],
          ["personagem", "Um personagem com a minha voz", "Um desenho que fala por você. Dá mais trabalho."],
        ],
        {
          livre: "Ex.: só as minhas mãos mexendo nas coisas",
          reacao: {
            voz: "Boa escolha para começar.",
            rosto: "Coragem! O público gosta de gente.",
            personagem: "Então vamos precisar de mais alguém na equipe.",
          },
        },
      ),
  },
  tamanho: {
    fala: "Não existe tamanho certo. Existe o que cabe na sua história.",
    titulo: "Que tamanho de vídeo você quer fazer?",
    pronto: () => !r.tamanho && "Escolha um tamanho para começar.",
    corpo: () =>
      escolhas(
        "tamanho",
        [
          ["curto", "Curtinho", "Até 1 minuto, com a tela em pé. Bom para treinar."],
          ["medio", "Médio", "De 5 a 8 minutos. Cabe uma boa história."],
          ["longo", "Longo", "De 10 a 20 minutos. Pede mais fôlego."],
        ],
        {
          livre: "Ex.: às vezes curto, às vezes de meia hora",
          reacao: {
            curto: "Ótimo para pegar o jeito rápido.",
            medio: "Um bom meio do caminho.",
            longo: "Ambicioso! A equipe ajuda.",
          },
        },
      ),
  },
  tom: {
    fala: "É a mesma notícia, contada de três jeitos.",
    titulo: "Qual deles parece com você?",
    pronto: () => !r.tom && "Escolha o que soa mais natural na sua boca.",
    corpo: () => [
      escolhas(
        "tom",
        [
          ["amigo", "Conversa de amigo", NOTICIA.amigo],
          ["direto", "Direto ao ponto", NOTICIA.direto],
          ["suspense", "Com suspense", NOTICIA.suspense],
        ],
        {
          livre: "Ex.: meio irônico, como quem conta fofoca",
          classe: "falas",
          reacao: {
            amigo: "Dá até para ouvir você falando.",
            direto: "Simples e sem enrolação.",
            suspense: "Me arrepiei daqui.",
          },
        },
      ),
      txt("Dica: leia as três em voz alta.", "nota"),
    ],
  },
  nome: {
    fala: "Olhe para a parede do escritório enquanto escreve.",
    titulo: "Como o canal vai se chamar?",
    pronto: () => !r.nome?.trim() && "Escreva um nome. Pode ser provisório.",
    corpo: () => {
      r.cor || guarda({ cor: CORES[0][0] });
      r.boneco || guarda({ boneco: "dono1" });
      const bon = el(
          "div",
          { class: "bonecos", role: "group", "aria-label": "Seu boneco" },
          ["dono1", "dono2", "dono3", "dono4"].map((b, i) =>
            el(
              "button",
              {
                type: "button",
                "aria-label": `Boneco ${i + 1}`,
                "aria-pressed": quem() === b,
                onclick: (e) => {
                  guarda({ boneco: b });
                  toca("clique");
                  for (const o of e.currentTarget.parentNode.children)
                    o.setAttribute("aria-pressed", o === e.currentTarget);
                  tingir();
                  vida.gesto("dono", "acenando", 1.4);
                },
              },
              retrato(b, 62),
            ),
          ),
        ),
        livre = el("input", {
          type: "color",
          value: cor(),
          "aria-label": "Outra cor",
          title: "Outra cor",
          oninput: () => pinta(livre.value),
        }),
        cs = el(
          "div",
          { class: "cores", role: "group", "aria-label": "Cor do canal" },
          CORES.map(([c, n]) =>
            el("button", {
              type: "button",
              style: `background:${c}`,
              "aria-label": n,
              title: n,
              "aria-pressed": cor() === c,
              onclick: () => {
                toca("clique");
                pinta(c);
              },
            }),
          ),
          livre,
        ),
        pinta = (c) => {
          guarda({ cor: c });
          livre.value = c;
          for (const b of cs.querySelectorAll("button"))
            b.setAttribute("aria-pressed", CORES.find((x) => x[1] === b.title)[0] === c);
          tingir();
        };
      return [
        campo("nome", {
          rotulo: "Nome do canal",
          dica: "Ex.: Mapa Esquecido",
          max: 40,
          ao: () => pintarMarca(),
        }),
        txt("Curto e fácil de falar em voz alta. Dá para trocar depois.", "nota"),
        el("h3", {}, "Uma cor"),
        cs,
        el("h3", {}, "E este é você"),
        bon,
      ];
    },
  },
  aula: {
    fala: "Esta é a parte mais legal. Ligue uma coisa por vez e veja.",
    titulo: "Como um vídeo ganha vida",
    segue: "Entendi, vamos seguir",
    corpo: aula,
  },
  canais: {
    fala: "Agora a melhor parte: eu aprendo com quem você já admira.",
    titulo: "Quais canais você adora?",
    pular: true,
    corpo: () => telas.canais(),
    pronto: () =>
      telas.fase() === "procurando"
        ? "Só um instante, ainda estou procurando."
        : !["estudando", "pronto"].includes(telas.fase()) &&
          (telas.tem()
            ? "Clique em “Pode estudar”, ou pule por enquanto."
            : "Diga pelo menos um canal, ou pule por enquanto."),
  },
  estudo: {
    fala: () =>
      r.estudo
        ? "Olha o que eu descobri."
        : telas.andando()
          ? "Ainda estou estudando. Falta pouco."
          : "Sem canais, a gente escolhe na mão.",
    titulo: () =>
      r.estudo
        ? "É assim que a equipe vai editar"
        : telas.andando()
          ? "Estudando os seus canais"
          : "Vamos escolher o seu estilo",
    segue: () => (r.estudo ? "Gostei, seguir" : "Continuar"),
    pronto: () => telas.andando() && "Ainda estou estudando. Quando terminar, eu te mostro aqui.",
    corpo: () => telas.resultado(),
  },
  capas: {
    fala: "A capa é o que faz alguém clicar.",
    titulo: "Capas que fariam você clicar",
    pular: true,
    pronto: () =>
      !doTipo("capa").length && !r.jeito?.capas && "Guarde pelo menos uma, ou explique com as suas palavras.",
    corpo: () => [
      txt("Abra o YouTube e role a página. Parou os olhos em uma capa? Tire um print só dela."),
      passos(
        ["Aperte ", tecla("Windows"), " + ", tecla("Shift"), " + ", tecla("S"), "."],
        "Arraste o mouse em volta da capa.",
        ["Volte aqui e aperte ", tecla("Ctrl"), " + ", tecla("V"), "."],
      ),
      coleta("capa", {
        aceita: "image/png,image/jpeg,image/webp",
        meta: 3,
        chama: "Cole aqui, ou arraste a imagem para cá",
        botao: "Escolher do computador",
        tags: ["Cores", "Letras", "Rosto", "Bem simples", "Deixa curioso"],
      }),
      espaco(
        "capas",
        "Como você imagina a sua capa?",
        "Ex.: fundo escuro, uma foto grande e no máximo três palavras",
      ),
      el("p", { class: "achadas", role: "status" }),
    ],
  },
  movimento: {
    fala: "Lembra das letras animadas da aula? São elas.",
    titulo: "Letras e efeitos de que você gostou",
    pular: true,
    pronto: () =>
      !doTipo("movimento").length &&
      !r.jeito?.movimento &&
      "Guarde pelo menos uma, ou explique com as suas palavras.",
    corpo: () => [
      txt(
        "Pense num vídeo em que um texto entrou de um jeito bonito, ou a passagem de uma cena para outra te surpreendeu.",
      ),
      txt("O jeito mais fácil é mandar o link e o minuto. Um print também serve."),
      coleta("movimento", {
        aceita: "image/png,image/jpeg,image/webp,video/mp4,video/webm",
        meta: 3,
        comLink: true,
        chama: "Ou cole um print, ou arraste um vídeo curto",
        botao: "Escolher do computador",
        tags: ["O texto", "A entrada", "A passagem de cena", "O ritmo", "O efeito"],
      }),
      espaco(
        "movimento",
        "Explique o que você quer ver na tela",
        "Ex.: quero que o nome das pessoas apareça como etiqueta, bem discreto",
      ),
    ],
  },
  sons: {
    fala: "Feche os olhos e escute.",
    titulo: "Quais sons combinam com você?",
    pular: true,
    corpo: () => {
      const s = new Set(r.sons || []);
      return [
        el(
          "ul",
          { class: "ouvir" },
          [
            ["impacto", "Impacto", "Para a hora da virada"],
            ["passagem", "Passagem", "Para trocar de cena"],
            ["estalo", "Estalo", "Para uma letra que aparece"],
            ["suspense", "Suspense", "Para segurar a respiração"],
            ["trilha", "Música de fundo", "Para dar clima"],
          ].map(([k, n, d]) =>
            el(
              "li",
              {},
              el(
                "button",
                { type: "button", class: "toca", "aria-label": `Ouvir: ${n}`, onclick: () => efeito(k) },
                "▶",
              ),
              el(
                "label",
                {},
                el("span", {}, el("b", {}, n), el("small", {}, d)),
                el("input", {
                  type: "checkbox",
                  checked: s.has(k),
                  onchange: (e) => {
                    e.currentTarget.checked ? s.add(k) : s.delete(k);
                    guarda({ sons: [...s] });
                    toca("clique");
                  },
                }),
              ),
            ),
          ),
        ),
        el(
          "details",
          {},
          el("summary", {}, "Guardar um som de um vídeo"),
          coleta("som", {
            aceita: "audio/mpeg,audio/wav,audio/ogg,video/mp4",
            meta: 2,
            comLink: true,
            chama: "Arraste um som para cá",
            botao: "Escolher do computador",
          }),
        ),
        espaco("sons", "Que clima o som deve ter?", "Ex.: piano baixinho, sem barulho de susto"),
        txt(
          "Use música e sons que você tem permissão de usar. A Biblioteca de Áudio do YouTube é grátis e segura.",
          "nota",
        ),
      ];
    },
  },
  ritmo: {
    fala: "O mesmo trecho em três velocidades.",
    titulo: "Qual ritmo combina com você?",
    pronto: () => !r.ritmo && "Escolha um ritmo.",
    corpo: () => {
      const f = criarFilme({ cor: cor(), calmo: () => calmo.matches });
      limpar.push(() => f.parar());
      r.ritmo || guarda({ ritmo: "medio" });
      queueMicrotask(() => f.ritmo(r.ritmo));
      return [
        f.tela,
        escolhas(
          "ritmo",
          [
            ["calmo", "Calmo", "A imagem fica uns 5 segundos"],
            ["medio", "Equilibrado", "Troca a cada 3 segundos"],
            ["rapido", "Acelerado", "Troca a cada 1 ou 2 segundos"],
          ],
          { livre: "Ex.: rápido no começo e mais calmo no final", classe: "lado", ao: (v) => f.ritmo(v) },
        ),
      ];
    },
  },
  cartela: {
    fala: "Já coloquei o seu nome e a sua cor.",
    titulo: "Como as letras entram na tela?",
    pronto: () => !r.cartela && "Escolha um jeito.",
    corpo: () =>
      escolhas(
        "cartela",
        [
          ["limpa", "Limpa", "Desliza com calma"],
          ["papel", "Recorte de papel", "Divertida, feita à mão"],
          ["impacto", "Impacto", "Enorme, bate na tela"],
        ].map((x) => [...x, criarCartela(x[0], marca(), cor(), calmo.matches)]),
        { livre: "Ex.: letras com cara de máquina de escrever", classe: "vitrine" },
      ),
  },
  capa: {
    fala: "Três caminhos para a mesma história.",
    titulo: "Qual capa tem a sua cara?",
    pronto: () => !r.capa && "Escolha um caminho.",
    corpo: () => [
      escolhas(
        "capa",
        [
          ["grande", "Uma coisa bem grande", "Entende em um segundo"],
          ["dupla", "Dois lados", "Antes e depois, um contra o outro"],
          ["misterio", "Mistério", "Esconde a resposta"],
        ].map((x) => [
          ...x,
          capa(x[0], { titulo: "A ilha que apareceu do nada", cor: cor(), quem: quem(), marca: r.nome }),
        ]),
        { livre: "Ex.: sempre com um objeto e quase nenhum texto", classe: "vitrine" },
      ),
    ],
  },
  guia: {
    fala: "Juntei tudo o que você me contou.",
    titulo: "Este é o seu estilo",
    segue: "É a minha cara",
    corpo: guia,
  },
  ia: {
    fala: "Uma conversa sincera, antes de contratar todo mundo.",
    titulo: "Quem pensa é uma inteligência artificial",
    segue: "Entendi",
    corpo: () => [
      txt(
        "Os funcionários daqui são o rosto. Por trás, quem escreve, pesquisa e edita é uma IA instalada no seu computador.",
      ),
      el(
        "dl",
        { class: "contas" },
        el("dt", {}, "O escritório"),
        el("dd", {}, "É grátis."),
        el("dt", {}, "A IA"),
        el(
          "dd",
          {},
          "Tem conta própria e plano pago, direto com a empresa que faz. O preço é o do site dela.",
        ),
        el("dt", {}, "Sua senha"),
        el("dd", {}, "Você entra na janela da própria IA. Eu nunca vejo nem guardo."),
      ),
      escolhaDaIA((ia) => {
        r.ia = ia.id;
        esquecerFerramentas();
      }),
      txt("Escolha uma em que você já tenha conta. Dá para trocar depois, no menu Mais.", "nota"),
    ],
  },
  ferramentas: {
    fala: ensaioFala,
    titulo: "Preparando as ferramentas",
    corpo: ferramentas,
    pronto: () =>
      agora.ensaio &&
      ferr?.some((f) => !f.tem) &&
      "Clique em “Preparar tudo” antes de seguir, ou pule por enquanto.",
    pular: true,
  },
  equipe: {
    fala: "Chegou todo mundo! Olha eles aí.",
    titulo: "Esta é a sua equipe",
    corpo: () => [
      txt(
        "Cada um faz uma parte e passa para o próximo. Você só entra em três momentos: aprovar o que eles entregam, gravar a voz e publicar.",
      ),
      el(
        "ol",
        { class: "elenco" },
        elenco().map(([id, n, d]) =>
          el(
            "li",
            { class: id === "voce" ? "voce" : null },
            retrato(id === "voce" ? quem() : id, 46),
            el("span", {}, el("b", {}, n), el("small", {}, d)),
          ),
        ),
      ),
    ],
  },
  primeiro: {
    fala: "Hora de estrear. Comece pequeno.",
    titulo: "Qual vai ser o primeiro vídeo?",
    segue: "Abrir o meu escritório",
    pronto: () => !escolhido?.titulo?.trim() && "Escolha um dos assuntos ou escreva o seu.",
    corpo: primeiro,
  },
};
