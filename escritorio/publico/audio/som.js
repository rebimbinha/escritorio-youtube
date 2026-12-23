// Som do escritório: efeitos com lado e pequena variação, digitação de quem trabalha e música que muda com o clima.
const VARIA = { passo: 4, tecla: 4 },
  NIVEL = 0.5;
const VOLUME_DA_MUSICA = 0.13;
const MUSICAS = {
  calma: ["home-was-you", "memories-of-stone", "with-these-hands"],
  foco: ["penumbra", "unraveling"],
};
// sons pequenos feitos na hora: [onda, nota inicial, nota final, segundos, volume, atraso]
const FEITOS = {
  bolinha: [["triangle", 1150, 820, 0.05, 0.9, 0]],
  quique: [["sine", 880, 640, 0.045, 0.9, 0]],
  ponto: [
    ["sine", 660, 660, 0.16, 0.7, 0],
    ["sine", 880, 880, 0.24, 0.7, 0.1],
  ],
  acerto: [["triangle", 620, 980, 0.07, 0.7, 0]],
  fimdejogo: [
    ["triangle", 520, 500, 0.16, 0.6, 0],
    ["triangle", 415, 400, 0.16, 0.6, 0.17],
    ["triangle", 330, 300, 0.34, 0.6, 0.34],
  ],
};
export function criarSom() {
  let ac = null,
    efeitos = true,
    musica = true,
    clima = "calma",
    silencio = false,
    saida = null; // por onde passam os efeitos: som mais macio, com um pouco de sala
  function montarSaida() {
    const macio = ac.createBiquadFilter(),
      sala = ac.createConvolver(),
      quanto = ac.createGain(),
      n = ac.sampleRate * 0.5,
      eco = ac.createBuffer(2, n, ac.sampleRate);
    for (const lado of [0, 1]) {
      const d = eco.getChannelData(lado);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
    }
    macio.type = "lowpass";
    macio.frequency.value = 5200;
    sala.buffer = eco;
    quanto.gain.value = 0.1;
    macio.connect(ac.destination);
    macio.connect(sala).connect(quanto).connect(ac.destination);
    return macio;
  }
  const panorama = (lado, max = 0.7) => {
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-max, Math.min(max, lado));
    p.connect((saida ??= montarSaida()));
    return p;
  };
  function feito(nome, vol, lado) {
    const p = panorama(lado);
    for (const [onda, de, ate, dura, v, atraso] of FEITOS[nome]) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        em = ac.currentTime + atraso;
      o.type = onda;
      o.frequency.setValueAtTime(de * (0.97 + Math.random() * 0.06), em);
      o.frequency.exponentialRampToValueAtTime(ate, em + dura);
      g.gain.setValueAtTime(0, em);
      g.gain.linearRampToValueAtTime(v * vol, em + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, em + dura);
      o.connect(g).connect(p);
      o.start(em);
      o.stop(em + dura + 0.02);
    }
  }
  // chiado curto: o café caindo e o estalo da lareira
  function chiado(dura, freq, vol, lado) {
    const n = Math.ceil(ac.sampleRate * dura),
      b = ac.createBuffer(1, n, ac.sampleRate),
      d = b.getChannelData(0),
      f = ac.createBufferSource(),
      filtro = ac.createBiquadFilter(),
      g = ac.createGain();
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    filtro.type = "bandpass";
    filtro.frequency.value = freq;
    filtro.Q.value = 0.8;
    g.gain.setValueAtTime(0, ac.currentTime);
    g.gain.linearRampToValueAtTime(vol, ac.currentTime + Math.min(0.25, dura * 0.15));
    g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + dura);
    f.buffer = b;
    f.connect(filtro).connect(g).connect(panorama(lado));
    f.start();
  }
  const sons = new Map(),
    vez = { calma: 0, foco: 0 },
    tocadores = {};
  async function pega(n) {
    if (!sons.has(n))
      sons.set(
        n,
        fetch(`/assets/sons/${n}.ogg`)
          .then((r) => r.arrayBuffer())
          .then((b) => ac.decodeAudioData(b))
          .then((buf) => {
            let pico = 0.01;
            const d = buf.getChannelData(0);
            for (let i = 0; i < d.length; i++) pico = Math.max(pico, Math.abs(d[i]));
            return { buf, ajuste: NIVEL / pico };
          })
          .catch(() => null),
      ); // todos no mesmo volume
    return sons.get(n);
  }
  // lado: -1 esquerda, 1 direita
  async function toca(nome, vol = 0.5, lado = 0) {
    if (
      !efeitos ||
      !ac ||
      ac.state !== "running" ||
      (document.hidden &&
        /^(passo|tecla|folha|copo|mesa|cafe|bolinha|quique|ponto|acerto|fimdejogo)/.test(nome))
    )
      return;
    if (FEITOS[nome]) return feito(nome, vol, lado);
    if (nome === "cafe") return chiado(3.6, 900, vol, lado);
    if (nome === "estalo") return chiado(0.03 + Math.random() * 0.05, 1800 + Math.random() * 1500, vol, lado);
    const s = await pega(VARIA[nome] ? nome + (1 + ((Math.random() * VARIA[nome]) | 0)) : nome);
    if (!s) return;
    const f = ac.createBufferSource(),
      g = ac.createGain();
    f.buffer = s.buf;
    f.playbackRate.value = VARIA[nome] ? 0.92 + Math.random() * 0.16 : 1;
    g.gain.value = vol * s.ajuste;
    f.connect(g).connect(panorama(lado));
    f.start();
  }
  // começo e fim de trabalho: melodia curta, com a nota de cada funcionário, para saber quem foi sem olhar
  function sino(tipo, quem = 0, lado = 0) {
    if (!efeitos || !ac || ac.state !== "running") return;
    const base = 392 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][quem % 10] / 12),
      notas =
        tipo === "comeco"
          ? [
              [0, 0],
              [7, 0.11],
            ]
          : [
              [0, 0],
              [4, 0.1],
              [7, 0.2],
              [12, 0.32],
              [7, 0.32],
            ],
      pan = panorama(lado, 0.6);
    for (const [n, q] of notas)
      for (const [k, v, dura] of [
        [1, 0.11, 0.8],
        [4, 0.018, 0.2],
      ]) {
        const o = ac.createOscillator(),
          g = ac.createGain(),
          em = ac.currentTime + q;
        o.type = "sine";
        o.frequency.value = base * 2 ** (n / 12) * k;
        g.gain.setValueAtTime(0, em);
        g.gain.linearRampToValueAtTime(v, em + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, em + dura);
        o.connect(g).connect(pan);
        o.start(em);
        o.stop(em + dura + 0.05);
      }
  }
  function proxima(c) {
    const l = MUSICAS[c],
      a = (tocadores[c] ??= Object.assign(new Audio(), {
        volume: 0,
        preload: "auto",
        onended: () => proxima(c),
      }));
    const nome = l[vez[c]++ % l.length];
    a.src = `/assets/musica/${nome}.ogg`;
    if (c === clima && musica) a.play().catch(() => {});
    return a;
  }
  setInterval(() => {
    // troca devagar de uma para a outra; some quando você vai gravar ou sai da aba
    if (!ac) return;
    for (const c of Object.keys(MUSICAS)) {
      const quer = musica && !silencio && !document.hidden && c === clima ? VOLUME_DA_MUSICA : 0,
        a = tocadores[c] || (quer ? proxima(c) : null);
      if (!a) continue;
      if (quer && a.paused) a.play().catch(() => {});
      a.volume = Math.max(
        0,
        Math.min(1, a.volume + Math.max(silencio ? -0.03 : -0.004, Math.min(0.0025, quer - a.volume))),
      );
      if (!quer && a.volume < 0.003 && !a.paused) a.pause();
    }
  }, 120);
  const acorda = () => {
    ac ??= new AudioContext();
    if (ac.state === "suspended") ac.resume();
  };
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, acorda, { capture: true }); // o navegador só deixa tocar depois do primeiro clique
  return {
    toca,
    sino,
    ligar(e, m) {
      efeitos = e;
      musica = m;
    },
    clima(c) {
      clima = c;
    },
    silencio(s) {
      silencio = s;
    },
    estado: () => ({
      clima,
      silencio,
      tocando: Object.entries(tocadores)
        .filter(([, a]) => !a.paused)
        .map(([c, a]) => [c, a.src.split("/").pop(), +a.volume.toFixed(2)]),
    }),
  };
}
