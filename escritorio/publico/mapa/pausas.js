// O que acontece nas pausas: a partida de pingue-pongue, o fliperama e o café. Aqui ficam as regras e o desenho;
// quem decide quem vai para onde é vida.js.
const MESA = { esq: -246, dir: -92, rede: -170, y: 512 }, // por onde a bolinha anda
  FIM = 5, // pontos de uma partida
  CAFETEIRA = [139, 694];
const sorteia = (l) => l[(Math.random() * l.length) | 0];

export function criarPausas({ som, falar, comemora, estoura }) {
  let jogo = null, // a partida em andamento
    tela = null, // quem está no fliperama
    copo = null; // quem está passando café
  const parado = (gente, faz) => gente.filter((p) => !p.rota && !p.posto && p.lugar?.faz === faz);

  function saque(quem) {
    Object.assign(jogo, { lado: quem, ida: 0, dura: 0.75, de: 0, para: Math.random() * 18 - 9, erra: false });
  }
  function rebate() {
    // a bolinha chegou do outro lado: volta, ou é ponto
    const recebe = 1 - jogo.lado;
    if (jogo.erra) {
      jogo.placar[jogo.lado]++;
      jogo.espera = 1.3;
      som("ponto", jogo.dois[jogo.lado], 0.1);
      const ganhou = jogo.placar[jogo.lado] >= FIM;
      if (ganhou) {
        comemora(jogo.dois[jogo.lado]);
        falar(jogo.dois[jogo.lado], sorteia(["Ganhei!", "Essa foi boa!", "Cinco pontos!"]), 3);
        falar(jogo.dois[recebe], sorteia(["Quero revanche!", "Foi sorte.", "Amanhã eu ganho."]), 3.4);
        for (const p of jogo.dois) p.espera = 3.4;
        jogo.acabou = true;
      } else if (Math.random() < 0.3)
        falar(jogo.dois[recebe], sorteia(["Ah, não!", "Bateu na borda!", "Quase!"]), 1.6);
      jogo.vez = jogo.lado;
      return;
    }
    jogo.troca++;
    jogo.batida[recebe] = 0.22;
    som("bolinha", jogo.dois[recebe], 0.09);
    Object.assign(jogo, {
      lado: recebe,
      ida: 0,
      dura: Math.max(0.4, 0.66 - jogo.troca * 0.015),
      de: jogo.para,
      para: Math.random() * 26 - 13,
      erra: Math.random() < 0.1 + jogo.troca * 0.012,
    });
  }
  function pingue(dt, gente) {
    const dois = parado(gente, "ping").sort((a, b) => a.x - b.x);
    if (dois.length < 2) {
      if (dois[0]) dois[0].mexe = 0;
      if (jogo) for (const p of jogo.dois) p.mexe = 0;
      jogo = null;
      return;
    }
    if (jogo?.dois[0] !== dois[0] || jogo?.dois[1] !== dois[1]) {
      jogo = { dois, placar: [0, 0], batida: [0, 0], espera: 0.8, troca: 0, vez: (Math.random() * 2) | 0 };
      for (const p of dois) p.espera = 90; // vai até o fim da partida
    }
    jogo.batida = jogo.batida.map((b) => Math.max(0, b - dt));
    dois.forEach((p, i) => {
      const alvo = jogo.lado !== i && !jogo.espera ? (i ? -7 : 7) : 0;
      p.mexe = (p.mexe || 0) + (alvo - (p.mexe || 0)) * Math.min(1, dt * 9);
      p.vira = i === 1;
      p.jeito = Math.abs(alvo - p.mexe) > 0.6 ? "gingando" : "lado";
    });
    if (jogo.acabou) return;
    if (jogo.espera > 0) {
      if ((jogo.espera -= dt) > 0) return;
      jogo.espera = 0;
      jogo.troca = 0;
      jogo.batida[jogo.vez] = 0.22;
      som("bolinha", dois[jogo.vez], 0.09);
      saque(jogo.vez);
    }
    jogo.ida += dt / jogo.dura;
    if (!jogo.quicou && jogo.ida > 0.62) {
      jogo.quicou = true;
      som("quique", dois[1 - jogo.lado], 0.05);
    }
    if (jogo.ida >= 1) {
      jogo.quicou = false;
      rebate();
    }
  }
  function fliperama(dt, gente) {
    const p = parado(gente, "jogar")[0];
    if (!p) {
      tela = null;
      return;
    }
    if (tela?.p !== p) tela = { p, t: 0, nave: 17, pontos: 0, tiros: [], bichos: [], nasce: 0, som: 1 };
    tela.t += dt;
    if ((tela.nasce -= dt) < 0) {
      tela.nasce = 0.5 + Math.random() * 0.5;
      tela.bichos.push({
        x: 3 + Math.random() * 30,
        y: -3,
        cor: sorteia(["#5fd47f", "#ffc936", "#ff7a9c", "#6db6ff"]),
      });
    }
    const alvo = tela.bichos.reduce((a, b) => (!a || b.y > a.y ? b : a), null);
    if (alvo) tela.nave += Math.max(-34 * dt, Math.min(34 * dt, alvo.x - tela.nave));
    if (alvo && Math.abs(alvo.x - tela.nave) < 3 && !(tela.recarga > 0)) {
      tela.tiros.push({ x: tela.nave + 1, y: 25 });
      tela.recarga = 0.24;
    }
    tela.recarga -= dt;
    for (const b of tela.bichos) b.y += 11 * dt;
    for (const s of tela.tiros) {
      s.y -= 44 * dt;
      const b = tela.bichos.find((x) => Math.abs(x.x - s.x) < 4 && Math.abs(x.y - s.y) < 4);
      if (b) {
        b.morto = s.morto = true;
        tela.pontos += 100;
        if ((tela.som = 1 - tela.som)) som("acerto", p, 0.035);
      }
    }
    tela.bichos = tela.bichos.filter((b) => !b.morto && b.y < 30);
    tela.tiros = tela.tiros.filter((s) => !s.morto && s.y > -3);
    p.mexe = Math.sin(tela.t * 11) * 1.2;
    if (p.espera < 1.2 && !tela.fim) {
      tela.fim = true;
      p.mexe = 0;
      const recorde = Math.random() < 0.4;
      falar(
        p,
        recorde
          ? `Recorde! ${tela.pontos} pontos!`
          : sorteia(["Só mais uma…", "Perdi na última fase.", "Quase zerei."]),
        2.6,
      );
      p.espera = 2.8;
      if (recorde) comemora(p);
      else som("fimdejogo", p, 0.06);
    }
  }
  function cafe(dt, gente) {
    const p = parado(gente, "cafe")[0];
    if (!p) {
      copo = null;
      return;
    }
    if (copo?.p !== p) {
      copo = { p, t: 0 };
      p.mao = null;
      p.espera = 7;
      som("cafe", p, 0.06);
    }
    copo.t += dt;
    if (copo.t > 4.2 && !copo.pronto) {
      copo.pronto = true;
      p.mao = "cafe";
      p.jeito = "parado";
      som("copo", p, 0.12);
      estoura(p.x, p.y - 50, ["#fff6e8", "#e9d3b0"], 6);
    }
  }

  function bolinha() {
    const q = jogo.ida,
      sai = jogo.lado ? MESA.dir : MESA.esq,
      vai = jogo.lado ? MESA.esq : MESA.dir,
      passou = jogo.erra && q > 0.8 ? (q - 0.8) * 1.6 : 0,
      x = sai + (vai - sai) * (q + passou),
      y = MESA.y + jogo.de + (jogo.para - jogo.de) * q,
      // sobe até a rede, quica depois dela e sobe de novo
      alto =
        q < 0.62
          ? 26 * Math.sin((q / 0.62) * Math.PI * 0.82 + 0.45) - 3
          : 16 * Math.sin(((q - 0.62) / 0.38) * 2.2);
    return [x, y, Math.max(0, alto)];
  }
  /** As partes que mudam a cada quadro, cada uma com a altura em que entra na pilha do desenho. */
  function desenhos({ c, r, t, cor }) {
    const l = [];
    if (jogo) {
      l.push({
        base: 556.2,
        f: () => {
          if (jogo.espera <= 0 && !jogo.acabou) {
            const [x, y, z] = bolinha();
            r(x - 3, y + 2, 7, 3, "#00000040");
            r(x - 3, y - z - 4, 7, 7, "#fff");
            r(x - 3, y + 1 - z, 7, 2, "#d9d4c4");
          }
          // placar de mesa
          r(-190, 446, 40, 24, "#1b1a26");
          r(-170.5, 448, 1, 20, "#fff6e830");
          c.font = "700 17px Bahnschrift, 'Segoe UI', sans-serif";
          c.textAlign = "center";
          c.fillStyle = "#fff6e8";
          c.fillText(jogo.placar[0], -180, 464);
          c.fillText(jogo.placar[1], -160, 464);
          c.textAlign = "left";
        },
      });
      jogo.dois.forEach((p, i) =>
        l.push({
          base: p.y + 0.3,
          f: () => {
            const s = i ? -1 : 1,
              bate = jogo.batida[i] / 0.22;
            c.save();
            c.translate(p.x + p.mexe + s * (20 + bate * 8), p.y - 32 - bate * 7);
            c.rotate(s * (0.5 - bate * 1.7));
            r(-2, 4, 4, 9, "#c98f55");
            c.fillStyle = "#1b1a26";
            c.beginPath();
            c.ellipse(0, -2, 8, 9, 0, 0, 7);
            c.fill();
            c.fillStyle = i ? "#3f7fd0" : "#e0452a";
            c.beginPath();
            c.ellipse(0, -2, 6, 7, 0, 0, 7);
            c.fill();
            c.restore();
          },
        }),
      );
    }
    if (tela)
      l.push({
        base: 802.2,
        f: () => {
          c.save();
          c.translate(771, 715);
          c.beginPath();
          c.rect(0, 0, 40, 32);
          c.clip();
          r(0, 0, 40, 32, "#0b1030");
          for (let i = 0; i < 9; i++) r((i * 17) % 40, (i * 11 + t * 1.5) % 32, 1, 1, "#ffffff90");
          for (const b of tela.bichos) {
            r(b.x, b.y, 5, 3, b.cor);
            r(b.x - 1, b.y + 1, 1, 2, b.cor);
            r(b.x + 5, b.y + 1, 1, 2, b.cor);
          }
          for (const s of tela.tiros) r(s.x, s.y, 1, 4, "#fff");
          r(tela.nave - 1, 28, 6, 3, "#fff6e8");
          r(tela.nave + 1, 26, 2, 2, "#fff6e8");
          c.restore();
          c.font = "700 12px Bahnschrift, 'Segoe UI', sans-serif";
          c.textAlign = "center";
          c.fillStyle = "#1b1a26";
          c.fillText(tela.pontos, 791, 703, 32);
          c.textAlign = "left";
          for (const [i, k] of ["#5fd47f", "#ffc936"].entries())
            if ((((t * 0.9) | 0) + i) % 2) r(794 + i * 10, 756, 6, 5, k);
          r(774 + Math.sin(t * 1.3) * 3, 744, 5, 8, cor);
        },
      });
    if (copo && !copo.pronto) {
      const [x, y] = CAFETEIRA,
        cheio = Math.min(1, copo.t / 3.6);
      l.push({
        base: 760,
        f: () => {
          r(x - 6, y - 2, 12, 11, "#fff6e8");
          r(x + 6, y + 1, 3, 5, "#fff6e8");
          r(x - 4, y + 7 - cheio * 7, 8, cheio * 7, "#5b3419");
          if (cheio < 1) r(x - 1, y - 12, 2, 14, "#5b3419");
          r(x + 11, y - 16, 4, 4, (t | 0) % 6 < 3 ? "#5fd47f" : "#20402b");
        },
      });
    }
    return l;
  }
  return {
    passo(dt, gente) {
      pingue(dt, gente);
      fliperama(dt, gente);
      cafe(dt, gente);
    },
    desenhos,
    jogando: () => !!tela,
    estado: () => ({
      ping: jogo && { placar: jogo.placar, troca: jogo.troca },
      tela: tela?.pontos ?? null,
      cafe: copo?.t ?? null,
    }),
  };
}
