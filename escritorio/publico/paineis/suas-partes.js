// O painel do Mestre e o que é com a pessoa: gravar a voz e publicar.

import { abrir, buscarGravacoes, entregue, gasto, parte } from "./painel.js";
import {
  G,
  QuemE,
  SENHA,
  VIVOS,
  api,
  caminhoDe,
  el,
  faz,
  quando,
  queixa,
  recado,
  toca,
  video,
  vivoAqui,
} from "../comum.js";
import { galeria, verEstilo } from "./entregas.js";
import { andamento, relato } from "./trabalho.js";
import { guiado } from "../telas.js";
import { campo, respondendo } from "./conversa.js";
import { vida } from "../mapa/palco.js";
import { projeto } from "./videos.js";
export function doChefe(tr) {
  const extra = parte(
    "",
    el(
      "div",
      { class: "linha" },
      el("button", { class: "link", onclick: () => abrir("ajuda") }, "Ver a ajuda"),
      el("button", { class: "link", onclick: faz(() => verEstilo()) }, "Rever o meu estilo"),
    ),
  );
  return [
    ...(tr ? (VIVOS.includes(tr.estado) ? andamento(tr) : relato(tr)) : []),
    guiado.falarCom("chefe", { responde: respondendo()?.livre, titulo: "O que você precisa?" }),
    extra,
  ];
}
export function doDono(id) {
  const v = video(),
    e = v?.etapas[id],
    ocupado = vivoAqui();
  if (!v) return [parte("", el("p", {}, "Escolha um vídeo primeiro."))];
  const itens = entregue(id);
  if (ocupado)
    return [
      parte(
        "",
        el("p", {}, `${QuemE(ocupado.etapa)} está trabalhando neste vídeo. A sua vez vem depois.`),
        el("button", { class: "link", onclick: () => abrir(ocupado.etapa) }, "Acompanhar"),
      ),
    ];
  if (id === "narracao") {
    const g = G.gravacoes,
      entregou = e === "feito",
      c = G.blocos.encaixe || [],
      ler = entregue("roteiro");
    if (v.etapas.roteiro !== "feito" && !entregou)
      return [
        parte(
          "",
          el("p", {}, "O roteiro ainda não está pronto. Assim que você aprovar o texto, é só vir gravar."),
          el("button", { class: "link", onclick: () => abrir("roteiro") }, "Ver o roteiro"),
        ),
      ];
    const arq = el("input", { type: "file", accept: "audio/*,video/*", hidden: true }),
      envia = async (f) => {
        recado("Guardando a gravação…");
        const q = await fetch(
            `/api/gravacao?video=${encodeURIComponent(v.id)}&nome=${encodeURIComponent(f.name)}`,
            { method: "POST", headers: { "X-Estudio": SENHA }, body: f },
          ),
          j = await q.json().catch(() => ({}));
        if (!q.ok) throw new Error(j.erro || "Não consegui guardar a gravação.");
        toca("papel");
        await buscarGravacoes();
      };
    arq.onchange = () => arq.files[0] && envia(arq.files[0]).catch(queixa);
    const alvo = el(
      "div",
      {
        class: "alvo",
        ondragover: (ev) => {
          ev.preventDefault();
          alvo.classList.add("sobre-ele");
        },
        ondragleave: () => alvo.classList.remove("sobre-ele"),
        ondrop: (ev) => {
          ev.preventDefault();
          alvo.classList.remove("sobre-ele");
          if (ev.dataTransfer.files[0]) envia(ev.dataTransfer.files[0]).catch(queixa);
        },
      },
      el("p", {}, "Arraste a gravação para cá"),
      el("button", { type: "button", class: "leve", onclick: () => arq.click() }, "Escolher do computador"),
      arq,
    );
    const nova = g?.arquivos[0],
      pede = [
        alvo,
        G.modo !== "claude" &&
          el(
            "button",
            {
              class: "link",
              onclick: faz(async () => {
                await api("/api/gravacao-exemplo", { video: v.id });
                toca("papel");
                await buscarGravacoes();
              }),
            },
            "Não tenho agora: usar uma gravação de exemplo",
          ),
      ],
      entrega = el(
        "div",
        { class: "resultado" },
        !nova && pede,
        nova &&
          el(
            "p",
            { class: "chegou" },
            el("b", {}, "Gravação guardada"),
            el("small", {}, `${nova.nome}, ${quando(nova.em)}`),
          ),
        nova &&
          el(
            "div",
            { class: "linha" },
            el(
              "button",
              {
                class: "forte",
                onclick: faz(async () => {
                  await api("/api/narracao", { video: v.id, arquivo: nova.nome });
                  toca("pronto");
                  vida.entregar("dono", "encaixe", "Gravei! Confere pra mim?");
                  abrir("encaixe");
                }),
              },
              "Entregar para a equipe",
            ),
          ),
        nova &&
          el("p", { class: "nota" }, `Um passa para o outro: ${caminhoDe([...new Set(c)])}. ${gasto()}`),
        nova &&
          el(
            "details",
            { "data-nome": "outra" },
            el("summary", {}, "Trocar a gravação"),
            el("div", { class: "resultado" }, pede),
          ),
      );
    return [
      ler?.length > 0 &&
        !entregou &&
        parte(
          "",
          el("h3", {}, "1. Leia em voz alta"),
          galeria(ler, G.video),
          el(
            "p",
            { class: "nota" },
            "Pode mudar as palavras e errar à vontade. Errou? Respire e repita a frase: a equipe corta o erro.",
          ),
        ),
      entregou
        ? parte(
            "",
            el("p", {}, "A sua gravação já foi entregue."),
            !v.publicado &&
              el("details", { "data-nome": "troca" }, el("summary", {}, "Entregar outra"), entrega),
          )
        : parte(
            "",
            el("h3", {}, "2. Entregue a gravação"),
            el("p", { class: "nota" }, "Serve a do celular, a do Audacity ou a de qualquer gravador."),
            entrega,
          ),
    ];
  }
  const link = campo({
    rotulo: "Link do vídeo no YouTube",
    guarda: "link",
    dica: "https://youtu.be/…",
    linhas: 1,
  });
  if (v.publicado)
    return [
      parte(
        "",
        el("p", {}, `Este vídeo já está no ar (${v.publicado}).`),
        itens.length > 0 && galeria(itens, G.video),
        el("button", { class: "leve", onclick: () => abrir("depois") }, "Ver o que o analista achou"),
      ),
    ];
  return guiado.publicar(
    v,
    itens,
    G.modo === "claude" ? G.entregas[G.video + "som-proj"] || projeto() : [],
    link,
  );
}
