// As dúvidas de cada tela, com resposta pronta e um lugar para perguntar.

import { el, toca } from "../comum.js";
import { responde } from "../paineis/ajuda.js";
import { agora, txt } from "./memoria.js";
import { comVoz } from "./pecas.js";
export const DUVIDAS = {
  oi: [
    [
      "Isso custa alguma coisa?",
      "O escritório é grátis. A IA que trabalha nele tem um plano pago, direto com a empresa dela. Eu explico na última parte, antes de qualquer coisa.",
    ],
    [
      "Meus vídeos vão para a internet?",
      "Ninguém publica nada sem você. Suas respostas, prints e gravações ficam numa pasta no seu computador. Quando a IA trabalha, ela lê o que precisa, e isso passa pelo serviço da empresa dela.",
    ],
  ],
  tema: [
    [
      "Posso falar de várias coisas?",
      "Pode, mas no começo ajuda ter um assunto principal. O público entende mais rápido por que deve voltar.",
    ],
  ],
  aparecer: [
    [
      "Minha voz é estranha!",
      "Todo mundo acha a própria voz estranha gravada. Quem ouve, não. Depois de três vídeos você nem repara mais.",
    ],
    [
      "Preciso de câmera e microfone caros?",
      "Não. O celular grava bem num quarto silencioso. Roupas e cortinas ajudam a tirar o eco.",
    ],
  ],
  aula: [
    [
      "Preciso usar todos os temperos?",
      "Não. Os cortes e as imagens de apoio já fazem quase tudo. O resto entra só onde ajuda a história.",
    ],
  ],
  porque: [
    [
      "Isso não é copiar?",
      "Copiar é usar a imagem ou o texto da outra pessoa. Referência é aprender um jeito: o tamanho da letra, a hora do som. O conteúdo é seu.",
    ],
  ],
  capas: [
    [
      "O print não cola",
      "Clique numa parte vazia desta página e aperte Ctrl + V de novo. Se não der, salve o print e use “Escolher do computador”.",
    ],
    [
      "De quem eu pego capas?",
      "De qualquer canal, até de assuntos diferentes. O que vale é a sensação de querer clicar.",
    ],
  ],
  movimento: [
    ["Não sei explicar o que gostei", "Tudo bem. Mande só o link e o minuto. A equipe olha e entende."],
  ],
  ia: [
    [
      "Quanto custa por mês?",
      "Depende do plano e muda com o tempo, então confira no site da empresa. Vídeos maiores gastam mais.",
    ],
    ["A IA publica sozinha?", "Não. Ela monta e mostra. Aprovar e publicar é sempre com você."],
  ],
  primeiro: [
    [
      "E se ficar ruim?",
      "O primeiro vídeo é para aprender o caminho. Ninguém precisa ver se você não quiser.",
    ],
  ],
};

export function perguntaLivre() {
  const e = el("textarea", {
      rows: 1,
      maxLength: 400,
      placeholder: "Escreva ou fale a sua dúvida",
      "aria-label": "A sua dúvida",
    }),
    saida = el("div", { class: "respostas", role: "status" }),
    ve = () => {
      if (!e.value.trim()) return e.focus();
      const l = responde(e.value, Object.values(DUVIDAS).flat());
      toca(l.length ? "folha" : "clique");
      saida.replaceChildren(
        ...(l.length
          ? l.map(([p, q]) => el("div", {}, el("b", {}, p), el("p", {}, q)))
          : [
              txt(
                agora.ensaio
                  ? "Essa eu ainda não sei responder no ensaio. Com a IA ligada, você pergunta para mim na barra de baixo do escritório."
                  : "Essa eu não tenho pronta. Dentro do escritório, pergunte na barra de baixo que eu pesquiso para você.",
              ),
            ]),
      );
    };
  e.onkeydown = (ev) => {
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      ve();
    }
  };
  return el(
    "div",
    { class: "pergunta-livre" },
    comVoz(e, { comNome: false, aoEscrever: ve }),
    el("button", { type: "button", class: "leve", onclick: ve }, "Perguntar"),
    saida,
  );
}
