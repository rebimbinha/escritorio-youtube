// As duas telas do estudo de referências: dizer os canais e ver o que o Mestre descobriu neles.
import { SENHA, api, el, falar, faz, recado, toca } from "../comum.js";
import { agora, guarda, link, r, txt } from "./memoria.js";
import { dizer, espaco } from "./pecas.js";
const milhar = (n) =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(1).replace(".0", "").replace(".", ",")} milhões`
    : n >= 1e3
      ? `${Math.round(n / 1e3)} mil`
      : String(n);
const varios = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;

export function criarTelasDeEstudo({ aoMudar }) {
  let e = null, // o estado do estudo, como o servidor conta
    timer = null;
  const mexe = async (faz_, mais = {}) => novo((await api("/api/estudo", { faz: faz_, ...mais })).estudo);
  const andando = () => ["procurando", "estudando"].includes(e?.fase);
  function novo(x) {
    const antes = e?.fase;
    e = x;
    if (antes === "estudando" && e.fase === "pronto") {
      guarda({ estudo: e.resultado }, true);
      toca("pronto");
      dizer("Terminei o estudo! Olha o que eu descobri.");
    }
    clearTimeout(timer);
    if (andando()) timer = setTimeout(olha, 900);
    aoMudar(e);
  }
  const olha = () =>
    api("/api/estado")
      .then((d) => {
        if (d.perfil?.respostas?.estudo && d.estudo.fase === "pronto") {
          const { ritmo, cartela, capa, canais } = d.perfil.respostas;
          guarda({ ritmo, cartela, capa, canais }, true);
        }
        novo(d.estudo);
      })
      .catch(() => (timer = setTimeout(olha, 3000)));

  const foto = (c) =>
    c.temFoto
      ? el("img", {
          class: "foto",
          src: `/api/estudo-imagem?c=${c.id}&s=${SENHA}`,
          alt: "",
          width: 44,
          height: 44,
        })
      : el("span", { class: "foto", "aria-hidden": "true" }, (c.nome || c.pedido)[0].toUpperCase());
  const quanto = () => {
    const n = e.canais.filter((c) => c.id).length;
    return agora.ensaio
      ? "No ensaio eu só mostro como é: não entro no YouTube e nada é gasto."
      : `Vejo 2 vídeos inteiros de cada canal: todos os quadros e cada palavra. Leva de 5 a 15 minutos por canal e gasta do seu plano da IA (${varios(n, "leitura longa", "leituras longas")}). Você pode continuar a conversa enquanto isso.`;
  };

  function umCanal(c) {
    const estado = c.erro
      ? el("p", { class: "nota ruim" }, c.erro)
      : c.fazendo
        ? el("p", { class: "nota vivo" }, c.fazendo + "…")
        : c.pronto
          ? el(
              "p",
              { class: "nota certo" },
              c.estudados?.length
                ? `Estudado: ${c.estudados.reduce((a, v) => a + v.quadros, 0).toLocaleString("pt-BR")} quadros e ${c.estudados.reduce((a, v) => a + v.palavras, 0).toLocaleString("pt-BR")} palavras.`
                : agora.ensaio
                  ? "Estudado, de mentirinha."
                  : "Vi só as capas deste.",
            )
          : null;
    const escolhendo = !andando();
    return el(
      "li",
      {},
      foto(c),
      el(
        "div",
        {},
        el("b", {}, c.nome || c.pedido),
        c.inscritos && el("small", {}, `${milhar(c.inscritos)} de inscritos`),
        c.videos?.length > 0 &&
          !c.pronto &&
          !c.fazendo &&
          el(
            "small",
            {},
            `Vou estudar: “${c.videos[0].titulo}”, ${String(c.videos[0].vezes).replace(".", ",")} vezes o normal do canal`,
          ),
        estado,
        escolhendo &&
          c.outros?.length > 0 &&
          !c.pronto &&
          el(
            "details",
            {},
            el("summary", {}, "Não é este"),
            c.outros.map((o) =>
              link(
                `${o.nome}${o.inscritos ? `, ${milhar(o.inscritos)}` : ""}`,
                faz(() => mexe("trocar", { de: c.id, para: o.id })),
              ),
            ),
          ),
        c.barrado && !c.estudados?.length && escolhendo && planoB(c),
      ),
      escolhendo &&
        el(
          "button",
          {
            type: "button",
            class: "x",
            "aria-label": `Tirar ${c.nome || c.pedido}`,
            onclick: faz(() => mexe("tirar", { pedido: c.pedido })),
          },
          "×",
        ),
    );
  }
  function planoB(c) {
    const arq = el("input", { type: "file", accept: "video/mp4,video/webm", hidden: true });
    const manda = faz(async (f) => {
      if (!f) return;
      recado("Guardando o vídeo…");
      const q = await fetch(`/api/estudo-video?canal=${encodeURIComponent(c.id)}`, {
        method: "POST",
        headers: { "X-Estudio": SENHA, "Content-Type": f.type },
        body: f,
      });
      if (!q.ok) throw new Error((await q.json()).erro);
      toca("papel");
      recado("Chegou! Agora clique em estudar de novo.");
      olha();
    });
    arq.onchange = () => manda(arq.files[0]);
    return el(
      "p",
      { class: "nota" },
      "O YouTube não me deixou baixar o vídeo agora. Se você tiver um vídeo deste canal no computador, ",
      link("mande para mim", () => arq.click()),
      ". Ou tente de novo amanhã.",
      arq,
    );
  }

  // ---------- "quais canais você adora?"
  function canais() {
    const ta = el("textarea", {
        rows: 3,
        maxLength: 1500,
        "aria-label": "Canais de que você gosta",
        placeholder:
          "Diga os nomes, do jeito que você lembrar. Ex.: gosto do Manual do Mundo e do Nerdologia",
      }),
      cx = el("div", { class: "estudo" }),
      procurar = faz(async () => {
        if (!ta.value.trim()) return ta.focus();
        await mexe("procurar", { texto: ta.value });
        cx.scrollIntoView({ block: "center", behavior: "smooth" });
        toca("folha");
      });
    if (!e?.canais?.length)
      ta.value = (r.canais || [])
        .map((c) => c.nome || c.link)
        .filter(Boolean)
        .join(", ");
    ta.onkeydown = (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey) {
        ev.preventDefault();
        procurar();
      }
    };
    const pinta = () => {
      const tem = e?.canais?.length > 0;
      cx.replaceChildren(
        ...[
          tem && el("ul", { class: "achei" }, e.canais.map(umCanal)),
          e?.fase === "procurando" && txt("Procurando no YouTube…", "nota vivo"),
          e?.fase === "erro" && el("p", { class: "nota ruim" }, e.erro),
          tem &&
            ["escolher", "parado", "erro"].includes(e.fase) && [
              el(
                "button",
                {
                  type: "button",
                  class: "forte",
                  onclick: faz(async () => {
                    await mexe("comecar");
                    toca("passar");
                    dizer("Deixa comigo. Enquanto eu estudo, vamos continuar.");
                  }),
                },
                e.canais.filter((c) => c.id).length === 1
                  ? "É este. Pode estudar"
                  : "São estes. Pode estudar",
              ),
              txt(quanto(), "nota"),
            ],
          e?.fase === "estudando" &&
            link(
              "Parar o estudo",
              faz(() => mexe("parar")),
            ),
        ]
          .flat()
          .filter(Boolean),
      );
    };
    cx.repinta = pinta;
    queueMicrotask(pinta);
    return [
      txt(
        "Não precisa saber explicar edição. Me diga os canais e eu descubro como eles fazem: cortes, letras, câmera, som e capas.",
      ),
      el("div", { class: "contar" }, ta, falar(ta, { rotulo: "Falar os nomes" })),
      el("button", { type: "button", class: "leve", onclick: procurar }, "Achar estes canais"),
      cx,
    ];
  }

  // ---------- "foi isto que eu descobri"
  function resultado() {
    const achado = r.estudo,
      cx = el("div", { class: "estudo" });
    if (!achado?.itens?.length) {
      const pinta = () =>
        cx.replaceChildren(
          ...[
            e?.canais?.length > 0 && el("ul", { class: "achei" }, e.canais.map(umCanal)),
            e?.juntando && txt("Juntando o melhor de cada um em um estilo só…", "nota vivo"),
            e?.fase === "erro" && el("p", { class: "nota ruim" }, e.erro),
            !andando() &&
              txt(
                "Ainda não estudei nenhum canal. Você pode voltar e me dizer quais são, ou seguir e escolher o estilo na mão.",
              ),
          ].filter(Boolean),
        );
      cx.repinta = pinta;
      queueMicrotask(pinta);
      return [cx];
    }
    return [
      txt(achado.resumo),
      el(
        "dl",
        { class: "descobertas" },
        achado.itens.map((i) =>
          el(
            "div",
            {},
            el("dt", {}, i.nome, i.de && i.de !== "exemplo" && el("small", {}, ` ${i.de}`)),
            el(
              "dd",
              {},
              el("p", {}, i.regra),
              i.porque && el("p", { class: "nota" }, i.porque),
              el(
                "details",
                { open: !!r.jeito?.["estudo-" + i.id] },
                el("summary", {}, "Quero diferente"),
                espaco(
                  "estudo-" + i.id,
                  `Como você quer: ${i.nome.toLowerCase()}`,
                  "Conte do seu jeito. O que você disser vale mais",
                ),
              ),
            ),
          ),
        ),
      ),
      e?.refeitos > 0 &&
        txt(
          `O programa conferiu o estudo e mandou refazer ${varios(e.refeitos, "parte", "partes")} antes de te mostrar.`,
          "nota",
        ),
    ];
  }

  return {
    canais,
    resultado,
    andando,
    tem: () => !!e?.canais?.length,
    comeca: novo,
    barra: () => {
      if (e?.fase !== "estudando") return "";
      const n = e.canais.filter((c) => c.pronto || c.erro).length;
      return e.juntando
        ? "Montando o seu estilo com o que eu vi…"
        : `Estudando os canais: ${n} de ${e.canais.length} prontos`;
    },
    fase: () => e?.fase,
  };
}
