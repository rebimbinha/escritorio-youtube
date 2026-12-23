// As partes do painel que explicam: o que cada pessoa fez, como falar com ela, os passos da publicação e a ajuda.
import { CHAMO, abrirNoPc, galeria, urlDe } from "./entregas.js";
import {
  CURTO,
  DONO,
  G,
  IDS,
  api,
  el,
  etapaDe,
  falar,
  faz,
  lembra,
  negrito,
  quando,
  quemE,
  recado,
  relogio,
  toca,
  video,
  vivoAqui,
} from "../comum.js";
import { abrir, entregue, gasto, parte } from "./painel.js";
import { retrato } from "./topo.js";
import { enviar } from "./conversa.js";
import { corDoCanal, escolhida, quero, titulos } from "./trabalho.js";
import { vida } from "../mapa/palco.js";
import { PALAVRAS, PERGUNTAS, responde } from "./ajuda.js";

const EU = {
  // na voz de cada um: o que eu vou fazer e o que você recebe
  pauta: ["procurar assuntos que combinam com o seu canal", "algumas opções para escolher"],
  inserts: ["achar as imagens que mostram o que você conta", "uma lista de imagens, com a fonte de cada uma"],
  roteiro: ["escrever o texto e conferir os fatos", "um texto pronto para ler em voz alta"],
  encaixe: [
    "ouvir a sua gravação inteira e comparar com o roteiro",
    "um resumo do que mudou na hora de gravar",
  ],
  montagem: ["tirar os silêncios e pôr cada imagem no lugar", "o vídeo montado, já com ritmo"],
  motion: ["criar as letras e os quadros que se mexem", "as animações no lugar, com as cores do canal"],
  personagem: ["colocar o seu personagem em cena", "o personagem falando com a sua voz"],
  som: ["pôr a música e os efeitos, sem cobrir a sua voz", "o vídeo completo, para você assistir e aprovar"],
  thumb: ["fazer as capas e os títulos", "três opções de cada, para escolher"],
  depois: ["olhar os números do vídeo", "o que funcionou e o que mudar no próximo"],
};
const EXEMPLOS = {
  pauta: ["Quero assuntos mais leves", "Procura algo sobre um tema da minha cidade"],
  inserts: ["Quero mais fotos antigas", "Troca a imagem da abertura"],
  roteiro: ["O começo está lento", "Deixa mais engraçado", "Encurta o final"],
  encaixe: ["O que eu esqueci de falar?"],
  montagem: ["Mais respiro no final", "Corta mais rápido no começo"],
  motion: ["Menos coisa na tela", "Letras maiores"],
  personagem: ["Aparece menos vezes"],
  som: ["Música mais baixa", "Tira o efeito do começo"],
  thumb: ["Letras maiores", "Quero uma capa mais simples"],
  depois: ["Onde as pessoas pararam de assistir?"],
  chefe: ["O que eu faço agora?", "O que falta para terminar?"],
};

