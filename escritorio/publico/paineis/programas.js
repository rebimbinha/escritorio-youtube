// Os programas da equipe: o que já tem, o que falta e o botão que instala. Serve à conversa com o Mestre e ao menu Mais.
import { $, G, api, el, faz, recado, toca } from "../comum.js";

/** ao: chamado sempre que a lista muda. */
export function listaDeProgramas(ao = () => {}) {
  const ul = el("ul", { class: "caixas-de-ferramenta" }),
    tudo = el("button", { type: "button", class: "forte" }, "Instalar tudo que falta"),
    aviso = el(
      "p",
      { class: "nota" },
      "Ao clicar, você aceita os termos de cada programa. São todos gratuitos, e o Windows pode pedir a sua permissão.",
    ),
    caixa = el("div", { class: "programas", "aria-live": "polite" }, ul, tudo, aviso);
  let itens = [],
    login = null,
    esperandoConta = 0;
  const instala = (ids) =>
    faz(async () => {
      toca("clique");
      await api("/api/instalar", { ids });
      await olhar();
    });
  const entrar = faz(async () => {
    await api("/api/entrar", {});
    esperandoConta = Date.now() + 5 * 60e3;
    recado("Abri a janela da IA. Entre na sua conta por lá e volte aqui.");
    seguir();
  });
  const linha = (f) =>
    el(
      "li",
      { class: f.tem ? "tem" : f.indo ? "indo" : "" },
      el("i", { "aria-hidden": "true" }),
      el(
        "span",
        {},
        el("b", {}, f.papel),
        el("small", {}, el("strong", {}, f.nome + ". "), f.faz),
        f.erro &&
          !f.tem &&
          el(
            "small",
            { class: "nao-deu" },
            f.erro + " ",
            el("a", { href: f.site, target: "_blank", rel: "noreferrer" }, "Site oficial"),
          ),
      ),
      f.tem && f.id === "ia" && login !== true
        ? el("button", { type: "button", class: "link", onclick: entrar }, "Entrar na conta")
        : f.tem
          ? el("em", {}, "pronto")
          : f.indo
            ? el("em", {}, f.fase)
            : el(
                "button",
                {
                  type: "button",
                  class: "link",
                  "aria-label": `Instalar ${f.nome}`,
                  onclick: instala([f.id]),
                },
                "Instalar",
              ),
    );
  function pintar() {
    const falta = itens.filter((f) => !f.tem && !f.indo);
    ul.replaceChildren(...itens.map(linha));
    tudo.hidden = falta.length < 2;
    tudo.onclick = instala(falta.map((f) => f.id));
    aviso.hidden = itens.every((f) => f.tem);
    ao(itens);
  }
  async function olhar() {
    const antes = new Set(itens.filter((f) => f.indo).map((f) => f.id)),
      d = await api(`/api/ferramentas${esperandoConta ? "?conta=de-novo" : ""}`);
    ({ itens, login } = d);
    G.login = login;
    if (itens.some((f) => antes.has(f.id) && f.tem)) toca("moeda", 0.3);
    if (login === true) esperandoConta = 0;
    pintar();
    seguir();
  }
  let marcado = null;
  function seguir() {
    clearTimeout(marcado);
    if (esperandoConta && Date.now() > esperandoConta) esperandoConta = 0;
    const indo = itens.some((f) => f.indo);
    if (!indo && !esperandoConta) return;
    marcado = setTimeout(
      () => caixa.isConnected && olhar().catch((e) => recado(e.message)),
      indo ? 1500 : 4000,
    );
  }
  olhar().catch((e) => recado(e.message));
  return caixa;
}

export function verProgramas() {
  const d = $("#aviso");
  toca("clique");
  d.replaceChildren(
    el("h2", {}, "Programas da equipe"),
    listaDeProgramas(),
    el("div", { class: "linha" }, el("button", { class: "forte", onclick: () => d.close() }, "Pronto")),
  );
  d.showModal();
}
