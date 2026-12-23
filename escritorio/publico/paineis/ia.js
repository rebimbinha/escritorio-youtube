// Qual IA trabalha no escritório. A mesma lista serve à conversa com o Mestre e ao menu Mais.
import { $, api, el, faz, recado, toca } from "../comum.js";
import { atualizar } from "../ciclo.js";

const DIZ = {
  claude: "Antes de mexer em alguma coisa, ela pergunta aqui na tela e você decide.",
  codex: "Trabalha sem perguntar, mas só escreve na pasta do vídeo.",
  antigravity: "Trabalha sem perguntar, mas só escreve na pasta do vídeo.",
};
const SITE = {
  claude: "https://claude.com/claude-code",
  codex: "https://developers.openai.com/codex/cli",
  antigravity: "https://antigravity.google",
};

/** ao: chamado depois da troca, com o nome da IA escolhida. */
export function escolhaDaIA(ao = () => {}) {
  const lista = el("fieldset", { class: "ias" }, el("legend", { class: "oculto" }, "Qual IA trabalha aqui"));
  const pinta = ({ atual, itens }) => {
    lista.replaceChildren(
      lista.firstChild,
      ...itens.map((ia) =>
        el(
          "label",
          { class: "opcao" },
          el("input", {
            type: "radio",
            name: "ia",
            checked: ia.id === atual,
            onchange: faz(async () => {
              await api("/api/perfil", { respostas: { ia: ia.id } });
              toca("clique");
              ao(ia);
            }),
          }),
          el(
            "span",
            {},
            el("b", {}, ia.nome),
            el("small", {}, DIZ[ia.id]),
            ia.tem === false &&
              el(
                "small",
                {},
                "Ainda não está neste computador. Eu instalo na lista de programas. ",
                el("a", { href: SITE[ia.id], target: "_blank", rel: "noreferrer" }, "Site oficial"),
              ),
          ),
        ),
      ),
    );
  };
  api("/api/ias")
    .then(pinta)
    .catch((e) => recado(e.message));
  return lista;
}

export function trocarIA() {
  const d = $("#aviso");
  toca("clique");
  d.replaceChildren(
    el("h2", {}, "Quem trabalha no escritório?"),
    el("p", {}, "A troca vale para os próximos trabalhos. O que já começou termina com a mesma IA."),
    escolhaDaIA(async (ia) => {
      await atualizar();
      recado(`Combinado. Os próximos trabalhos são com ${ia.nome}.`);
    }),
    el(
      "p",
      { class: "nota" },
      "Escolha uma em que você já tenha conta. O uso conta no seu plano, direto com a empresa dela.",
    ),
    el("div", { class: "linha" }, el("button", { class: "forte", onclick: () => d.close() }, "Pronto")),
  );
  d.showModal();
}