export function criarGuiado({ feitoPor, repintar }) {
  const nomeArq = (c) =>
    CHAMO[c.replace(/^.*\//, "")]?.replace(/^./, (x) => x.toLowerCase()) ||
    {
      "estilo.md": "o seu estilo",
      voz: "a sua gravação",
      projeto: "o vídeo montado",
      referencias: "as suas referências",
    }[c.replace(/\/$/, "").replace(/^.*\//, "")];
  const lista = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l.at(-1)),
    dono = (id) => (DONO.includes(id) ? "você" : quemE(id));

  // ---------- "olha, o que eu fiz foi isto, e passei para tal pessoa"
  function conta(id) {
    const v = video();
    if (!v || DONO.includes(id) || id === "chefe") return null;
    const f =
        id === "pauta"
          ? { fez: [`Abri o vídeo “${v.titulo}”, com o assunto que você escolheu`] }
          : feitoPor(id),
      e = v.etapas[id],
      prox = id === "encaixe" ? "inserts" : IDS[IDS.indexOf(id) + 1],
      vivo = vivoAqui();
    if (vivo?.etapa === id) return null;
    if (f?.fez.length || e === "feito" || e === "aguardando") {
      const li = [...new Set((etapaDe(id)?.le || []).map(nomeArq).filter(Boolean))],
        rec = f?.recado,
        para = rec?.para || prox;
      return parte(
        "contou",
        el("h3", {}, "O que eu fiz"),
        li.length > 0 && id !== "pauta" && el("p", {}, `Usei ${lista(li)}.`),
        f?.fez.length > 0 &&
          el(
            "ul",
            { class: "checados" },
            f.fez.map((x) => el("li", {}, negrito(x))),
          ),
        e === "aguardando"
          ? el(
              "p",
              { class: "passagem" },
              retrato("voce", 34),
              el(
                "span",
                {},
                el("b", {}, "Estou esperando você. "),
                para
                  ? DONO.includes(para)
                    ? `Com o seu ok, é a sua vez: ${CURTO[para].toLowerCase()}.`
                    : `Com o seu ok, passo para ${dono(para)}.`
                  : "Confira e me diga se está bom.",
              ),
            )
          : para &&
              e === "feito" &&
              el(
                "p",
                { class: "passagem" },
                retrato(DONO.includes(para) ? "voce" : para, 34),
                el(
                  "span",
                  {},
                  el("b", {}, `Passei para ${dono(para)}. `),
                  rec?.texto && el("q", {}, rec.texto),
                ),
                !DONO.includes(para) &&
                  el("button", { class: "link", onclick: () => abrir(para) }, `Ver ${quemE(para)}`),
              ),
        f?.fim &&
          el(
            "p",
            { class: "nota" },
            `${f.ini ? `Levei ${relogio(f.fim - f.ini)}. ` : ""}Terminei ${quando(f.fim)}.`,
          ),
      );
    }
    if (f?.parou) return null;
    const antes = IDS[IDS.indexOf(id) - 1],
      [vou, recebe] = EU[id] || [];
    if (!vou) return null;
    return parte(
      "contou",
      el("h3", {}, e === "atual" ? "É a minha vez" : "Ainda não comecei"),
      el(
        "p",
        {},
        `${e === "atual" ? "Eu vou" : `Eu entro depois ${id === "depois" ? "que o vídeo estiver no ar" : antes ? `d${dono(antes) === "você" ? "a sua parte" : dono(antes)}` : "do começo"}. Aí vou`} ${vou}.`,
      ),
      el("p", {}, el("b", {}, "Você recebe: "), `${recebe}.`),
    );
  }

  // ---------- falar com a pessoa ali mesmo, escrevendo ou com a voz
  function falarCom(id, { responde: resp = false, titulo } = {}) {
    const nome = quemE(id),
      ta = el("textarea", {
        rows: 2,
        "data-guarda": "falar-" + id,
        placeholder: resp ? "Escreva a sua resposta" : "Peça uma mudança ou tire uma dúvida",
        "aria-label": `Falar com ${nome}`,
      }),
      ocup = vivoAqui();
    const manda = faz(async () => {
      const x = ta.value.trim();
      if (!x) {
        ta.focus();
        throw new Error("Escreva ou fale primeiro.");
      }
      await enviar(x, id);
      ta.value = "";
    });
    ta.onkeydown = (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        manda();
      }
    };
    return parte(
      "falar-com",
      el(
        "h3",
        {},
        titulo || (resp ? `Responder ${id === "chefe" ? "ao Mestre" : `para ${nome}`}` : `Falar com ${nome}`),
      ),
      el("div", { class: "com-voz" }, ta, falar(ta)),
      !resp &&
        el(
          "div",
          { class: "exemplos" },
          (EXEMPLOS[id] || []).map((x) =>
            el(
              "button",
              {
                type: "button",
                onclick: () => {
                  ta.value = x;
                  ta.focus();
                },
              },
              x,
            ),
          ),
        ),
      el(
        "div",
        { class: "linha" },
        el("button", { class: "leve", onclick: manda }, "Mandar"),
        el("span", { class: "nota" }, ocup ? "Tem gente trabalhando: o pedido entra na fila." : gasto()),
      ),
    );
  }

  // ---------- publicar: quatro passos, um de cada vez
  const passos = JSON.parse(lembra("passos") || "{}"),
    feitos = (v) => (passos[v.id] ||= {}),
    ORDEM = ["assistir", "exportar", "enviar", "avisar"];
  const faltam = (v) => ORDEM.filter((p) => !feitos(v)[p]),
    marca = (v, p, sim = true) => {
      feitos(v)[p] = sim;
      lembra("passos", JSON.stringify(passos));
      toca(sim ? "aprovar" : "clique");
      repintar();
    };
  const copia = (nome, t) =>
    el(
      "button",
      {
        type: "button",
        class: "link",
        onclick: faz(async () => {
          await navigator.clipboard.writeText(t);
          toca("papel");
          recado(`${nome} na área de transferência. É só colar.`);
        }),
      },
      `Copiar ${nome.toLowerCase()}`,
    );
  function publicar(v, itens, projeto, link) {
    const real = G.modo === "claude",
      agora = faltam(v)[0],
      curto = G.perfil?.tamanho === "curto",
      q = quero[v.id] || {},
      titulo = titulos[v.id]?.[q.titulo - 1] || v.titulo,
      pasta = `${G.pasta}/videos/${v.id}/final`,
      videos = itens.filter((a) => a.tipo === "video");
    if (v.etapas.thumb !== "feito")
      return [
        parte(
          "",
          el(
            "p",
            {},
            "Ainda falta a equipe terminar. Quando você aprovar a capa, os quatro passos da publicação aparecem aqui.",
          ),
          el("button", { class: "link", onclick: () => abrir(v.atual) }, "Ver onde está"),
        ),
      ];
    const passo = (p, nome, corpo, pronto) => {
      const ja = feitos(v)[p],
        aqui = agora === p,
        n = ORDEM.indexOf(p) + 1;
      return el(
        "li",
        { class: ja ? "ja" : aqui ? "agora" : "falta" },
        el("h3", {}, el("span", { class: "oculto" }, `Passo ${n}${ja ? ", feito" : ""}: `), nome),
        aqui &&
          el(
            "div",
            { class: "resultado" },
            corpo,
            pronto &&
              el(
                "div",
                { class: "linha" },
                el("button", { class: "forte", onclick: () => marca(v, p) }, pronto),
              ),
          ),
        ja &&
          p !== "avisar" &&
          el(
            "button",
            {
              class: "link",
              onclick: () => {
                for (const x of ORDEM.slice(ORDEM.indexOf(p))) feitos(v)[x] = false;
                marca(v, p, false);
              },
            },
            "Refazer",
          ),
      );
    };
    const topicos = (...l) =>
      el(
        "ol",
        { class: "passo-a-passo" },
        l.map((x) => el("li", {}, x)),
      );
    return [
      parte(
        "",
        el(
          "p",
          { class: "marco" },
          el("b", {}, "A equipe terminou! "),
          `${faltam(v).length === 1 ? "Falta 1 passo seu" : `Faltam ${faltam(v).length} passos seus`} para o vídeo ir ao ar.${real ? "" : " No ensaio, leia cada um e imagine que fez."}`,
        ),
        el(
          "ol",
          { class: "publicar" },
          passo(
            "assistir",
            "Assista até o fim",
            [
              el("p", {}, "Veja o vídeo inteiro, com som, sem mexer em nada. Depois confira:"),
              el(
                "ul",
                {},
                [
                  "Dá para ouvir a sua voz o tempo todo?",
                  "Os nomes e os números estão certos?",
                  "Tem alguma imagem repetida ou fora de hora?",
                  "Você tem permissão para usar tudo que aparece?",
                ].map((x) => el("li", {}, x)),
              ),
              real && galeria(projeto, v.id),
              el(
                "details",
                { "data-nome": "ruim" },
                el("summary", {}, "Achei algo errado"),
                el(
                  "p",
                  {},
                  "Clique em quem cuida daquela parte e conte o que viu e em que minuto. O vídeo volta para você depois do ajuste.",
                ),
                el(
                  "div",
                  { class: "linha" },
                  [
                    ["montagem", "Um corte"],
                    ["motion", "Uma letra"],
                    ["som", "O som"],
                    ["inserts", "Uma imagem"],
                  ].map(([i, n]) =>
                    el("button", { type: "button", class: "leve", onclick: () => abrir(i) }, n),
                  ),
                ),
              ),
            ],
            "Está bom, seguir",
          ),
          passo(
            "exportar",
            "Exporte o vídeo no FilmCraft",
            [
              el(
                "p",
                {},
                "Até aqui existe um projeto, que é a mesa de montagem. Exportar, ou renderizar, transforma o projeto em um arquivo de vídeo.",
              ),
              topicos(
                "Abra o projeto no FilmCraft.",
                [
                  "No menu ",
                  el("b", {}, "File"),
                  ", escolha ",
                  el("b", {}, "Export"),
                  " e depois ",
                  el("b", {}, "Media"),
                  ".",
                ],
                `Escolha o formato H.264, com tamanho ${curto ? "1080 × 1920, em pé" : "1920 × 1080"}.`,
                ["Salve nesta pasta: ", el("code", {}, pasta)],
                "Espere acabar e abra o arquivo para conferir.",
              ),
              el("div", { class: "linha" }, copia("Caminho da pasta", pasta)),
              el(
                "p",
                { class: "nota" },
                "Pode levar alguns minutos. Não feche o programa no meio. A equipe não faz esta parte: o vídeo final sai da sua mão.",
              ),
              videos.length > 0 && [
                el("p", { class: "chegou" }, el("b", {}, "Achei o seu vídeo")),
                galeria(videos, v.id),
              ],
            ],
            "Já exportei",
          ),
          passo(
            "enviar",
            "Envie para o YouTube",
            [
              escolhida(v),
              topicos(
                [
                  "Abra o ",
                  el(
                    "a",
                    { href: "https://studio.youtube.com", target: "_blank", rel: "noopener noreferrer" },
                    "YouTube Studio",
                  ),
                  " e clique em ",
                  el("b", {}, "Criar"),
                  " e em ",
                  el("b", {}, "Enviar vídeos"),
                  ".",
                ],
                "Arraste o arquivo que você exportou.",
                "Cole o título e escreva a descrição. Conte do que o vídeo trata nas duas primeiras linhas e dê os créditos do que usou.",
                "Em Miniatura, envie a capa. Se o YouTube pedir, confirme o seu telefone uma vez.",
                "Responda se o vídeo é feito para crianças e se tem cena realista criada por IA. Responda a verdade.",
                [
                  "Em Visibilidade, comece por ",
                  el("b", {}, "Não listado"),
                  ". Assista pelo link e, se estiver tudo certo, mude para ",
                  el("b", {}, "Público"),
                  ".",
                ],
              ),
              el(
                "div",
                { class: "linha" },
                copia("Título", titulo),
                el(
                  "button",
                  {
                    type: "button",
                    class: "link",
                    onclick: faz(async () => {
                      const a = entregue("thumb").find((x) => x.nome === "descricao.txt");
                      if (!a) throw new Error("Este vídeo não tem rascunho de descrição.");
                      await navigator.clipboard.writeText(await (await fetch(urlDe(a, v.id))).text());
                      toca("papel");
                      recado("Descrição na área de transferência. Complete o que está entre colchetes.");
                    }),
                  },
                  "Copiar descrição",
                ),
                el(
                  "button",
                  {
                    type: "button",
                    class: "link",
                    onclick: faz(async () => {
                      const c = entregue("thumb").find((x) => x.nome === `capa-${q.capa || 1}.png`);
                      if (!c) throw new Error("Não achei a capa. Ela fica na pasta capas do vídeo.");
                      await abrirNoPc(c, v.id, "pasta");
                    }),
                  },
                  "Achar a capa na pasta",
                ),
              ),
            ],
            "Já enviei",
          ),
          passo("avisar", "Avise que está no ar", [
            el(
              "p",
              {},
              "Cole o link aqui. O escritório marca o vídeo como publicado e o analista já sabe qual olhar.",
            ),
            link,
            !real &&
              el(
                "button",
                {
                  type: "button",
                  class: "link",
                  onclick: () => {
                    link.querySelector("textarea").value = "https://youtu.be/exemplo";
                  },
                },
                "Usar um link de exemplo",
              ),
            el(
              "div",
              { class: "linha" },
              el(
                "button",
                {
                  class: "forte",
                  onclick: faz(async () => {
                    const l = link.querySelector("textarea").value.trim();
                    if (!l) throw new Error("Cole o link do vídeo no YouTube.");
                    await api("/api/trabalhar", { etapa: "depois", video: v.id, publicado: l });
                    feitos(v).avisar = true;
                    lembra("passos", JSON.stringify(passos));
                    toca("aprovar");
                    vida.festa();
                    vida.estoura(1000, 700, ["#ffc936", "#fff6e8", corDoCanal(), "#5fd47f", "#6db6ff"], 60);
                    abrir("depois");
                  }),
                },
                "Está no ar!",
              ),
            ),
            el("p", { class: "nota" }, gasto()),
          ]),
        ),
      ),
      falarCom("chefe", { titulo: "Travou em algum passo?" }),
    ];
  }

  // ---------- ajuda
  function ajuda(botaoX) {
    const v = video(),
      e = el("textarea", {
        rows: 1,
        "data-guarda": "ajuda",
        placeholder: "Ex.: como mudo a música?",
        "aria-label": "A sua dúvida",
      }),
      saida = el("div", { class: "respostas", role: "status" });
    const bloco = (l) =>
      l.map(([p, r]) => el("details", { "data-nome": "aj-" + p }, el("summary", {}, p), el("p", {}, r)));
    const ve = () => {
      const x = e.value.trim();
      if (!x) return e.focus();
      const l = responde(x);
      toca("folha");
      saida.replaceChildren(
        ...(l.length
          ? l.map(([p, r]) => el("div", {}, el("b", {}, p), el("p", {}, r)))
          : [el("p", {}, "Essa eu não tenho pronta.")]),
        el(
          "button",
          {
            class: "link",
            onclick: faz(async () => {
              await enviar(x, "chefe");
              abrir("chefe");
            }),
          },
          l.length ? "Não era isso: perguntar ao Mestre" : "Perguntar ao Mestre",
        ),
        el("p", { class: "nota" }, gasto()),
      );
    };
    e.onkeydown = (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey) {
        ev.preventDefault();
        ve();
      }
    };
    return [
      el(
        "section",
        { class: "topo", style: "grid-template-columns:minmax(0,1fr) auto" },
        el("h2", { tabIndex: -1 }, "Ajuda"),
        botaoX,
      ),
      parte(
        "solto",
        el("div", { class: "com-voz" }, e, falar(e, { aoEscrever: ve })),
        el("button", { class: "leve", onclick: ve }, "Procurar"),
        saida,
      ),
      v?.atual &&
        parte(
          "",
          el("h3", {}, "Onde você está"),
          el(
            "p",
            {},
            `“${v.titulo}” está na parte “${CURTO[v.atual]}”. ${DONO.includes(v.atual) ? "É a sua vez." : `É a vez d${quemE(v.atual)}.`}`,
          ),
          el("button", { class: "leve", onclick: () => abrir(v.atual) }, "Ir para lá"),
        ),
      parte(
        "",
        el("h3", {}, "Como um vídeo anda por aqui"),
        el(
          "ol",
          { class: "caminho" },
          [
            ["Você escolhe o assunto", "e a equipe junta imagens e escreve o roteiro."],
            ["Você aprova o texto e grava a voz", "do seu jeito, com o que tiver."],
            ["A equipe corta, anima e põe o som", "um passando para o outro."],
            ["Você assiste e aprova", "e escolhe a capa e o título."],
            ["Você exporta e publica", "e depois o analista conta o que aprendeu."],
          ].map(([a, b]) => el("li", {}, el("b", {}, a), " ", b)),
        ),
      ),
      parte(
        "",
        el("h3", {}, "Onde pedir as coisas"),
        el(
          "ul",
          { class: "onde" },
          el(
            "li",
            {},
            el("b", {}, "Uma pessoa: "),
            "clique nela, no escritório ou na fileira de cima. No painel tem “Falar com…”.",
          ),
          el(
            "li",
            {},
            el("b", {}, "Todo mundo: "),
            "use a barra de baixo. Se escrever “capista, …”, vai direto para ela.",
          ),
          el("li", {}, el("b", {}, "Para sempre: "), "no painel da pessoa, “Combinar algo que vale sempre”."),
        ),
      ),
      parte("", el("h3", {}, "Perguntas comuns"), bloco(PERGUNTAS)),
      parte("", el("h3", {}, "O que quer dizer…"), bloco(PALAVRAS)),
    ];
  }
  return { conta, falarCom, publicar, ajuda, faltam };
}
