// Grava a voz em WAV de 16 kHz, aqui no navegador, e manda só para o programa do escritório neste computador.
let g = null;
export const gravando = () => !!g;
export async function comecar(aoVolume, aoLimite) {
  if (g) return;
  if (!navigator.mediaDevices?.getUserMedia)
    throw new Error("Este navegador não deixa gravar. Abra o escritório no Chrome ou no Edge.");
  let fluxo;
  try {
    fluxo = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (e) {
    throw new Error(
      e.name === "NotAllowedError"
        ? "O navegador não deixou usar o microfone. Clique no cadeado ao lado do endereço e permita o microfone."
        : e.name === "NotFoundError"
          ? "Não achei nenhum microfone ligado."
          : "Não consegui abrir o microfone. Veja se outro programa está usando.",
    );
  }
  const ctx = new AudioContext();
  await ctx.audioWorklet.addModule("/audio/gravador.js");
  await ctx.resume();
  const no = new AudioWorkletNode(ctx, "gravador"),
    fonte = ctx.createMediaStreamSource(fluxo),
    partes = [];
  let n = 0;
  const meu = (g = { fluxo, ctx, partes, inicio: Date.now() });
  no.port.onmessage = ({ data }) => {
    if (g !== meu) return;
    partes.push(data);
    n += data.length;
    let s = 0;
    for (const v of data) s += v * v;
    aoVolume(Math.min(1, Math.sqrt(s / data.length) * 6));
    if (n / ctx.sampleRate > 300) aoLimite();
  };
  fonte.connect(no);
  no.connect(ctx.destination);
}
export async function parar() {
  // devolve o WAV
  if (!g) return null;
  const { fluxo, ctx, partes } = g;
  g = null;
  const taxa = ctx.sampleRate;
  fluxo.getTracks().forEach((t) => t.stop());
  await ctx.close();
  const total = partes.reduce((s, p) => s + p.length, 0);
  if (total < taxa * 0.35) return null;
  const off = new OfflineAudioContext(1, Math.ceil((total / taxa) * 16000), 16000),
    buf = off.createBuffer(1, total, taxa),
    ch = buf.getChannelData(0);
  let i = 0;
  for (const p of partes) {
    ch.set(p, i);
    i += p.length;
  }
  const s = off.createBufferSource();
  s.buffer = buf;
  s.connect(off.destination);
  s.start();
  return wav((await off.startRendering()).getChannelData(0));
}
export function wav(f, taxa = 16000) {
  const b = new DataView(new ArrayBuffer(44 + f.length * 2)),
    w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  b.setUint32(4, 36 + f.length * 2, true);
  w(8, "WAVEfmt ");
  b.setUint32(16, 16, true);
  b.setUint16(20, 1, true);
  b.setUint16(22, 1, true);
  b.setUint32(24, taxa, true);
  b.setUint32(28, taxa * 2, true);
  b.setUint16(32, 2, true);
  b.setUint16(34, 16, true);
  w(36, "data");
  b.setUint32(40, f.length * 2, true);
  for (let i = 0; i < f.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f[i])) * 32767, true);
  return new Blob([b.buffer], { type: "audio/wav" });
}
