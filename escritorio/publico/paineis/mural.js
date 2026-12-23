// As duas telas grandes: o relatório do vídeo (quem fez o quê) e o board do canal (números e análises).
import {
  $,
  CURTO,
  DONO,
  G,
  GENTE,
  IDS,
  VIVOS,
  api,
  el,
  faz,
  min,
  negrito,
  nomeVideo,
  prosa,
  quando,
  quemE,
  recado,
  relogio,
  toca,
  video,
} from "../comum.js";
import { campo } from "./conversa.js";
import { abrirNoPc, urlDe, ver } from "./entregas.js";
import { retrato } from "./topo.js";
import { abrir } from "./painel.js";
import { criarArquivo } from "./arquivo.js";
export function criarMural({ repintar }) {
  const caixa = $("#mural");
  let abre = null,
    metrica = 1,
    escolhida = null,
    filtro = "tudo";

  const arquivo = criarArquivo({
    irCanal: () => mostrar("canal"),
    repintar: (topo) => {
      pintar();
      if (topo) caixa.scrollTop = 0;
    },
  });

  // ---------- dicas: o que o dono quer que cada um melhore
  const dicasDe = (id) => (G.dicas || []).filter((d) => d.quem === id && (!d.video || d.video === G.video));
  function dicas(id, aberto) {
    const todas = dicasDe(id),
      valendo = todas.filter((d) => d.ativa),
      velhas = todas.filter((d) => !d.ativa),
      chave = "dica-" + id;
    const muda = (d, ativa) =>
      faz(async () => {
        const r = await api("/api/dica-guardar", { id: d.id, ativa });
        G.dicas = r.dicas;
        repintar();
      });
    const uma = (d) =>
      el(
        "li",
        {},
        el("span", {}, d.texto),
        el(
          "small",
          {},
          [
            d.video ? "só neste vídeo" : "vale sempre",
            d.usos.length
              ? `já foi junto em ${d.usos.length} ${d.usos.length > 1 ? "trabalhos" : "trabalho"}, o último ${quando(d.usos[0].em)}`
              : "vale a partir do próximo trabalho",
          ].join(". ") + ".",
        ),
        el(
          "button",
          { class: "link", onclick: muda(d, !d.ativa) },
          d.ativa ? "Não vale mais" : "Voltar a valer",
        ),
      );
    return [
      valendo.length > 0 && el("ul", { class: "dicas" }, valendo.map(uma)),
      el(
        "div",
        { class: "resultado" },
        campo({
          rotulo: aberto ? "O que vale sempre?" : null,
          guarda: chave,
          dica: "Ex.: corta mais seco quando eu respiro",
          linhas: 1,
        }),
        el(
          "div",
          { class: "linha" },
          el(
            "button",
            {
              class: "leve",
              onclick: faz(async () => {
                const ta = document.querySelector(`[data-guarda="${chave}"]`),
                  so = $("#so-" + id)?.checked;
                if (!ta.value.trim()) {
                  ta.focus();
                  return;
                }
                const r = await api("/api/dica", {
                  quem: id,
                  texto: ta.value.trim(),
                  video: so ? G.video : undefined,
                });
                ta.value = "";
                G.dicas = r.dicas;
                toca("papel");
                recado(`Guardei. O ${min(id)} recebe no próximo trabalho.`);
                repintar();
              }),
            },
            "Guardar dica",
          ),
          G.video &&
            el(
              "label",
              { class: "opcao curta" },
              el("input", { type: "checkbox", id: "so-" + id }),
              "só neste vídeo",
            ),
        ),
      ),
      velhas.length > 0 &&
        el(
          "details",
          { "data-nome": "velhas" + id },
          el("summary", {}, `Dicas que não valem mais (${velhas.length})`),
          el("ul", { class: "dicas" }, velhas.map(uma)),
        ),
    ];
  }

  // ---------- o que cada um fez neste vídeo, do trabalho mais novo para trás
  function feitoPor(id) {
    // uma conversa rápida não apaga o relatório: vale o trabalho mais novo que contou o que fez
    const meus = G.trabalhos.filter((t) => t.video === G.video && t.relatos?.some((r) => r.etapa === id)),
      relato = (t) => t.relatos.findLast((r) => r.etapa === id);
    let meu = null;
    for (const t of [meus.find((x) => VIVOS.includes(x.estado) || relato(x).fez.length) || meus[0]].filter(
      Boolean,
    )) {
      const r = relato(t);
      const vivo = VIVOS.includes(t.estado) && t.etapa === id,
        b = t.bastoes.findLast((x) => x.de === id && x.em >= r.ini);
      meu = {
        fez: r.fez,
        agora: vivo && t.fala,
        ini: r.ini,
        fim: r.fim,
        recado: b && { para: b.para, texto: b.recado },
        arquivos: r.arquivos,
        pediu: t.recado,
        texto: !r.fez.length && !vivo && t.etapa === id ? t.resultado : null,
        parou: t.etapa === id && ["erro", "parado"].includes(t.estado) ? t.fala : null,
        pergunta: t.etapa === id && t.estado === "pergunta" && !t.visto,
      };
    }
    return meu;
  }
  const mini = (itens, v) => {
    const f = itens.filter((a) => a.tipo === "imagem").slice(0, 4),
      r = itens.filter((a) => a.tipo !== "imagem").slice(0, 4);
    return [
      f.length > 0 &&
        el(
          "div",
          { class: "minis" },
          f.map((a) =>
            el(
              "button",
              { title: a.legenda || a.nome, onclick: () => ver(a, v, f) },
              el("img", { src: urlDe(a, v), alt: a.legenda || a.nome, loading: "lazy" }),
            ),
          ),
        ),
      r.length > 0 &&
        el(
          "p",
          { class: "nomes" },
          r.map((a) =>
            el(
              "button",
              { class: "link", onclick: faz(() => (a.tipo === "projeto" ? abrirNoPc(a, v) : ver(a, v))) },
              a.nome,
            ),
          ),
        ),
    ];
  };
  const PRONTO = {
    pauta: "Assunto escolhido",
    inserts: "Imagens escolhidas",
    roteiro: "Texto pronto para gravar",
    narracao: "Voz gravada",
    encaixe: "Voz conferida",
    montagem: "Vídeo montado",
    motion: "Animações no lugar",
    personagem: "Personagem em cena",
    som: "Som no lugar",
    thumb: "Capas e títulos prontos",
    publicacao: "Vídeo no ar",
    depois: "Lições anotadas",
  };
  function relatorio() {
    const v = video();
    if (!v) return [el("p", {}, "Escolha um vídeo primeiro.")];
    const vivo = G.trabalhos.find((x) => x.video === v.id && VIVOS.includes(x.estado)),
      feitas = IDS.filter((i) => v.etapas[i] === "feito").length;
    const linhas = IDS.map((id) => {
      const f = feitoPor(id),
        e = v.etapas[id],
        dono = DONO.includes(id),
        itens = f?.arquivos?.length ? f.arquivos : G.entregas[v.id + id] || [],
        qd = dicasDe(id).filter((d) => d.ativa).length,
        agora = !!f?.agora || vivo?.etapa === id,
        espera = f?.pergunta || e === "aguardando";
      const st = agora
        ? "Trabalhando"
        : espera
          ? "Espera o seu ok"
          : f?.parou
            ? "Parou no meio"
            : e === "feito"
              ? "Pronto"
              : e === "atual"
                ? dono
                  ? "É a sua vez"
                  : "É o próximo"
                : "Ainda não";
      const curto = agora ? f?.agora : f?.fez[0] || (e === "feito" ? PRONTO[id] : ""),
        fotos = itens.filter((a) => a.tipo === "imagem").slice(0, 3),
        mais = (f?.fez.length || 0) - (agora ? 0 : 1);
      return el(
        "li",
        { class: agora ? "agora" : espera ? "espera" : "f-" + e },
        el(
          "details",
          { "data-nome": "r" + id, open: abre === id },
          el(
            "summary",
            {},
            retrato(id, 46),
            el("b", {}, dono ? "Você" : GENTE[id][0], el("small", {}, CURTO[id])),
            el("span", { class: "estado" }, st),
            el("span", { class: "curto" }, curto || "", mais > 0 && el("small", {}, ` e mais ${mais}`)),
            el(
              "span",
              { class: "minis" },
              fotos.map((a) => el("img", { src: urlDe(a, v.id), alt: "", loading: "lazy" })),
            ),
          ),
          el(
            "div",
            { class: "dentro" },
            el(
              "div",
              { class: "fez" },
              f?.pediu && el("p", {}, "Você pediu: ", el("q", {}, f.pediu)),
              f?.fez.length > 0 &&
                el(
                  "ul",
                  { class: "checados" },
                  f.fez.map((x) => el("li", {}, negrito(x))),
                ),
              f?.texto && prosa(f.texto),
              f?.parou && el("p", {}, f.parou),
              !f?.fez.length &&
                !f?.texto &&
                !itens.length &&
                el("p", { class: "nota" }, e === "feito" ? "Pronto." : "Nada por aqui ainda."),
              mini(itens, v.id),
              f?.recado &&
                el(
                  "p",
                  { class: "passou" },
                  retrato(f.recado.para, 30),
                  `Passou para ${DONO.includes(f.recado.para) ? "você" : quemE(f.recado.para)}`,
                ),
              (f?.fim || f?.conversa) &&
                el(
                  "p",
                  { class: "nota" },
                  [
                    f.fim && `${f.ini ? `levou ${relogio(f.fim - f.ini)}, ` : ""}${quando(f.fim)}`,
                    f.conversa && "direto pela conversa da IA",
                  ]
                    .filter(Boolean)
                    .join(", "),
                ),
              el(
                "button",
                {
                  class: "link",
                  onclick: () => {
                    mostrar(null);
                    abrir(id);
                  },
                },
                dono ? "Ir para a sua parte" : `Falar com ${quemE(id)}`,
              ),
            ),
            !dono &&
              el(
                "div",
                { class: "melhora" },
                el("h4", {}, qd ? `O que vale sempre (${qd})` : "Combinar algo que vale sempre"),
                dicas(id),
              ),
          ),
        ),
      );
    });
    return [
      el(
        "header",
        {},
        el(
          "div",
          {},
          el("h2", { tabIndex: -1 }, "O que cada um fez"),
          el(
            "p",
            {},
            `${v.titulo}${/[?!.]$/.test(v.titulo) ? "" : "."} ${v.publicado ? "Já está no ar." : `${feitas} de ${IDS.length} etapas feitas.`}`,
          ),
        ),
        fecha(),
      ),
      el("ol", { class: "entregas" }, linhas),
    ];
  }

  // ---------- board do canal
  const barras = (itens, un, titulo) => {
    const max = Math.max(...itens.map((i) => i.valor || 0), 0.0001);
    return el(
      "div",
      {
        class: "barras",
        role: "img",
        "aria-label": titulo + ": " + itens.map((i) => `${i.nome} ${i.dito ?? i.valor + un}`).join("; "),
      },
      itens.map((i) =>
        el(
          "div",
          { class: "barra", title: `${i.nome}: ${i.dito ?? i.valor.toLocaleString("pt-BR") + un}` },
          el("span", {}, i.nome),
          el(
            "i",
            {},
            i.valor !== null && el("u", { style: `width:${Math.max(0.6, (i.valor / max) * 100)}%` }),
          ),
          el("b", { class: i.valor === null ? "sem" : null }, i.dito ?? i.valor.toLocaleString("pt-BR") + un),
        ),
      ),
    );
  };
  function numeros(n) {
    if (!n) return null;
    const c = n.colunas[metrica] || n.colunas[0];
    return el(
      "section",
      {},
      el("h3", {}, "Vídeo contra vídeo"),
      el(
        "p",
        { class: "nota" },
        `YouTube Studio${n.lido ? `, lido em ${n.lido}` : ""}. São poucos vídeos: vale a tendência, não um número sozinho.`,
      ),
      el(
        "div",
        { class: "abas", role: "group", "aria-label": "Qual número ver" },
        n.colunas.map((x, i) =>
          el(
            "button",
            {
              "aria-pressed": i === metrica,
              onclick: () => {
                metrica = i;
                pintar();
              },
            },
            x.nome,
          ),
        ),
      ),
      barras(
        n.linhas.map((l) => ({ nome: l.nome, valor: l.valores[metrica].n, dito: l.valores[metrica].dito })),
        "",
        c.nome,
      ),
      el(
        "details",
        { "data-nome": "tabela" },
        el("summary", {}, "Ver tudo em tabela"),
        el(
          "div",
          { class: "rola" },
          el(
            "table",
            {},
            el(
              "thead",
              {},
              el(
                "tr",
                {},
                el("th", {}, "Vídeo"),
                n.colunas.map((x) => el("th", {}, x.nome)),
              ),
            ),
            el(
              "tbody",
              {},
              n.linhas.map((l) =>
                el(
                  "tr",
                  {},
                  el("th", {}, l.nome),
                  l.valores.map((x) => el("td", {}, x.dito)),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
  const FORCA = { forte: "bem provado", media: "provável", fraca: "ainda é palpite" };
  function analise(a) {
    const virar = (x) =>
        faz(async () => {
          const r = await api("/api/dica", { quem: x.etapa, texto: x.texto });
          G.dicas = r.dicas;
          toca("papel");
          recado(`Combinado com ${quemE(x.etapa)}.`);
          pintar();
        }),
      ja = (x) => (G.dicas || []).some((d) => d.quem === x.etapa && d.texto === x.texto.slice(0, 600));
    return el(
      "article",
      {},
      el("h3", { class: "grande" }, a.titulo),
      el(
        "p",
        { class: "nota" },
        `${quando(a.em)}. ${a.tipo === "canal" ? "Canal inteiro" : [...(a.videos || []).map(nomeVideo), ...(a.links || [])].join(", ")}.${a.mentira ? " Exemplo do ensaio, com números inventados." : ""}`,
      ),
      a.pedido && el("p", { class: "nota" }, `Você pediu: “${a.pedido}”`),
      a.resumo && el("p", { class: "conclusao" }, a.resumo),
      a.numeros.length > 0 &&
        el(
          "dl",
          { class: "placar" },
          a.numeros.map((x) =>
            el("div", {}, el("dt", {}, x.rotulo), el("dd", {}, x.valor), x.nota && el("small", {}, x.nota)),
          ),
        ),
      a.graficos.map((g) =>
        el(
          "section",
          {},
          el("h4", {}, g.titulo),
          barras(g.itens, g.unidade === "%" ? "%" : g.unidade ? " " + g.unidade : "", g.titulo),
        ),
      ),
      a.fazer.length > 0 &&
        el(
          "section",
          {},
          el("h4", {}, "O que fazer agora"),
          el(
            "ol",
            { class: "fazer" },
            a.fazer.map((x) =>
              el(
                "li",
                {},
                el("div", {}, el("b", {}, x.texto), x.porque && el("small", {}, x.porque)),
                x.etapa && !DONO.includes(x.etapa)
                  ? ja(x)
                    ? el("small", {}, `já combinado com ${quemE(x.etapa)}`)
                    : el("button", { class: "leve", onclick: virar(x) }, `Combinar com ${quemE(x.etapa)}`)
                  : x.etapa && el("small", {}, "essa é sua"),
              ),
            ),
          ),
        ),
      a.conclusoes.length > 0 &&
        el(
          "section",
          {},
          el("h4", {}, "O que deu para concluir"),
          el(
            "ul",
            { class: "concluiu" },
            a.conclusoes.map((x) =>
              el(
                "li",
                {},
                el("p", {}, x.texto),
                el("small", {}, el("b", {}, FORCA[x.forca]), x.prova && `. ${x.prova}`),
              ),
            ),
          ),
        ),
      a.faltou.length > 0 &&
        el(
          "section",
          {},
          el("h4", {}, "O que faltou ver"),
          el(
            "ul",
            {},
            a.faltou.map((x) => el("li", {}, x)),
          ),
        ),
      a.fontes.length > 0 &&
        el(
          "details",
          { "data-nome": "fontes" },
          el("summary", {}, "De onde vieram os números"),
          el(
            "ul",
            {},
            a.fontes.map((x) => el("li", {}, x)),
          ),
        ),
    );
  }
  function canal() {
    const c = G.canal,
      topo = el(
        "header",
        {},
        retrato("depois", 62),
        el(
          "div",
          {},
          el("h2", { tabIndex: -1 }, "Números do canal"),
          el("p", {}, "O que funcionou, o que não funcionou e o que mudar."),
        ),
        el(
          "button",
          {
            class: "forte",
            onclick: () => {
              mostrar(null);
              abrir("depois");
            },
          },
          "Pedir análise",
        ),
        fecha(),
      );
    if (!c) return [topo, el("p", { class: "nota" }, "Abrindo…")];
    const tipos = [
        ["tudo", "Todas"],
        ["canal", "Do canal"],
        ["video", "De vídeos"],
      ],
      lista = c.analises.filter((a) => filtro === "tudo" || a.tipo === filtro),
      a = lista.find((x) => x.id === escolhida) || lista[0];
    return [
      topo,
      numeros(c.numeros),
      el(
        "section",
        {},
        el("h3", {}, "Análises guardadas"),
        c.analises.length
          ? [
              el(
                "div",
                { class: "abas" },
                tipos.map(([k, n]) =>
                  el(
                    "button",
                    {
                      "aria-pressed": filtro === k,
                      onclick: () => {
                        filtro = k;
                        pintar();
                      },
                    },
                    n,
                  ),
                ),
              ),
              el(
                "div",
                { class: "estante" },
                el(
                  "ul",
                  { class: "lista" },
                  lista.map((x) =>
                    el(
                      "li",
                      {},
                      el(
                        "button",
                        {
                          "aria-current": x === a,
                          onclick: () => {
                            escolhida = x.id;
                            pintar();
                          },
                        },
                        el("b", {}, x.titulo),
                        el(
                          "small",
                          {},
                          `${x.tipo === "canal" ? "canal" : (x.videos || []).map(nomeVideo).join(", ") || "link"}, ${quando(x.em)}`,
                        ),
                      ),
                    ),
                  ),
                ),
                a ? analise(a) : el("p", { class: "nota" }, "Nenhuma desse tipo ainda."),
              ),
            ]
          : el(
              "p",
              {},
              "Ainda está vazio, e tudo bem. Depois do seu primeiro vídeo no ar, o analista conta aqui o que deu certo.",
            ),
      ),
    ];
  }

  const fecha = () =>
    el(
      "button",
      {
        class: "x",
        "aria-label": "Voltar ao escritório",
        title: "Voltar ao escritório",
        onclick: () => mostrar(null),
      },
      "×",
    );
  function pintar() {
    const q = G.mural;
    caixa.hidden = !q;
    if (!q) return;
    const guard = Object.fromEntries(
        [...caixa.querySelectorAll("[data-guarda]")].map((e) => [e.dataset.guarda, e.value]),
      ),
      abertos = new Set([...caixa.querySelectorAll("details[open]")].map((d) => d.dataset.nome)),
      foco = document.activeElement?.dataset?.guarda,
      rol = caixa.scrollTop,
      marc = [...caixa.querySelectorAll("input:checked")].map((x) => x.id);
    caixa.replaceChildren(
      el(
        "div",
        { class: "folha" },
        (q === "canal" ? canal() : q === "arquivo" ? arquivo.tela(fecha()) : relatorio())
          .flat(9)
          .filter(Boolean),
      ),
    );
    for (const d of caixa.querySelectorAll("details")) if (abertos.has(d.dataset.nome)) d.open = true;
    for (const e of caixa.querySelectorAll("[data-guarda]"))
      if (guard[e.dataset.guarda]) e.value = guard[e.dataset.guarda];
    for (const i of marc) if (i && $("#" + i)) $("#" + i).checked = true;
    abre = null;
    caixa.scrollTop = rol;
    if (foco) caixa.querySelector(`[data-guarda="${foco}"]`)?.focus({ preventScroll: true });
  }
  const lerCanal = () =>
    api("/api/canal").then((r) => {
      G.canal = r;
      if (G.mural === "canal") pintar();
    });
  function mostrar(q, id) {
    G.mural = q;
    caixa.chave = null;
    toca(q ? "abrir" : "fechar");
    if (id && q === "canal") escolhida = id;
    abre = q === "video" ? id || null : null;
    if (q === "arquivo") {
      arquivo.abrirEm(...(id || []));
      arquivo
        .ler()
        .then(() => G.mural === "arquivo" && pintar())
        .catch(() => {});
    } else arquivo.sair();
    if (q === "canal") lerCanal().catch(() => {});
    if (q === "video" && G.video)
      for (const i of IDS)
        if (!G.entregas[G.video + i]) {
          const v = G.video;
          api(`/api/entrega?video=${v}&etapa=${i}`)
            .then((r) => {
              G.entregas[v + i] = r.itens;
              if (G.mural === "video") agenda();
            })
            .catch(() => {});
        }
    for (const [b, k] of [
      ["#b-relatorio", "video"],
      ["#b-canal", "canal"],
      ["#b-arquivo", "arquivo"],
    ])
      $(b).setAttribute("aria-pressed", G.mural === k);
    caixa.scrollTop = 0;
    pintar();
    if (q) caixa.querySelector("h2")?.focus({ preventScroll: true });
  }
  let marcada = null;
  const agenda = () => {
    marcada ??= setTimeout(() => {
      marcada = null;
      pintar();
    }, 60);
  };
  const seMudou = () => {
    if (!G.mural || G.mural === "arquivo") return;
    const c = JSON.stringify([
      G.mural,
      G.video,
      video()?.etapas,
      G.dicas?.length,
      G.trabalhos.map((t) => [
        t.id,
        t.estado,
        t.fala,
        t.relatos?.length,
        t.feitos?.length,
        t.plano?.map((p) => p.estado),
      ]),
    ]);
    if (caixa.chave !== c && !caixa.contains(document.activeElement?.closest?.("textarea,select,input"))) {
      caixa.chave = c;
      pintar();
    }
  };
  return { feitoPor, mostrar, dicas, seMudou, lerCanal, pintar };
}
