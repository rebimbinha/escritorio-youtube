// Um trabalho no painel: andamento, permissões, resultado, escolha da capa e o botão de começar.

import {
  $,
  CURTO,
  DONO,
  G,
  GENTE,
  IDS,
  PERFIL,
  QuemE,
  VIVOS,
  api,
  blocoDe,
  caminhoDe,
  el,
  etapaDe,
  faz,
  lembra,
  milhar,
  nomeVideo,
  perguntar,
  prosa,
  proxima,
  quemE,
  relogio,
  toca,
  video,
  vivoAqui,
} from "../comum.js";
import { abrir, comNova, entregue, gasto, parte, pensa, pintarPainel } from "./painel.js";
import { campo, respondendo } from "./conversa.js";
import { galeria, urlDe, ver } from "./entregas.js";
import { guiado, mural } from "../telas.js";
import { vida } from "../mapa/palco.js";
import { atualizar } from "../ciclo.js";
import { pautas } from "./pauta.js";
import { analises } from "./analises.js";
function turno(tr) {
  // quem já fez, quem está fazendo, quem vem depois, com o recado de cada passagem
  const livre = tr.livre,
    seq = livre ? [...new Set(["chefe", ...tr.bastoes.map((b) => b.para)])] : tr.cadeia,
    onde = seq.indexOf(tr.etapa),
    acabou = !VIVOS.includes(tr.estado);
  return el(
    "ol",
    { class: "turno" },
    seq.map((id, i) => {
      const b = tr.bastoes.find((x) => x.para === id),
        dep = tr.bastoes[tr.bastoes.indexOf(b) + 1],
        ini = b?.em || (i === 0 && tr.primeiro),
        fimE = i < onde ? dep?.em || tr.bastoes[0]?.em : tr.fim,
        st =
          i < onde || (acabou && i === onde && tr.estado !== "erro" && tr.estado !== "parado")
            ? "ja"
            : i === onde
              ? "agora"
              : "falta",
        dito = b?.recado || (i === 0 && tr.abertura);
      return el(
        "li",
        { class: st },
        el("b", {}, GENTE[id][0]),
        " ",
        el(
          "small",
          {},
          st === "falta"
            ? GENTE[id][1]
            : st === "ja"
              ? ini && fimE
                ? `levou ${relogio(fimE - ini)}`
                : "feito"
              : acabou
                ? "parou aqui"
                : "agora",
        ),
        dito && el("q", {}, b ? `${GENTE[b.de]?.[0] || "Você"}: “${dito}”` : `“${dito}”`),
        st === "agora" &&
          !acabou &&
          el(
            "ul",
            { class: "passos" },
            tr.passos
              .filter((x) => x.etapa === id || x.etapa === "dono")
              .slice(-7)
              .map((x) => el("li", {}, x.texto)),
          ),
      );
    }),
  );
}
function pedidos(tr) {
  return tr.pedidos.map((q) =>
    parte(
      "pede",
      el("h3", {}, "Posso fazer isto?"),
      el("p", {}, el("b", {}, q.titulo + ".")),
      q.porque && el("p", {}, `Motivo: ${q.porque}`),
      q.detalhe &&
        el(
          "details",
          { "data-nome": "d" + q.id, open: q.detalhe.length < 200 && !/arquivo|pasta/.test(q.titulo) },
          el("summary", {}, "Ver exatamente o quê"),
          el("pre", { tabIndex: 0 }, q.detalhe),
        ),
      el(
        "div",
        { class: "linha" },
        [
          ["sim", "Deixar", "forte"],
          ["nao", "Não deixar", "leve"],
        ].map(([d, n, c]) =>
          el(
            "button",
            {
              class: c,
              onclick: faz(async () => {
                await api("/api/decidir", {
                  id: tr.id,
                  pedido: q.id,
                  decisao: d,
                  motivo: $(`[data-guarda="m${q.id}"]`)?.value,
                });
                toca("clique");
              }),
            },
            n,
          ),
        ),
      ),
      q.sempre &&
        el(
          "button",
          {
            class: "link",
            onclick: faz(() => api("/api/decidir", { id: tr.id, pedido: q.id, decisao: "sempre" })),
          },
          q.sempre,
        ),
      el("p", { class: "nota" }, "Nada acontece sem o seu ok. Na dúvida, escolha “Não deixar”."),
      el(
        "details",
        { "data-nome": "motivo" + q.id },
        el("summary", {}, "Explicar o motivo"),
        campo({ guarda: "m" + q.id, dica: "Ex.: use só fotos antigas", linhas: 1 }),
      ),
    ),
  );
}
export function andamento(tr) {
  return [
    ...pedidos(tr),
    parte(
      "",
      el("h3", {}, tr.estado === "permissao" ? "Parado, esperando você" : "Trabalhando agora"),
      tr.recado ? el("p", {}, `Você pediu: “${tr.recado}”`) : tr.resumo && el("p", {}, tr.resumo),
      turno(tr),
      el(
        "div",
        { class: "linha" },
        el(
          "button",
          {
            class: "leve",
            onclick: () =>
              perguntar(
                "Parar este trabalho?",
                "O que já foi gravado nos arquivos fica como está. O resto se perde.",
                "Parar",
                () => api("/api/parar", { id: tr.id }),
              ),
          },
          "Parar",
        ),
        el(
          "span",
          { class: "nota", "data-desde": tr.inicio },
          "Começou há " + relogio(Date.now() - tr.inicio),
        ),
      ),
    ),
  ];
}
const CONSERTO = {
  login:
    "Falta entrar de novo na conta da IA. Clique em Entrar, no aviso amarelo do topo, e mande outra vez.",
  limite:
    "O uso do seu plano acabou por enquanto. Espere ele voltar e mande de novo: o que já foi feito está salvo.",
  internet: "Parece problema de internet. Espere uns minutos e mande de novo.",
};
// a escolha da capa é no clique, na própria imagem e no próprio título
export const quero = JSON.parse(lembra("quero") || "{}"),
  titulos = {};
