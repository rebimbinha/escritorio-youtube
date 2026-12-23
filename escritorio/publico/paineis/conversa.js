// A barra de baixo: falar com o Mestre, com uma pessoa ou com a equipe, por texto ou voz.

import {
  $,
  DONO,
  G,
  GENTE,
  QuemE,
  TRABALHAM,
  VIVOS,
  api,
  el,
  falar,
  faz,
  quemE,
  recado,
  situacao,
  toca,
  video,
  vivoAqui,
} from "../comum.js";
import { guiado, mural } from "../telas.js";
import { abrir } from "./painel.js";
import { nomeCanal, vida } from "../mapa/palco.js";
import { retrato } from "./topo.js";
import { entender } from "../chamar.js";
import { pintar } from "../ciclo.js";
let fala = "",
  boca = 0;
export const respondendo = () => {
  const pede = !G.paraChefe
    ? G.trabalhos.filter(
        (y) =>
          (G.aberto === "depois" && y.raia ? true : y.video === G.video && !y.raia) &&
          !VIVOS.includes(y.estado) &&
          y.podeResponder &&
          !y.visto &&
          ["pergunta", "pronto"].includes(y.estado) &&
          !(y.etapa === "pauta" && !y.resumo),
      )
    : [];
  const meu = pede.find((y) => (y.livre ? "chefe" : y.etapa) === G.aberto);
  return meu || (TRABALHAM.includes(G.aberto) ? null : pede[0]) || null;
}; // com o painel de alguém aberto, a barra fala com essa pessoa
export function pintarRodape() {
  const v = video(),
    vivo = vivoAqui() || G.trabalhos.find((x) => VIVOS.includes(x.estado)),
    lista = [...TRABALHAM, "chefe"].map((id) => [id, situacao(id)]);
  const urg =
    lista.find(([, s]) => s.txt === "quer seu ok") ||
    lista.find(([, s]) => s.cl === "erro") ||
    lista.find(([, s]) => s.chama === "?") ||
    lista.find(([, s]) => s.cl === "pronto");
  let txt,
    id,
    pose = "base",
    botao;
  if (urg) {
    id = urg[0];
    const eu = id === "chefe";
    txt =
      urg[1].txt === "quer seu ok"
        ? eu
          ? "Só continuo com o seu ok."
          : `${QuemE(id)} só continua com o seu ok.`
        : urg[1].cl === "erro"
          ? eu
            ? "Algo não deu certo aqui comigo."
            : `Algo não deu certo com ${quemE(id)}.`
          : urg[1].cl === "pronto"
            ? eu
              ? "Pronto, já tenho a resposta."
              : `${QuemE(id)} terminou!`
            : eu
              ? "Tenho uma pergunta para você."
              : id === "pauta"
                ? "Tem ideias esperando a sua escolha."
                : `${QuemE(id)} terminou e espera o seu ok.`;
    pose = urg[1].cl === "pronto" ? "joinha" : "surpreso";
    botao = "Ver agora";
  } else if (vivo) {
    id = vivo.etapa;
    const resto = vivo.livre ? [] : vivo.cadeia.slice(vivo.cadeia.indexOf(id) + 1);
    txt =
      id === "chefe"
        ? "Recebi! Estou vendo quem faz isso."
        : `${QuemE(id)} está trabalhando.${resto.length ? ` Depois passa para ${quemE(resto[0])}.` : " Quando acabar, eu te chamo."}`;
    botao = "Acompanhar";
  } else if (v?.atual) {
    id = v.atual;
    txt =
      id === "narracao"
        ? "Agora é com você: hora de gravar a voz."
        : id === "publicacao"
          ? `A equipe acabou! Agora ${guiado.faltam(v).length === 1 ? "falta 1 passo seu" : `faltam ${guiado.faltam(v).length} passos seus`}: ${{ assistir: "assista até o fim", exportar: "exporte o vídeo", enviar: "envie ao YouTube", avisar: "avise que está no ar" }[guiado.faltam(v)[0]] || "publicar"}.`
          : v.publicado
            ? "Esse já está no ar. Falta ver o que funcionou."
            : `Agora é a vez de quem ${{ inserts: "acha as imagens", roteiro: "escreve o texto", thumb: "faz as capas" }[id] || GENTE[id][1]}.`;
    pose = DONO.includes(id) ? "acenando" : "pensando";
    botao =
      id === "narracao" ? "Ir para a cabine" : id === "publicacao" ? "Continuar" : `Chamar ${quemE(id)}`;
  } else {
    txt = "Vamos achar o próximo assunto?";
    id = "pauta";
    botao = "Chamar a pauteira";
  }
  if (fala !== txt + id) {
    fala = txt + id;
    boca = 14;
    $("#chefe").pose = pose;
    $("#chefe").onclick = () => abrir(id);
    $("#fala").replaceChildren(
      el("div", {}, txt),
      el("button", { class: "link", onclick: () => abrir(id) }, botao),
    );
  }
  document.title =
    (lista.filter(([, s]) => s.chama).length ? "(!) " : "") + (nomeCanal() || "Meu escritório");
  pintarConversa();
}
const nomeCurto = (q) => (q === "todos" ? "Equipe inteira" : GENTE[q][0]),
  rosto = retrato;
