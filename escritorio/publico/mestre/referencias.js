// Guardar referências: colar, arrastar, escolher do computador ou mandar o link.

import { agora, guarda, limpar, link, painel, r } from "./memoria.js";
import { SENHA, api, el, faz, recado, toca } from "../comum.js";
import { dizer, liberar } from "./pecas.js";
import { coresDe } from "./filme.js";
export const doTipo = (t) => agora.refs.filter((x) => x.tipo === t && !x.fora),
  urlRef = (x) => `/api/referencia-ver?id=${x.id}&s=${SENHA}`;
async function mandar(tipo, arqs) {
  for (const a of arqs) {
    const q = await fetch(`/api/referencia?tipo=${tipo}&nome=${encodeURIComponent(a.name || "print")}`, {
        method: "POST",
        headers: { "X-Estudio": SENHA, "Content-Type": a.type },
        body: a,
      }),
      j = await q.json().catch(() => ({}));
    if (!q.ok) throw new Error(j.erro || "Não consegui guardar esse arquivo.");
    agora.refs.push(j.ref);
  }
  toca("papel");
}
export function coleta(tipo, { aceita, meta, tags, chama, botao, comLink }) {
  const lista = el("ul", { class: "guardadas " + tipo }),
    arq = el("input", {
      type: "file",
      accept: aceita,
      multiple: true,
      hidden: true,
      onchange: () => recebe([...arq.files]).finally(() => (arq.value = "")),
    }),
    conta = el("p", { class: "conta", role: "status" });
  const recebe = async (fs) => {
    if (!fs.length) return;
    try {
      conta.textContent = "Guardando…";
      await mandar(tipo, fs);
      dizer(FRASES[tipo][Math.min(doTipo(tipo).length, 3) - 1] || "Guardei!");
    } catch (e) {
      toca("erro");
      recado(e.message);
    }
    pinta();
  };
  const pinta = () => {
    const l = doTipo(tipo);
    conta.textContent = !l.length
      ? ""
      : l.length < meta
        ? `${l.length} de ${meta}. ${l.length === meta - 1 ? "Falta uma." : ""}`
        : `${l.length} guardadas. Já dá para entender o seu gosto.`;
    lista.replaceChildren(...l.map(uma));
    if (tipo === "capa") cores();
    liberar();
  };
  const uma = (x) => {
    const n = el("input", {
      type: "text",
      value: x.nota || "",
      maxLength: 300,
      placeholder: "O que chamou a sua atenção?",
      "aria-label": "O que chamou a sua atenção?",
      onchange: faz(async () => {
        x.nota = n.value;
        await api("/api/referencia-mudar", { id: x.id, nota: n.value });
      }),
    });
    const marca = (t) =>
      el(
        "button",
        {
          type: "button",
          "aria-pressed": (x.tags || []).includes(t),
          onclick: (ev) => {
            const b = ev.currentTarget,
              s = new Set(x.tags || []);
            s.has(t) ? s.delete(t) : s.add(t);
            x.tags = [...s];
            b.setAttribute("aria-pressed", s.has(t));
            toca("clique");
            api("/api/referencia-mudar", { id: x.id, tags: x.tags }).catch((e) => recado(e.message));
          },
        },
        t,
      );
    const fora = async () => {
      x.fora = true;
      pinta();
      await api("/api/referencia-mudar", { id: x.id, fora: true });
      const d = el(
        "div",
        {},
        "Tirei da lista. ",
        el(
          "button",
          {
            class: "link",
            onclick: async () => {
              x.fora = false;
              await api("/api/referencia-mudar", { id: x.id, fora: false });
              d.remove();
              pinta();
            },
          },
          "Desfazer",
        ),
      );
      document.querySelector("#recados").append(d);
      setTimeout(() => d.remove(), 8000);
    };
    return el(
      "li",
      {},
      x.forma === "imagem"
        ? el("img", { src: urlRef(x), alt: x.nota || "Referência guardada" })
        : x.forma === "video"
          ? el("video", { src: urlRef(x), muted: true, loop: true, controls: true, playsInline: true })
          : x.forma === "som"
            ? el("audio", { src: urlRef(x), controls: true })
            : el(
                "p",
                { class: "endereco" },
                x.link.replace(/^https?:\/\/(www\.)?/, ""),
                x.trecho && el("b", {}, ` em ${x.trecho}`),
              ),
      el(
        "div",
        { class: "sobre" },
        tags &&
          el(
            "div",
            { class: "marcas", role: "group", "aria-label": "O que tem de bom aqui" },
            tags.map(marca),
          ),
        n,
        link("Tirar", faz(fora)),
      ),
    );
  };
  const alvo = el(
    "div",
    {
      class: "alvo",
      ondragover: (e) => {
        e.preventDefault();
        alvo.classList.add("sobre-ele");
      },
      ondragleave: () => alvo.classList.remove("sobre-ele"),
      ondrop: (e) => {
        e.preventDefault();
        alvo.classList.remove("sobre-ele");
        recebe([...e.dataTransfer.files]);
      },
    },
    el("p", {}, chama),
    el("button", { type: "button", class: "leve", onclick: () => arq.click() }, botao),
    arq,
  );
  const cola = (e) => {
    const fs = [...(e.clipboardData?.files || [])];
    if (fs.length) {
      e.preventDefault();
      recebe(fs);
    }
  };
  addEventListener("paste", cola);
  limpar.push(() => removeEventListener("paste", cola));
  let li = null;
  if (comLink) {
    const l = el("input", { type: "url", placeholder: "https://…", "aria-label": "Link do vídeo" }),
      m = el("input", {
        type: "text",
        placeholder: "Minuto, ex.: 1:20",
        "aria-label": "Em que minuto",
        maxLength: 40,
        class: "minuto",
      });
    li = el(
      "form",
      {
        class: "por-link",
        onsubmit: faz(async () => {
          if (!l.value.trim()) {
            l.focus();
            return;
          }
          const { ref } = await api("/api/referencia-link", { tipo, link: l.value, trecho: m.value });
          agora.refs.push(ref);
          l.value = m.value = "";
          toca("papel");
          pinta();
        }),
      },
      l,
      m,
      el("button", { class: "leve" }, "Guardar link"),
    );
  }
  queueMicrotask(pinta);
  return [alvo, li, conta, lista];
}
const FRASES = {
  capa: [
    "Boa! Agora me diz o que te pegou nela.",
    "Já estou começando a ver um padrão.",
    "Com três eu já entendo o seu gosto.",
  ],
  movimento: ["Guardei. O que ela tem de especial?", "Essa também é boa.", "Ótimo, o animador vai adorar."],
  som: ["Guardei. O sonoplasta vai ouvir.", "Mais uma!", "Ótimo ouvido."],
};
function cores() {
  const im = [...painel.querySelectorAll(".guardadas.capa img")],
    d = painel.querySelector(".achadas");
  if (!d) return;
  Promise.all(im.map((i) => i.decode().catch(() => {}))).then(() => {
    const l = coresDe(im.filter((i) => i.naturalWidth));
    if (JSON.stringify(l) !== JSON.stringify(r.cores || [])) guarda({ cores: l });
    d.replaceChildren(
      ...(l.length
        ? ["Cores que mais aparecem nelas:", ...l.map((c) => el("i", { style: `background:${c}`, title: c }))]
        : []),
    );
  });
}
export const passos = (...l) =>
    el(
      "ol",
      { class: "passo-a-passo" },
      l.map((x) => el("li", {}, x)),
    ),
  tecla = (t) => el("kbd", {}, t);
