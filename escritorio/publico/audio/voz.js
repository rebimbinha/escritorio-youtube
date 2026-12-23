// Todo lugar que aceita texto também aceita fala: este é o botão de falar, igual no escritório inteiro.
import { comecar, gravando, parar } from "./microfone.js";
const ICONE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
let atual = null; // só uma gravação por vez no escritório inteiro
export function criarVoz({ senha, toca, recado, silencio }) {
  async function ouvir(som) {
    const q = await fetch("/api/ouvir", {
        method: "POST",
        headers: { "X-Estudio": senha, "Content-Type": "audio/wav" },
        body: som,
      }),
      j = await q.json().catch(() => ({}));
    if (!q.ok) throw new Error(j.erro || "Não consegui escrever a sua fala. Tente de novo ou digite.");
    return j.texto;
  }
  // campo: onde o texto entra. O que já estava escrito continua lá.
  return function botaoDeFalar(campo, { rotulo = "Falar", comNome = true, aoEscrever } = {}) {
    const b = document.createElement("button"),
      i = document.createElement("i"),
      n = document.createElement("span");
    b.type = "button";
    b.className = "falar" + (comNome ? "" : " so-icone");
    i.innerHTML = ICONE;
    b.append(i, n);
    let relogio = null,
      desde = 0,
      estado = "";
    const mostra = (e) => {
      estado = e;
      b.dataset.estado = e;
      const t =
        e === "gravando"
          ? "Parar, já falei"
          : e === "abrindo"
            ? "Abrindo o microfone…"
            : e === "escrevendo"
              ? "Escrevendo o que você disse…"
              : rotulo;
      n.textContent = t;
      b.title = b.ariaLabel = e ? t : "Falar em vez de digitar";
      b.disabled = e === "abrindo" || e === "escrevendo";
    };
    const solta = () => {
      clearInterval(relogio);
      silencio?.(false);
      b.style.removeProperty("--v");
      if (atual === fim) atual = null;
    };
    async function fim() {
      if (estado !== "gravando") return;
      solta();
      mostra("escrevendo");
      try {
        const som = await parar();
        if (!som) throw new Error("Foi curtinho demais. Clique, fale e só depois clique de novo.");
        toca("parar", 0.3);
        const t = await ouvir(som);
        campo.value = (campo.value.trim() ? campo.value.trim() + " " : "") + t;
        campo.dispatchEvent(new Event("input", { bubbles: true }));
        campo.focus({ preventScroll: true });
        campo.scrollTop = campo.scrollHeight;
        aoEscrever?.(t);
      } catch (e) {
        toca("erro", 0.3);
        recado(e.message);
      } finally {
        mostra("");
      }
    }
    b.onclick = async () => {
      if (estado === "gravando") return fim();
      if (atual) await atual();
      if (gravando()) return;
      mostra("abrindo");
      try {
        await comecar((v) => b.style.setProperty("--v", v.toFixed(2)), fim);
        silencio?.(true);
        toca("gravar", 0.3);
        atual = fim;
        desde = Date.now();
        mostra("gravando");
        relogio = setInterval(() => {
          if (!b.isConnected) {
            solta();
            estado = "";
            parar();
            return;
          }
          const s = Math.round((Date.now() - desde) / 1000);
          n.textContent = `Parar, já falei (${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")})`;
        }, 300);
      } catch (e) {
        mostra("");
        toca("erro", 0.3);
        recado(e.message);
      }
    };
    mostra("");
    return b;
  };
}
