// O Arquivo: a estante com tudo que o canal já tem. Vídeos, regras, lições, pautas, memes, sons e poses, num lugar só.
import { DONO, G, GENTE, api, el, faz, quando } from "../comum.js";
import { abrirNoPc, urlDe, ver } from "./entregas.js";
import { retrato } from "./topo.js";
export function criarArquivo({ irCanal, repintar }) {
  let aba = "videos",
    aberto = null,
    lendo = null,
    busca = "",
    achados = null,
    relogio = null,
    filtro = "";
  const capa = (a, alt) => el("img", { src: urlDe(a, null), alt: alt || a.nome, loading: "lazy" });
  const olheiro = new IntersectionObserver(
    (es) => {
      for (const e of es)
        if (e.isIntersecting) {
          e.target.src = e.target.dataset.src;
          olheiro.unobserve(e.target);
        }
    },
    { rootMargin: "120px" },
  );

  // ---------- leitor: o texto com título, lista, tabela e negrito, sem virar HTML
  const linha = (t) =>
    t
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .split(/(\*\*.+?\*\*|`[^`]+`)/g)
      .map((p) =>
        /^\*\*/.test(p) ? el("b", {}, p.slice(2, -2)) : /^`/.test(p) ? el("code", {}, p.slice(1, -1)) : p,
      );
  function texto(t) {
    const s = [];
    let ul = null,
      tb = null,
      pre = null,
      cab = false;
    const ls = t.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, "").split(/\r?\n/);
    for (const l of ls) {
      if (/^\s*```/.test(l)) {
        if (pre) pre = null;
        else s.push((pre = el("pre")));
        continue;
      }
      if (pre) {
        pre.append(l + "\n");
        continue;
      }
      const li = l.match(/^(\s*)(?:[-*•]|\d+[.)])\s+(?:\[([ xX])\]\s*)?(.*)/),
        h = l.match(/^(#{1,4})\s+(.*)/);
      if (/^\s*\|/.test(l)) {
        if (/^[\s|:-]+$/.test(l)) continue;
        if (!tb) {
          ul = null;
          s.push(el("div", { class: "rola" }, (tb = el("table"))));
          cab = true;
        }
        tb.append(
          el(
            "tr",
            {},
            l
              .trim()
              .replace(/^\||\|$/g, "")
              .split("|")
              .map((c) => el(cab ? "th" : "td", {}, linha(c.trim()))),
          ),
        );
        cab = false;
        continue;
      }
      tb = null;
      if (h) {
        ul = null;
        s.push(el(h[1].length < 3 ? "h3" : "h4", {}, linha(h[2])));
      } else if (li) {
        if (!ul) s.push((ul = el("ul")));
        ul.append(
          el(
            "li",
            {
              style: li[1].length > 1 ? "margin-left:18px" : null,
              class: li[2] ? (li[2] === " " ? "falta" : "ja") : null,
            },
            linha(li[3]),
          ),
        );
      } else {
        if (!l.trim()) {
          ul = null;
          continue;
        }
        if (/^-{3,}$/.test(l.trim())) continue;
        ul = null;
        s.push(el("p", {}, linha(l.replace(/^>\s?/, ""))));
      }
    }
    return s;
  }
  const abrirItem = (a, vizinhos) =>
    faz(async () => {
      if (a.tipo !== "texto") return ver(a, null, vizinhos);
      const r = await fetch(urlDe(a, null));
      if (!r.ok) throw new Error("Não consegui abrir esse arquivo.");
      lendo = { a, corpo: texto(await r.text()) };
      repintar(true);
    });
  const papel = (a, extra) =>
    el(
      "li",
      {},
      el(
        "button",
        { onclick: abrirItem(a) },
        a.quem ? retrato(a.quem, 40) : el("i", { class: "folhinha", "aria-hidden": "true" }),
        el(
          "span",
          {},
          el(
            "b",
            {},
            a.quem && GENTE[a.quem]
              ? (DONO.includes(a.quem) ? "Você: " : GENTE[a.quem][0] + ": ") + a.nome.toLowerCase()
              : a.nome,
          ),
          extra ? el("small", {}, extra) : a.diz && el("small", {}, a.diz),
        ),
      ),
    );

  function leitor() {
    const { a, corpo } = lendo;
    return [
      el(
        "div",
        { class: "linha volta" },
        el(
          "button",
          {
            class: "leve",
            onclick: () => {
              lendo = null;
              repintar(true);
            },
          },
          "Voltar",
        ),
        el("span", { class: "nota" }, `Mudou ${quando(a.em)}`),
        el("button", { class: "link", onclick: faz(() => abrirNoPc(a, null)) }, "Abrir no programa"),
        el("button", { class: "link", onclick: faz(() => abrirNoPc(a, null, "pasta")) }, "Mostrar na pasta"),
      ),
      el("article", { class: "leitura-md" }, corpo),
    ];
  }
  function videos(d) {
    const v = aberto && d.videos.find((x) => x.id === aberto);
    if (!v)
      return el(
        "ul",
        { class: "capas" },
        d.videos.map((x) =>
          el(
            "li",
            {},
            el(
              "button",
              {
                onclick: () => {
                  aberto = x.id;
                  repintar(true);
                },
              },
              x.capas[0]
                ? capa(x.capas[0], "")
                : el("span", { class: "sem-capa" }, x.publicado ? "sem capa guardada" : "sem capa ainda"),
              el("b", {}, x.titulo),
              el(
                "small",
                {},
                x.publicado ? `no ar (${x.publicado})` : x.emProducao ? "em produção" : "na fila",
              ),
            ),
          ),
        ),
      );
    return el(
      "div",
      { class: "ficha-video" },
      el(
        "div",
        { class: "linha volta" },
        el(
          "button",
          {
            class: "leve",
            onclick: () => {
              aberto = null;
              repintar(true);
            },
          },
          "Todos os vídeos",
        ),
      ),
      el("h3", { class: "grande" }, v.titulo),
      el(
        "div",
        { class: "duas" },
        el(
          "div",
          {},
          v.capas.length > 0 &&
            el(
              "div",
              { class: "fotos" },
              v.capas
                .slice(0, 7)
                .map((a) => el("button", { onclick: () => ver(a, null, v.capas) }, capa(a), a.nome)),
            ),
          v.filme &&
            el("button", { class: "forte", onclick: () => ver(v.filme, null) }, "Assistir o vídeo pronto"),
          !v.capas.length && !v.filme && el("p", { class: "nota" }, "Ainda não tem capa nem vídeo pronto."),
        ),
        el(
          "div",
          {},
          el(
            "ul",
            { class: "papeis" },
            v.docs.map((a) => papel(a)),
          ),
          v.outros.length > 0 &&
            el(
              "details",
              { "data-nome": "outros" },
              el("summary", {}, `Outras anotações (${v.outros.length})`),
              el(
                "ul",
                { class: "papeis" },
                v.outros.map((a) => papel(a)),
              ),
            ),
        ),
      ),
    );
  }
  function galeria(e) {
    const f = filtro
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, ""),
      l = e.itens.filter((a) =>
        (a.nome + " " + (a.grupo || ""))
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .includes(f),
      );
    const campo =
      e.itens.length > 40 &&
      el("input", {
        type: "search",
        class: "peneira",
        placeholder: `Achar em ${e.itens.length} ${e.nome.toLowerCase()}`,
        "aria-label": `Achar em ${e.nome.toLowerCase()}`,
        value: filtro,
        "data-guarda": "peneira",
        oninput: (ev) => {
          filtro = ev.currentTarget.value;
          repintar();
        },
      });
    if (!e.itens.length) return [el("p", { class: "nota" }, e.diz), el("p", {}, "Ainda não tem nada aqui.")];
    if (e.id === "sons") {
      const g = Map.groupBy(l, (a) => a.grupo || "Guardados");
      return [
        campo,
        [...g].map(([n, as]) =>
          el(
            "section",
            {},
            el("h4", {}, n[0].toUpperCase() + n.slice(1)),
            el(
              "ul",
              { class: "sons" },
              as.map((a) =>
                el("li", {}, el("button", { onclick: (ev) => tocar(a, ev.currentTarget) }, a.nome)),
              ),
            ),
          ),
        ),
      ];
    }
    return [
      campo,
      el(
        "ul",
        { class: "capas miudas" },
        l.map((a) =>
          el(
            "li",
            {},
            el(
              "button",
              { onclick: () => ver(a, null, a.tipo === "imagem" ? l : []) },
              a.tipo === "imagem" ? el("span", { class: "pose" }, capa(a, "")) : filme(a),
              el("b", {}, a.nome),
            ),
          ),
        ),
      ),
    ];
  }
  function filme(a) {
    const v = el("video", {
      muted: true,
      loop: true,
      playsInline: true,
      preload: "metadata",
      "aria-hidden": "true",
    });
    v.dataset.src = urlDe(a, null) + "#t=0.6";
    v.onpointerenter = () => v.play().catch(() => {});
    v.onpointerleave = () => v.pause();
    olheiro.observe(v);
    return v;
  }
  let som = null;
  function tocar(a, b) {
    const mesmo = som?.b === b;
    if (som) {
      som.x.pause();
      som.b.removeAttribute("aria-pressed");
      som = null;
    }
    if (mesmo) return;
    const x = new Audio(urlDe(a, null));
    som = { x, b };
    b.setAttribute("aria-pressed", "true");
    x.onended = () => {
      b.removeAttribute("aria-pressed");
      if (som?.b === b) som = null;
    };
    x.play().catch(() => {});
  }
  function resultado() {
    if (!achados) return el("p", { class: "nota" }, "Procurando…");
    if (!achados.length) return el("p", {}, `Não achei “${busca}” em nada guardado.`);
    const t = achados.filter((a) => a.tipo === "texto"),
      m = achados.filter((a) => a.tipo !== "texto");
    return [
      t.length > 0 &&
        el(
          "ul",
          { class: "papeis largos" },
          t.map((a) => papel({ ...a, quem: null }, [a.de, a.trecho].filter(Boolean).join(": "))),
        ),
      m.length > 0 && [
        el("h4", {}, "Imagens e sons"),
        el(
          "ul",
          { class: "sons" },
          m.map((a) => el("li", {}, el("button", { onclick: () => ver(a, null) }, a.nome))),
        ),
      ],
    ];
  }
  function tela(fecha) {
    const d = G.acervo,
      topo = el(
        "header",
        {},
        el("div", {}, el("h2", { tabIndex: -1 }, "Meu canal")),
        el("input", {
          type: "search",
          class: "procura",
          placeholder: "Procurar em tudo que está guardado",
          "aria-label": "Procurar no arquivo",
          value: busca,
          "data-guarda": "procura",
          oninput: (ev) => {
            busca = ev.currentTarget.value.trim();
            lendo = null;
            achados = null;
            clearTimeout(relogio);
            if (busca.length > 1)
              relogio = setTimeout(async () => {
                const q = busca;
                const r = await api("/api/acervo?q=" + encodeURIComponent(q)).catch(() => ({ achados: [] }));
                if (q === busca) {
                  achados = r.achados;
                  repintar();
                }
              }, 260);
            repintar();
          },
        }),
        fecha,
      );
    if (!d) return [topo, el("p", { class: "nota" }, "Abrindo o arquivo…")];
    if (lendo) return [topo, leitor()];
    if (busca.length > 1) return [topo, el("section", {}, resultado())];
    const e = d.estantes.find((x) => x.id === aba);
    return [
      topo,
      el(
        "div",
        { class: "prateleiras" },
        el(
          "nav",
          { "aria-label": "Prateleiras" },
          [["videos", "Vídeos"], ...d.estantes.map((x) => [x.id, x.nome])].map(([k, n]) =>
            el(
              "button",
              {
                "aria-current": aba === k,
                onclick: () => {
                  aba = k;
                  aberto = null;
                  filtro = "";
                  repintar(true);
                },
              },
              n,
            ),
          ),
        ),
        el(
          "section",
          {},
          !e
            ? videos(d)
            : ["capas", "movimento", "sons"].includes(e.id)
              ? galeria(e)
              : [
                  !e.itens.length && el("p", {}, "Ainda não tem nada aqui."),
                  el(
                    "ul",
                    { class: "papeis largos" },
                    e.itens.map((a) => papel(a)),
                  ),
                  e.id === "licoes" &&
                    el("button", { class: "link", onclick: irCanal }, "Ver também as análises do canal"),
                ],
        ),
      ),
    ];
  }
  return {
    tela,
    abrirEm(k, v) {
      aba = k || "videos";
      aberto = v || null;
      lendo = null;
      busca = "";
      filtro = "";
    },
    async ler() {
      G.acervo = await api("/api/acervo");
    },
    sair() {
      if (som) {
        som.x.pause();
        som = null;
      }
    },
  };
}
