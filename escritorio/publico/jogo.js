// Começo do jogo: liga os botões, monta o escritório e chama o Mestre ou a equipe.

import {
  $,
  CHEGANDO,
  G,
  PERFIL,
  TRABALHAM,
  VIVOS,
  api,
  el,
  faz,
  lembra,
  mesa,
  perguntar,
  quemE,
  relogio,
  toca,
  video,
} from "./comum.js";
import { abrir, fechar } from "./paineis/painel.js";
import { mural } from "./telas.js";
import { mestre } from "./mestre/mestre.js";
import { verEstilo } from "./paineis/entregas.js";
import { carregar } from "./mapa/desenho.js";
import { ajustar, montarMapa, pintarGente, quadro, vida } from "./mapa/palco.js";
import { retrato } from "./paineis/topo.js";
import { trocarIA } from "./paineis/ia.js";
import { verProgramas } from "./paineis/programas.js";
import { atualizar, ouvir } from "./ciclo.js";
$("#b-ajuda").onclick = () => (G.aberto === "ajuda" ? fechar() : abrir("ajuda"));
$("#b-quadro").onclick = () => (G.aberto === "producao" ? fechar() : abrir("producao"));
$("#b-musica").onclick = (ev) => {
  G.musica = !G.musica;
  lembra("musica", G.musica ? "sim" : "nao");
  mesa.ligar(G.som, G.musica);
  ev.currentTarget.setAttribute("aria-pressed", G.musica);
  toca("clique");
};
$("#b-musica").setAttribute("aria-pressed", G.musica);
$("#b-som").onclick = (ev) => {
  G.som = !G.som;
  mesa.ligar(G.som, G.musica);
  lembra("som", G.som ? "sim" : "nao");
  ev.currentTarget.setAttribute("aria-pressed", G.som);
  toca("clique");
};
$("#b-som").setAttribute("aria-pressed", G.som);
$("#b-fechar").onclick = () => {
  const n = G.trabalhos.filter((x) => VIVOS.includes(x.estado)).length;
  perguntar(
    "Fechar o escritório?",
    n
      ? `Tem ${n} trabalho em andamento. Fechar agora para tudo no meio.`
      : "Ninguém está trabalhando agora. Pode fechar tranquilo.",
    "Fechar",
    async () => {
      await api("/api/fechar", {});
      document.body.replaceChildren(
        el(
          "p",
          { style: "margin:auto;grid-row:4;font-size:22px;color:#f4e6cc" },
          "Escritório fechado. Pode fechar esta aba.",
        ),
      );
    },
  );
};
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
  if (G.mural) mural.mostrar(null);
  else if (G.aberto) fechar();
});
$("#b-estilo").onclick = faz(() => verEstilo());
$("#b-ia").onclick = trocarIA;
$("#b-programas").onclick = verProgramas;
$("#b-programas").hidden = PERFIL.ensaio;
$("#b-zero").onclick = () => mestre.recomecar();
for (const b of document.querySelectorAll("#mais button"))
  b.addEventListener("click", () => ($("#mais").open = false));
addEventListener("pointerdown", (e) => {
  if (!e.target.closest?.("#mais")) $("#mais").open = false;
});

await carregar();
montarMapa();
document.body.classList.toggle("chegando", CHEGANDO);
Object.assign(mestre.respostas(), PERFIL.perfil.respostas);
mestre.tingir();
$("#chefe").prepend(retrato("mestre", 78));
if (CHEGANDO) {
  vida.conversar(true);
  $("#b-zero").hidden = !PERFIL.ensaio;
  $("#modo").hidden = !PERFIL.ensaio;
  mestre.comecar(PERFIL);
  ajustar();
  pintarGente();
} else {
  await atualizar();
  ouvir();
  if (sessionStorage.getItem("estreia")) estreia();
}
function estreia() {
  // primeira vez: a equipe entra pela porta e o Mestre mostra só o primeiro clique
  sessionStorage.removeItem("estreia");
  vida.ausentar(TRABALHAM);
  TRABALHAM.forEach((id, i) => vida.chegar(id, 300 + i * 260));
  const v = video(),
    id = v?.atual;
  if (!id) return;
  const cx = $("#sugestao"),
    some = () => {
      cx.hidden = true;
    };
  cx.replaceChildren(
    retrato("mestre", 60),
    el(
      "div",
      {},
      el("b", {}, "O escritório é todo seu!"),
      el(
        "p",
        {},
        `A seta mostra de quem é a vez. Comece pel${quemE(id)}: clique na pessoa e depois em “Pode começar”.`,
      ),
      el(
        "div",
        { class: "linha" },
        el(
          "button",
          {
            class: "forte",
            onclick: () => {
              some();
              abrir(id);
            },
          },
          "Vamos lá",
        ),
        el("button", { class: "link", onclick: some }, "Quero olhar primeiro"),
      ),
    ),
  );
  cx.hidden = false;
}
let ultimo = performance.now();
(function anda(agora) {
  requestAnimationFrame(anda);
  const dt = (agora - ultimo) / 1000;
  if (!(dt > 0.03) || document.hidden) return;
  ultimo = agora;
  quadro(Math.min(3, dt));
})(ultimo);
setInterval(() => {
  if (!document.hidden && !CHEGANDO) atualizar().catch(() => {});
}, 20000);
setInterval(() => {
  for (const e of document.querySelectorAll("[data-desde]"))
    e.textContent = "Começou há " + relogio(Date.now() - e.dataset.desde);
}, 1000);