export function escolhida(v) {
  // a capa e o título que a pessoa escolheu, juntos, como vão aparecer
  const q = quero[v.id],
    a = q?.capa && entregue("thumb").find((x) => x.nome === `capa-${q.capa}.png`);
  if (!a) return null;
  if (!titulos[v.id]) escolheCapa(v);
  return el(
    "figure",
    { class: "cartao-final" },
    el("img", { src: urlDe(a, v.id), alt: "Capa escolhida" }),
    el("figcaption", {}, titulos[v.id]?.[q.titulo - 1] || v.titulo),
  );
}
function escolheCapa(v) {
  const q = (quero[v.id] ||= {}),
    tudo = entregue("thumb"),
    capas = tudo.filter((a) => a.tipo === "imagem").sort((a, b) => a.nome.localeCompare(b.nome)),
    txt = tudo.find((a) => a.nome === "titulos.md");
  if (txt && !titulos[v.id]) {
    titulos[v.id] = ["", "", ""];
    fetch(urlDe(txt, v.id))
      .then((r) => r.text())
      .then((t) => {
        titulos[v.id] = [...t.matchAll(/^\d+[.)]\s+(.+)$/gm)].map((m) => m[1]);
        $("#painel").chave = null;
        pintarPainel();
      })
      .catch(() => {});
  }
  const grupo = (k, nome, itens) =>
    el(
      "div",
      { class: "escolhas " + k, role: "radiogroup", "aria-label": nome },
      itens.map((x, i) =>
        el(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": q[k] === i + 1,
            "aria-label": `${nome} ${i + 1}`,
            onclick: (ev) => {
              q[k] = i + 1;
              lembra("quero", JSON.stringify(quero));
              toca("clique");
              for (const b of ev.currentTarget.parentNode.children)
                b.setAttribute("aria-checked", b === ev.currentTarget);
            },
          },
          x,
        ),
      ),
    );
  return el(
    "div",
    { class: "resultado" },
    el("h3", {}, "Escolha a capa"),
    grupo(
      "capa",
      "Capa",
      capas.map((a) => el("img", { src: urlDe(a, v.id), alt: a.legenda || a.nome })),
    ),
    capas.length > 0 &&
      el(
        "button",
        {
          class: "link",
          style: "justify-self:start",
          onclick: () => ver(capas[(q.capa || 1) - 1], v.id, capas),
        },
        "Ver em tamanho grande",
      ),
    el("h3", {}, "E o título"),
    grupo(
      "titulo",
      "Título",
      (titulos[v.id] || []).map((t, i) => el("span", {}, t || `Título ${i + 1}`)),
    ),
  );
}
export function relato(tr) {
  const radar = tr.etapa === "pauta" && !tr.resumo,
    v = G.videos.find((x) => x.id === tr.video),
    ruim = ["erro", "parado"].includes(tr.estado);
  const tit = { pronto: "Terminou", pergunta: "Preciso de você", erro: "Deu problema", parado: "Foi parado" }[
    tr.estado
  ];
  const pedeOk =
    !ruim &&
    !radar &&
    !tr.livre &&
    v &&
    v.etapas[tr.etapa] !== "feito" &&
    etapaDe(tr.etapa)?.aprovacao &&
    tr.etapa !== "pauta";
  return [
    tr.board &&
      parte(
        "",
        el(
          "div",
          { class: "linha" },
          el("button", { class: "forte", onclick: () => mural.mostrar("canal", tr.board) }, "Ver a análise"),
        ),
      ),
    parte(
      "",
      !pedeOk && el("h3", {}, tit),
      tr.recado && el("p", { class: "nota" }, `Você pediu: “${tr.recado}”`),
      tr.problema && el("p", {}, el("b", {}, CONSERTO[tr.problema])),
      tr.resultado &&
        (tr.problema
          ? el(
              "details",
              { "data-nome": "erro" },
              el("summary", {}, "Mensagem original"),
              el("p", { class: "nota" }, tr.resultado),
            )
          : prosa(tr.resultado)),
    ),
    tr.ver.length > 0 &&
      !(pedeOk && tr.etapa === "thumb") &&
      parte(
        "",
        el("h3", {}, tr.cadeia.length > 1 && !tr.livre ? "O que a equipe entregou" : "O que eu entreguei"),
        galeria(tr.ver, tr.video),
      ),
    ((tr.cadeia.length > 1 && !tr.livre) || tr.bastoes.length > 0) &&
      parte(
        "",
        el(
          "details",
          { "data-nome": "turno" },
          el("summary", {}, "Quem fez o quê, passo a passo"),
          turno(tr),
        ),
      ),
    tr.gasto &&
      parte(
        "",
        el(
          "details",
          { "data-nome": "gasto" },
          el("summary", {}, "Quanto gastou"),
          el(
            "p",
            {},
            `Leu ${milhar(tr.gasto.novo)} pedaços novos de texto e escreveu ${milhar(tr.gasto.escrito)}.`,
          ),
        ),
      ),
    !ruim &&
      tr.podeResponder &&
      !radar &&
      !tr.visto &&
      !pedeOk &&
      parte(
        "solto",
        el(
          "button",
          { class: "link", onclick: faz(() => api("/api/visto", { id: tr.id })) },
          "Já vi, obrigado",
        ),
      ),
    pedeOk && parte(tr.etapa === "thumb" ? "" : "decide", botaoOk(tr.etapa, v)),
  ];
}
function botaoOk(id, v) {
  // aprovar passa o trabalho adiante sozinho
  const prox = id === "encaixe" ? "inserts" : proxima(id),
    seg = prox && !DONO.includes(prox) ? blocoDe(prox) : [],
    dep = seg.length
      ? `Depois do seu ok, ${seg.length > 1 ? "seguem" : "segue"} ${caminhoDe(seg)}. ${gasto()}`
      : prox === "narracao"
        ? `Depois do seu ok, é a sua vez de gravar.`
        : prox === "publicacao"
          ? `Depois do seu ok, eu mostro como exportar e publicar.`
          : gasto();
  return el(
    "div",
    { class: "resultado" },
    id === "som" && G.modo === "claude" && el("p", {}, "Antes de aprovar, assista ao vídeo inteiro."),
    id === "thumb" && escolheCapa(v),
    el(
      "div",
      { class: "linha" },
      el(
        "button",
        {
          class: "forte",
          onclick: faz(async () => {
            const q = quero[v.id] || {},
              escolha = id === "thumb" ? `capa ${q.capa} com o título ${q.titulo}` : "";
            if (id === "thumb" && !(q.capa && q.titulo)) {
              document
                .querySelector(q.capa ? "#painel .escolhas.titulo" : "#painel .escolhas.capa")
                ?.scrollIntoView({ block: "center", behavior: "smooth" });
              throw new Error(q.capa ? "Falta escolher o título." : "Escolha uma capa e um título.");
            }
            await api("/api/trabalhar", {
              etapa: id,
              video: v.id,
              aprovar: true,
              nova: comNova(),
              recado: escolha,
            });
            toca("pronto");
            const p = vida.gente[id];
            vida.estoura(p.x, p.y - 40, ["#5fd47f", "#ffc936", corDoCanal(), "#6db6ff"], 34);
            await atualizar();
            const prox = IDS[IDS.indexOf(id) + 1];
            if (!seg.length && DONO.includes(prox)) setTimeout(() => G.aberto === id && abrir(prox), 900);
          }),
        },
        seg.length ? "Aprovar e seguir" : "Aprovar",
      ),
    ),
    el("p", { class: "nota" }, dep),
    seg.length > 0 && pensa(seg[0]),
  );
}
export const corDoCanal = () => PERFIL.perfil.respostas.cor || "#19a583";
export function daEquipe(id, tr) {
  const v = video(),
    vivo = tr && VIVOS.includes(tr.estado),
    partes = [];
  if (vivo && tr.video && tr.video !== G.video)
    partes.push(
      parte("solto", el("p", { class: "nota" }, `Ele está em outro vídeo: ${nomeVideo(tr.video)}.`)),
    );
  if (vivo)
    return [...partes, tr.etapa !== id && guiado.conta(id), ...andamento(tr), guiado.falarCom(id)].filter(
      Boolean,
    );
  partes.push(guiado.conta(id));
  const mostra =
    tr && tr.etapa === id && !(id === "pauta" && !tr.resumo && !["erro", "parado"].includes(tr.estado));
  if (mostra) partes.push(...relato(tr));
  if (id === "pauta") return [...partes, ...pautas()];
  if (id === "depois" && !(mostra && v && v.publicado && v.etapas.depois !== "feito"))
    partes.push(...analises());
  const itens = entregue(id);
  if (!mostra && v?.etapas[id] === "aguardando")
    partes.push(
      parte("", el("h3", {}, "Falta o seu ok"), el("p", {}, v.ondeParou), galeria(itens, G.video)),
      parte("decide", botaoOk(id, v)),
    );
  const jaFez = v && (["feito", "aguardando"].includes(v.etapas[id]) || mostra),
    r = respondendo(),
    espera = r && r.etapa === id && !r.livre;
  if (!mostra && v?.etapas[id] !== "aguardando" && itens.length)
    partes.push(parte("", el("h3", {}, "O que eu entreguei"), galeria(itens, G.video)));
  if (jaFez || vivoAqui()) {
    const f = guiado.falarCom(id, {
        responde: espera && r.estado === "pergunta" && !etapaDe(id)?.aprovacao,
        titulo: espera && v.etapas[id] === "aguardando" ? "Quer mudar alguma coisa antes?" : null,
      }),
      i = partes.findIndex((x) => x?.className === "decide");
    i > 0 ? partes.splice(i, 0, f) : partes.push(f);
  }
  partes.push(ordem(id, v, mostra));
  return partes.filter(Boolean);
}
const DICA = {
  inserts: "Ex.: quero fotos antigas",
  roteiro: "Ex.: começa com uma pergunta",
  montagem: "Ex.: mais respiro no final",
  motion: "Ex.: pouca coisa na tela",
  som: "Ex.: música mais calma",
  thumb: "Ex.: letras maiores",
};
function ordem(id, v, depoisDoRelato) {
  const ocupado = vivoAqui(),
    prod = G.videos.find((x) => x.emProducao),
    noAr = v?.publicado && id !== "depois",
    cedo = id === "depois" && v && !v.publicado,
    feito = v?.etapas[id] === "feito" && id !== "depois";
  const barrado = !v
    ? "Escolha um vídeo primeiro."
    : ocupado
      ? `${QuemE(ocupado.etapa)} está neste vídeo agora. É uma pessoa por vez.`
      : noAr
        ? "Esse vídeo já está no ar."
        : cedo
          ? "Esta parte começa quando o vídeo estiver no ar."
          : null;
  if (barrado)
    return parte(
      "",
      el("p", {}, barrado),
      ocupado && el("button", { class: "link", onclick: () => abrir(ocupado.etapa) }, "Acompanhar"),
      cedo &&
        !noAr &&
        !ocupado &&
        el("button", { class: "link", onclick: () => abrir("publicacao") }, "Ir para a estreia"),
    );
  const antes = IDS.slice(1, IDS.indexOf(id)).filter((i) => v.etapas[i] !== "feito"),
    c = blocoDe(id),
    so = c.length === 1;
  const avisos = [
    prod && prod.id !== v.id && id !== "depois" && `Você também está fazendo “${prod.titulo}”.`,
    antes.length > 0 &&
      !(v.etapas[id] === "aguardando") &&
      `Antes daqui ainda falta: ${antes.map((i) => CURTO[i].toLowerCase()).join(", ")}.`,
    feito && "Esta parte já está pronta. Pedir de novo refaz o trabalho.",
  ].filter(Boolean);
  const manda = (s) =>
    faz(async () => {
      await api("/api/trabalhar", {
        etapa: id,
        video: v.id,
        so: s,
        nova: comNova(),
        recado: $("[data-guarda=recado]")?.value,
      });
      const r = $("[data-guarda=recado]");
      if (r) r.value = "";
      toca("passar");
    });
  const fimDe = c.at(-1),
    corpo = [
      avisos.map((a) => el("p", { class: "nota" }, a)),
      campo({
        rotulo: "Quer do seu jeito? Conte aqui (não é obrigatório)",
        guarda: "recado",
        dica: DICA[id] || "Escreva do seu jeito",
      }),
      el(
        "div",
        { class: "linha" },
        el(
          "button",
          { class: feito || depoisDoRelato ? "leve" : "forte", onclick: manda(so) },
          feito ? "Fazer de novo" : "Pode começar",
        ),
        !so && el("button", { class: "link", onclick: manda(true) }, `Só ${quemE(id)}, sem seguir`),
      ),
      el(
        "p",
        { class: "nota" },
        (so ? "" : `Um passa para o outro: ${caminhoDe(c)}. `) +
          (etapaDe(fimDe)?.aprovacao ? "No fim, param e te chamam. " : "") +
          gasto(),
      ),
      pensa(id),
    ];
  const cedoDemais = !feito && !depoisDoRelato && v.atual !== id && antes.length > 0;
  if (cedoDemais)
    return parte(
      "",
      el(
        "button",
        { class: "leve", onclick: () => abrir(v.atual) },
        DONO.includes(v.atual) ? "Ir para a sua parte" : `Ir para quem está na vez: ${quemE(v.atual)}`,
      ),
      el(
        "details",
        { "data-nome": "refazer" },
        el("summary", {}, "Começar por aqui mesmo assim"),
        el("div", { class: "resultado" }, corpo),
      ),
    );
  return depoisDoRelato || feito || v.etapas[id] === "aguardando"
    ? parte(
        "",
        el(
          "details",
          { "data-nome": "refazer" },
          el("summary", {}, "Refazer esta parte do zero"),
          el("div", { class: "resultado" }, corpo),
        ),
      )
    : parte("", corpo);
}
