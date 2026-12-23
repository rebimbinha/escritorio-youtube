// O que a pessoa já respondeu, guardado sozinho a cada mudança.

import { CORES } from "./partes.js";
import { SENHA, api, el, recado } from "../comum.js";
import { tintaSobre } from "./filme.js";
import { pintarCor, vestir } from "../mapa/desenho.js";
import { pintarMarca } from "../telas.js";
export const painel = document.querySelector("#mestre");
export const r = {}, // as respostas da pessoa
  agora = { passo: "oi", refs: [], ensaio: true },
  limpar = []; // o que desligar ao sair de uma tela
export const cor = () => r.cor || CORES[0][0],
  marca = () => r.nome?.trim() || "Seu canal",
  quem = () => r.boneco || "dono1",
  txt = (t, c) => el("p", { class: c }, t);
export const link = (t, f, p = {}) => el("button", { type: "button", class: "link", onclick: f, ...p }, t);

// ---------- guardar
let fila = Promise.resolve(),
  espera = null,
  pend = {};
export const envia = (mais = {}) => {
  clearTimeout(espera);
  espera = null;
  const respostas = pend;
  pend = {};
  fila = fila
    .then(() => api("/api/perfil", { passo: agora.passo, respostas, ...mais }))
    .catch((e) => {
      pend = { ...respostas, ...pend };
      recado("Não consegui guardar a última resposta. O programa do escritório ainda está aberto?");
      throw e;
    });
  return fila;
};
export function guarda(m, ja) {
  Object.assign(r, m);
  Object.assign(pend, m);
  clearTimeout(espera);
  if (ja) envia().catch(() => {});
  else espera = setTimeout(() => envia().catch(() => {}), 500);
}
addEventListener("pagehide", () => {
  if (Object.keys(pend).length)
    fetch("/api/perfil", {
      method: "POST",
      keepalive: true,
      headers: { "X-Estudio": SENHA, "Content-Type": "application/json" },
      body: JSON.stringify({ passo: agora.passo, respostas: pend }),
    });
});
export function esquecer() {
  clearTimeout(espera);
  pend = {};
}
export function tingir() {
  const c = cor(),
    s = document.documentElement.style;
  s.setProperty("--destaque", c);
  s.setProperty("--sobre", tintaSobre(c));
  pintarCor(c);
  vestir(quem());
  pintarMarca();
}
