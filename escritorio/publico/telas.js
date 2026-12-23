// As telas grandes, criadas uma vez só: ajuda e relatos, mural e Mestre.

import { criarGuiado } from "./paineis/guiado.js";
import { $, G } from "./comum.js";
import { pintar } from "./ciclo.js";
import { criarMural } from "./paineis/mural.js";
import { pintarPainel } from "./paineis/painel.js";
import { nomeCanal } from "./mapa/palco.js";
export const guiado = criarGuiado({
  feitoPor: (id) => mural.feitoPor(id),
  repintar: () => {
    $("#painel").chave = null;
    pintar();
  },
});
export const mural = criarMural({
  repintar: () => {
    $("#painel").chave = null;
    pintarPainel();
    mural.pintar();
  },
});
$("#b-relatorio").onclick = () => mural.mostrar(G.mural === "video" ? null : "video");
$("#b-canal").onclick = () => mural.mostrar(G.mural === "canal" ? null : "canal");
$("#b-arquivo").onclick = () => mural.mostrar(G.mural === "arquivo" ? null : "arquivo");

export const pintarMarca = () => {
  $("#marca").textContent = nomeCanal() || "Seu escritório";
  document.title = nomeCanal() || "Meu escritório";
};
