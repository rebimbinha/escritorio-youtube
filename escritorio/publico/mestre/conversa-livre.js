// A pessoa conta do jeito dela, e o Mestre separa o que já entendeu do que falta perguntar.

import { guarda, limpar, link, r, txt } from "./memoria.js";
import { el, falar } from "../comum.js";
import { entenderCanal } from "./entender.js";
import { dizer, liberar } from "./pecas.js";
import { ir } from "./mestre.js";
import { pesquisa } from "./pesquisa.js";
export const CONTA = ["tema", "publico", "aparecer", "tamanho", "tom", "nome"],
  NOMES = {
    tema: "Assunto",
    publico: "Quem assiste",
    aparecer: "Você aparece",
    tamanho: "Tamanho",
    tom: "Jeito de falar",
    nome: "Nome",
    ritmo: "Ritmo",
  };
const LER = {
  publico: {
    fas: "quem já gosta do assunto",
    novos: "quem está começando",
    todos: "qualquer pessoa curiosa",
  },
  aparecer: { voz: "só com a voz", rosto: "com o rosto e a voz", personagem: "com um personagem" },
  tamanho: { curto: "até 1 minuto", medio: "de 5 a 8 minutos", longo: "de 10 a 20 minutos" },
  tom: { amigo: "conversa de amigo", direto: "direto ao ponto", suspense: "com suspense" },
  ritmo: { calmo: "calmo", medio: "equilibrado", rapido: "acelerado" },
};
export const lido = (k, x = r) =>
    k === "tema" || k === "nome" ? x[k] || "" : x.jeito?.[k] || LER[k]?.[x[k]] || "",
  falta = () => CONTA.filter((k) => !lido(k));
export function livre() {
  const ta = el("textarea", {
      rows: 6,
      maxLength: 5000,
      value: r.conversa || "",
      "aria-label": "Conte sobre o canal",
      placeholder:
        "Ex.: quero contar histórias de naufrágio com um pouco de suspense. Não quero mostrar o rosto. Adoro o jeito do @algumcanal.",
    }),
    vi = el("p", { class: "ouvi", role: "status" });
  let depois = null;
  const olha = () => {
    const e = entenderCanal(ta.value),
      l = [...CONTA, "ritmo"]
        .filter((k) => lido(k, e))
        .map((k) => el("span", {}, el("small", {}, NOMES[k]), " ", lido(k, e)));
    vi.replaceChildren(...(l.length ? ["Já entendi: ", ...l] : []));
  };
  ta.oninput = () => {
    guarda({ conversa: ta.value });
    liberar();
    clearTimeout(depois);
    depois = setTimeout(olha, 350);
  };
  limpar.push(() => clearTimeout(depois));
  queueMicrotask(olha);
  return [
    txt("Conte como se fosse para um amigo. Não precisa de ordem nem de palavra certa."),
    el(
      "div",
      { class: "contar" },
      ta,
      falar(ta, {
        rotulo: "Contar falando",
        aoEscrever: () => dizer("Anotei tudo. Confere aí e completa se quiser."),
      }),
    ),
    vi,
    el(
      "p",
      { class: "nota" },
      "Ajuda dizer: o assunto, quem assistiria, se você quer aparecer e um canal que você adora. O que faltar eu pergunto.",
    ),
    link("Prefiro responder perguntas", () => {
      guarda({ conversa: "" });
      ir("tema");
    }),
  ];
}
export function lerConversa() {
  // o que foi dito agora vale; o que a pessoa já tinha respondido à mão fica
  const e = entenderCanal(r.conversa),
    auto = new Set(r.ouvido || []),
    novo = {};
  for (const k of auto) if (!(k in e) && k in r) novo[k] = k === "canais" ? [] : "";
  for (const [k, v] of Object.entries(e))
    if (auto.has(k) || !r[k] || (Array.isArray(r[k]) && !r[k].some((c) => c.link))) novo[k] = v;
  guarda({ ...novo, ouvido: Object.keys(e) });
}
export function entendi() {
  const f = falta(),
    linhas = CONTA.map((k) =>
      el(
        "div",
        { class: lido(k) ? null : "vazio" },
        el("dt", {}, NOMES[k]),
        el("dd", {}, lido(k) || "ainda não sei"),
        lido(k) && link("Mudar", () => ir(k, "entendi"), { "aria-label": `Mudar: ${NOMES[k]}` }),
      ),
    );
  return [
    el("dl", { class: "resumo" }, linhas),
    f.length > 0 &&
      txt(
        f.length === 1
          ? "Falta uma coisa. Eu pergunto já já."
          : `Faltam ${f.length} coisas. Eu pergunto uma por vez.`,
        "nota",
      ),
    link("Contar mais", () => ir("livre")),
    r.tema && pesquisa(),
  ];
}