const quemOuve = () => {
  const r = respondendo();
  return r ? (r.livre ? "chefe" : r.etapa) : TRABALHAM.includes(G.aberto) && !G.mural ? G.aberto : "chefe";
};
function pintarPara() {
  // mostra na hora quem vai receber o que está escrito
  const f = $("#conversa"),
    ta = f.querySelector("textarea"),
    d = f.querySelector(".para");
  if (!ta || !d) return;
  const r = respondendo(),
    base = quemOuve(),
    ps = ta.value.trim() ? entender(ta.value, base) : [{ quem: [base], chamou: false }],
    quem = [...new Set(ps.flatMap((p) => p.quem))],
    so = r && !ps.some((p) => p.chamou),
    ocup = vivoAqui() && quem.some((q) => q !== "pauta" && q !== "depois");
  const chave = JSON.stringify([quem, so, !!ocup, G.paraChefe, G.fila, !!r]);
  if (d.chave === chave) return;
  d.chave = chave;
  d.replaceChildren(
    ...[
      el("span", {}, so ? "Respondendo:" : "Vai para:"),
      ...quem.map((q) =>
        el(
          "span",
          { class: "vai" + (ps.some((p) => p.chamou) ? " chamado-na-barra" : "") },
          rosto(q, 24),
          nomeCurto(q),
        ),
      ),
      ocup && el("small", {}, "entra na fila"),
      r &&
        so &&
        el(
          "button",
          {
            type: "button",
            class: "link",
            onclick: () => {
              G.paraChefe = true;
              pintar();
            },
          },
          "Pedir outra coisa",
        ),
      !r &&
        G.paraChefe &&
        el(
          "button",
          {
            type: "button",
            class: "link",
            onclick: () => {
              G.paraChefe = false;
              pintar();
            },
          },
          "Voltar à resposta",
        ),
      G.fila.length > 0 &&
        el(
          "span",
          { class: "fila" },
          "Na fila:",
          G.fila.map((x) =>
            el(
              "span",
              {
                class: "vai" + (x.erro || x.preso ? " ruim" : ""),
                title:
                  x.erro ||
                  (x.preso
                    ? "Parou porque o anterior deu problema. Abra ele, veja e dispense, e a fila anda."
                    : x.texto),
              },
              rosto(x.quem, 24),
              nomeCurto(x.quem),
              el(
                "button",
                {
                  type: "button",
                  "aria-label": `Tirar da fila: ${nomeCurto(x.quem)}`,
                  onclick: faz(() => api("/api/fila-tirar", { id: x.id })),
                },
                "×",
              ),
            ),
          ),
        ),
    ].filter(Boolean),
  );
}
function ideias() {
  // frases prontas, conforme o momento do vídeo
  const v = video(),
    l = [];
  if (!v) return ["Pauteira, procura três ideias"];
  if (v.publicado) l.push("Analista, como esse vídeo está indo?", "Pauteira, procura três ideias");
  else {
    l.push("O que falta para terminar?");
    if (v.etapas.montagem === "feito") l.push("Sonoplasta, música mais baixa");
    if (v.etapas.roteiro === "feito") l.push("Roteirista, começo mais forte");
    l.push("Capista, quero letras maiores");
  }
  return l.slice(0, 3);
}
function pintarConversa() {
  const f = $("#conversa"),
    r = respondendo(),
    chave = JSON.stringify([r?.id, video()?.id, video()?.etapas]);
  if (f.chave === chave) return pintarPara();
  f.chave = chave;
  const velho = f.querySelector("textarea"),
    antes = velho?.value || "",
    tinha = velho && document.activeElement === velho;
  const c = campo({
      guarda: "conversa",
      dica: r ? "Escreva a sua resposta" : "Peça ou pergunte. Ex.: capista, quero letras maiores",
      linhas: 1,
      voz: true,
      icone: true,
    }),
    ta = c.querySelector("textarea");
  ta.setAttribute("aria-label", "Falar com a equipe");
  c.prepend(el("div", { class: "para", "aria-live": "polite" }));
  const usa = (x) => {
    ta.value = x;
    pintarPara();
    ta.focus();
    ta.setSelectionRange(x.length, x.length);
  };
  f.replaceChildren(
    c,
    el("button", { class: "forte", title: "Usa a IA e gasta do seu plano" }, "Mandar"),
    el(
      "div",
      { class: "ideias" },
      ideias().map((x) =>
        el("button", { type: "button", onpointerdown: (e) => e.preventDefault(), onclick: () => usa(x) }, x),
      ),
    ),
  );
  ta.value = antes;
  f.dataset.vazio = !antes;
  if (tinha) ta.focus();
  ta.oninput = () => {
    f.dataset.vazio = !ta.value;
    pintarPara();
  };
  ta.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      f.requestSubmit();
    }
  };
  f.onsubmit = faz(async () => {
    const x = ta.value.trim();
    if (!x) {
      ta.focus();
      return;
    }
    await enviar(x, quemOuve());
    ta.value = "";
    f.dataset.vazio = true;
    ta.blur();
    pintar();
  });
  pintarPara();
}
export async function enviar(x, base) {
  // a barra de baixo e o "Falar com…" de cada painel usam o mesmo caminho
  const r1 = respondendo(),
    meu = r1 && (r1.livre ? "chefe" : r1.etapa) === base;
  if (meu && !entender(x, base).some((p) => p.chamou)) {
    const q = await api("/api/responder", { id: r1.id, texto: x });
    if (q.fila) recado("Anotei a resposta. Ela vai assim que o de agora terminar.");
  } else {
    const { itens } = await api("/api/pedir", { video: G.video, texto: x, para: base });
    atender(itens);
  }
  G.paraChefe = false;
  toca("passar");
  pintar();
}
function atender(itens) {
  // quem foi chamado responde na hora
  if (G.mural) mural.mostrar(null);
  for (const { quem, comecou } of itens) {
    if (quem === "todos") {
      TRABALHAM.forEach((id, i) => setTimeout(() => vida.reage(id), i * 70));
      vida.falar(vida.gente[video()?.atual] || vida.gente.pauta, "Bora!", 3);
    } else if (vida.gente[quem]) {
      vida.reage(quem);
      vida.falar(vida.gente[quem], comecou ? "Deixa comigo!" : "Já anotei, sou o próximo.", 3);
    }
  }
}
setInterval(() => {
  if (boca > 0) boca--;
  $("#chefe").classList.toggle("falando", boca > 0);
}, 130);

// ---------- campo de texto
export function campo({ rotulo, guarda, dica = "", linhas = 2, voz = linhas > 1, icone = false }) {
  const ta = el("textarea", {
    "data-guarda": guarda,
    rows: linhas,
    placeholder: dica,
    "aria-label": rotulo || dica,
  });
  return voz
    ? el(
        "div",
        { class: "campo" },
        rotulo && el("span", {}, rotulo),
        el("div", { class: "com-voz" }, ta, falar(ta, { comNome: !icone })),
      )
    : el("label", { class: "campo" }, rotulo && el("span", {}, rotulo), ta);
}
