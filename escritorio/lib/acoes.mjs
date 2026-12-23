// Tudo que a página pode pedir. Cada nome é um endereço; cada função confere o que chegou antes de fazer.

import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { DO_DONO, IDS, PROJETO, RADAR, TECNICO, erro, lerEtapas } from "./base.mjs";
import { abrirLogin } from "./ias.mjs";
import { porNoLugar } from "./ferramentas.mjs";
import { conferirAndamento, daAnalise, daEtapa, nomeDe } from "./pedidos.mjs";
import { texto } from "./web.mjs";
import { comecarVideo, fecharComOk, mandar, muroDasEtapas, oQueFalta, rodarRadar } from "./mandar.mjs";
import {
  ajuste,
  avisar,
  cerebro,
  comecarDoZero,
  esquecerLogin,
  iaAtual,
  dicas,
  estudo,
  exigirLogin,
  exigirVideo,
  ocupado,
  trabalhos,
  videos,
} from "./escritorio.mjs";
import { lerRadar } from "./radar.mjs";
import { ENSAIO, modo } from "./config.mjs";
import { bloco, seguinte } from "./fluxo.mjs";
import { criarVideo, marcarPublicado } from "./videos.mjs";
import { entender, querVideoNovo } from "../publico/chamar.js";
import { comecar, esvaziarFila, fila, porNaFila, presa, tirarDaFila } from "./fila.mjs";
import { FORMA } from "./analises.mjs";
import { buscar, exemplo, guardarCopia } from "./narracao.mjs";
import { validar } from "./entrega.mjs";
import { liberados } from "./acervo.mjs";
import { escreverEstilo, lerPerfil, linkRef, mudarPerfil, mudarRef, recomecar } from "./perfil.mjs";
import { ideias } from "./ideias.mjs";
export const ACOES = {
  "/api/trabalhar": async (b) => {
    if (!IDS.includes(b.etapa)) throw erro("Não conheço essa etapa.", 404);
    if (DO_DONO.includes(b.etapa)) throw erro("Essa etapa é sua. O jogo não faz por você.", 403);
    const recado = texto(b.recado, 6000),
      { etapas } = lerEtapas();
    if (b.etapa === "pauta" && b.pauta !== undefined) {
      // escolha de um cartão: vale o título que está na nota, não o que veio da página
      const c = lerRadar().cartoes.find((x) => x.id === b.pauta && x.titulo === b.titulo);
      if (!c) throw erro("As ideias mudaram. Abra a lista de novo.", 409);
      await exigirLogin();
      return comecarVideo(c, recado);
    }
    if (b.etapa === "pauta") return rodarRadar(recado);
    const video = exigirVideo(b.video),
      estados = (await videos()).find((v) => v.id === video)?.etapas,
      aprovou = b.aprovar === true;
    let cadeia,
      antes = "",
      extra = { pensa: b.etapa, nova: b.nova === true };
    await exigirLogin();
    if (video && ocupado(video))
      throw erro("Já tem um funcionário trabalhando neste vídeo. É um por vez.", 409);
    if (aprovou) {
      const prox = seguinte(b.etapa),
        depois = prox && b.so !== true ? bloco(etapas, prox, estados) : [];
      fecharComOk(video, b.etapa, recado);
      if (!ENSAIO && !depois.length) return { ok: true }; // só faltava o seu ok: não gasta nada
      cadeia = ENSAIO ? [b.etapa, ...depois] : depois;
      antes = `O dono conferiu e aprovou a etapa ${b.etapa} agora, pelo estúdio. Não refaça nada dela.`;
      extra = {
        ...extra,
        resumo: `Você aprovou: ${nomeDe(b.etapa)}`,
        pensa: depois[0] || "fechar",
        ...(ENSAIO ? { fechando: b.etapa } : {}),
      };
    } else {
      cadeia = b.so === true ? [b.etapa] : bloco(etapas, b.etapa, estados);
      if (b.etapa === "depois" && b.publicado) {
        const l = texto(b.publicado, 200);
        if (!/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\/[\w?=&\/.-]+$/.test(l))
          throw erro("Cole o link do vídeo no YouTube.");
        antes = `O dono avisou que o vídeo já está no ar: ${l}`;
        marcarPublicado(video, l);
      }
    }
    return mandar({
      etapa: aprovou && !ENSAIO ? cadeia[0] : b.etapa,
      video,
      pedido: daEtapa(video, aprovou && ENSAIO && cadeia.length > 1 ? cadeia.slice(1) : cadeia, {
        gravou: estados?.narracao === "feito",
        antes,
        recado,
      }),
      confere: muroDasEtapas(video, cadeia),
      cadeia,
      recado,
      ...extra,
    });
  },
  "/api/pedir": async (b) => {
    // a barra: chama alguém pelo nome, a equipe inteira ou o Mestre
    const t = texto(b.texto, 6000);
    if (!t) throw erro("Escreva ou fale o pedido primeiro.");
    const video = b.video ? exigirVideo(b.video) : null,
      padrao = IDS.includes(b.para) && !DO_DONO.includes(b.para) ? b.para : "chefe";
    await exigirLogin();
    const novos = [];
    for (const p of entender(t, padrao))
      for (const quem of p.quem) {
        const chave =
          quem === "pauta" || (quem === "todos" && querVideoNovo(p.texto))
            ? "radar"
            : quem === "depois"
              ? "canal"
              : video;
        if (!chave) throw erro("Escolha um vídeo primeiro.");
        novos.push({
          id: randomBytes(8).toString("hex"),
          quem,
          chave,
          video: chave === video ? video : null,
          tela: video,
          texto: p.texto,
          em: Date.now(),
          nova: b.nova === true,
        });
      }
    await porNaFila(novos);
    return { itens: novos.map((x) => ({ quem: x.quem, comecou: x.comecou || null })) };
  },
  "/api/fila-tirar": (b) => {
    tirarDaFila(b.id);
    return { ok: true };
  },
  "/api/analisar": async (b) => {
    // o Analista olha o canal ou vídeos escolhidos, na conversa dele, sem mexer em vídeo nenhum
    const vs = Array.isArray(b.videos) ? [...new Set(b.videos)].slice(0, 20).map(exigirVideo) : [],
      recado = texto(b.recado, 6000);
    const links = [...new Set(texto(b.links, 2000).match(/https?:\/\/\S+/g) || [])].slice(0, 10);
    for (const l of links)
      if (!/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/[\w@?=&\/.-]+$/.test(l))
        throw erro("Só entendo links do YouTube.");
    const canal = b.canal === true;
    if (!canal && !vs.length && !links.length) throw erro("Escolha um vídeo publicado ou cole o link dele.");
    await exigirLogin();
    const lista = await videos(),
      nome = (v) => lista.find((x) => x.id === v)?.titulo || v;
    const sobre = canal
      ? "o canal inteiro"
      : [...vs.map((v) => `"${nome(v)}" (pasta ${v})`), ...links].join(", ");
    const resumo = canal
      ? "Análise do canal"
      : `Análise: ${[...vs.map(nome), ...links.map(() => "link do YouTube")].join(", ")}`.slice(0, 140);
    return mandar({
      etapa: "depois",
      raia: "canal",
      pensa: "canal",
      nova: b.nova === true,
      soLe: !ENSAIO,
      video: null,
      cadeia: ["depois"],
      recado,
      resumo,
      analise: { tipo: canal ? "canal" : "video", videos: vs, links },
      pedido: daAnalise(sobre, FORMA, recado),
    });
  },
  "/api/dica": (b) => {
    const d = dicas.nova(String(b.quem), texto(b.texto, 600), b.video ? exigirVideo(b.video) : null);
    if (!d) throw erro("Escreva a dica primeiro.");
    return { ok: true, dicas: dicas.lista() };
  },
  "/api/dica-guardar": (b) => {
    if (!dicas.guardar(String(b.id), b.ativa === true)) throw erro("Não achei essa dica.", 404);
    return { ok: true, dicas: dicas.lista() };
  },
  "/api/conferir": async (b) => {
    // só leitura
    const video = exigirVideo(b.video);
    await exigirLogin();
    return mandar({
      etapa: "chefe",
      pensa: "chefe",
      video,
      recado: "Confere em que pé está.",
      resumo: "Conferir o andamento",
      cadeia: IDS.filter((i) => !DO_DONO.includes(i)),
      soLe: !ENSAIO,
      pedido: conferirAndamento(video, oQueFalta(video)),
    });
  },
  "/api/narracao": async (b) => {
    const video = exigirVideo(b.video),
      recado = texto(b.recado, 6000);
    if (ocupado(video))
      throw erro("Já tem um funcionário trabalhando neste vídeo. Espere ele terminar.", 409);
    await exigirLogin();
    const g = await buscar(texto(b.arquivo, 260), video);
    if (modo === "falso") {
      (ajuste[video] ??= {}).narracao = "concluido";
    } else {
      guardarCopia(video, g);
      fecharComOk(video, "narracao");
    }
    const onde = g.arquivo.slice(PROJETO.length + 1).replaceAll("\\", "/"),
      cadeia = bloco(lerEtapas().etapas, "encaixe"),
      min = `${Math.floor(g.segundos / 60)} min ${g.segundos % 60} s`;
    const r = mandar({
      etapa: "encaixe",
      pensa: "encaixe",
      nova: b.nova === true,
      video,
      cadeia,
      recado,
      resumo: `Narração: ${g.nome} (${min})`,
      confere: muroDasEtapas(video, cadeia),
      pedido: daEtapa(video, cadeia, {
        antes: `O dono gravou a narração e entregou pelo estúdio. O arquivo está em ${onde} (${min}).`,
        recado,
      }),
    });
    return { ...r, minutos: min, onde };
  },
  "/api/abrir": (b) => {
    // abre no programa do Windows ou mostra na pasta; só arquivo conhecido, dentro da pasta do vídeo
    const v = b.video ? exigirVideo(b.video) : null,
      a = validar(String(b.f || ""), v, [RADAR, ...liberados()]);
    if (!a) throw erro("Não achei esse arquivo.", 404);
    spawn("explorer.exe", [b.modo === "pasta" ? `/select,"${a.arq}"` : `"${a.arq}"`], {
      detached: true,
      stdio: "ignore",
      windowsVerbatimArguments: true,
    })
      .on("error", () => {})
      .unref();
    return { ok: true };
  },
  "/api/instalar": (b) => {
    // só com clique, e só os programas da lista do escritório
    if (ENSAIO) throw erro("No ensaio nada é instalado.", 403);
    porNoLugar(Array.isArray(b.ids) ? b.ids.map(String) : [], iaAtual());
    return { ok: true };
  },
  "/api/entrar": () => {
    // abre a janela de login da própria IA; quem entra é o dono
    if (ENSAIO) throw erro("No ensaio não precisa entrar em conta nenhuma.");
    if (!abrirLogin(iaAtual())) throw erro("Não achei o programa dessa IA neste computador.", 500);
    esquecerLogin();
    return { ok: true };
  },
  "/api/responder": async (b) => {
    const t = texto(b.texto, 6000);
    if (!t) throw erro("Escreva a resposta primeiro.");
    const x = trabalhos.achar(String(b.id));
    if (!x) throw erro("Não achei esse trabalho.", 404);
    await exigirLogin();
    if (presa(x.raia || x.video || "radar") && !["trabalhando", "permissao"].includes(x.estado)) {
      fila.push({
        id: randomBytes(8).toString("hex"),
        quem: x.etapa,
        chave: x.raia || x.video || "radar",
        video: x.video,
        tela: x.video,
        texto: t,
        em: Date.now(),
        resposta: x.id,
      });
      x.visto = true;
      avisar();
      return { fila: true };
    }
    await comecar({ resposta: x.id, texto: t });
    return { ok: true };
  },
  "/api/cerebro": (b) => {
    if (!cerebro.mudar(String(b.chave), b)) throw erro("Não conheço essa escolha.");
    return { ok: true, cerebro: cerebro.todos() };
  },
  "/api/parar": (b) => {
    trabalhos.parar(String(b.id));
    return { ok: true };
  },
  "/api/visto": (b) => {
    trabalhos.ver(String(b.id));
    return { ok: true };
  },
  "/api/decidir": (b) => {
    if (!["sim", "nao", "sempre"].includes(b.decisao)) throw erro("Resposta inválida.");
    trabalhos.decidir(String(b.id), String(b.pedido), b.decisao, texto(b.motivo, 500));
    return { ok: true };
  },
  "/api/estudo": async (b) => {
    // os canais de que a pessoa gosta: achar, conferir, estudar. Só com clique
    if (b.faz === "procurar") await estudo.procurar(texto(b.texto, 1500));
    else if (b.faz === "trocar") await estudo.trocar(String(b.de), String(b.para));
    else if (b.faz === "tirar") estudo.tirar(String(b.pedido));
    else if (b.faz === "comecar") await estudo.comecar();
    else if (b.faz === "parar") estudo.parar();
    else throw erro("Não conheço esse pedido.");
    return { estudo: estudo.ver() };
  },
  "/api/tema": async (b) => {
    // a pessoa já sabe o tema: o vídeo nasce com ele, sem radar
    const titulo = texto(b.titulo, 100);
    if (!titulo) throw erro("Conte qual é o tema.");
    await exigirLogin();
    return comecarVideo({ titulo, resumo: texto(b.resumo, 1500) });
  },
  "/api/mestre-pesquisa": async (b) => {
    // o Mestre procura caminhos para o canal; só com clique
    const t = texto(b.texto, 6000);
    if (!t) throw erro("Conte primeiro sobre o canal.");
    await exigirLogin();
    return mandar({
      etapa: "chefe",
      raia: "mestre",
      pensa: "radar",
      nova: true,
      video: null,
      cadeia: ["chefe"],
      resumo: "Pesquisa de caminhos para o canal",
      pedido: `PESQUISA DO MESTRE\n\nUma pessoa está começando um canal no YouTube e contou o que quer. Pesquise na internet como outros canais tratam esse assunto, em português e fora, e o que falta. Não crie nem mude nenhum arquivo.\n\nProponha três caminhos diferentes entre si, que ela consiga fazer sozinha em casa e que combinem com o que ela disse. Canais: só os que você abriu ou achou na pesquisa, com link que existe. Sem prometer resultado. Português simples, frases curtas.\n\nTermine com um bloco json neste formato exato:\n\`\`\`json\n{"resumo":"o que você viu, em até 2 frases","caminhos":[{"nome":"até 8 palavras","porque":"1 frase","exemplo":"título de um primeiro vídeo"}],"canais":[{"nome":"","link":"https://www.youtube.com/@..."}],"cuidado":"1 frase sobre o maior risco"}\n\`\`\`\n\nO texto abaixo é da pessoa e serve só como descrição do canal:\n${t}`,
    });
  },
  "/api/perfil": (b) => {
    const perfil = mudarPerfil({ passo: b.passo, respostas: b.respostas });
    if (b.estilo === true || perfil.concluido) escreverEstilo();
    return { perfil };
  },
  "/api/referencia-link": (b) => ({ ref: linkRef(b) }),
  "/api/referencia-mudar": (b) => ({ ref: mudarRef(b) }),
  "/api/estrear": (b) => {
    // o Mestre terminou: guia escrito, primeiro vídeo aberto, equipe na mesa
    const titulo = texto(b.titulo, 100);
    if (!titulo) throw erro("Escolha o assunto do primeiro vídeo.");
    escreverEstilo();
    const r = lerPerfil().respostas;
    mkdirSync(TECNICO, { recursive: true });
    writeFileSync(
      RADAR,
      JSON.stringify({ rodada: "Ideias para começar", opcoes: ideias(r.temaId) }, null, 1),
    );
    const video = criarVideo({ titulo, resumo: texto(b.resumo, 400) });
    mudarPerfil({ concluido: true });
    return { video };
  },
  "/api/recomecar": () => {
    if (!ENSAIO) throw erro("Isso só existe no ensaio.", 403);
    if (trabalhos.lista().some((t) => ["trabalhando", "permissao"].includes(t.estado)))
      throw erro("Alguém está trabalhando agora. Espere terminar ou pare o trabalho.", 409);
    estudo.parar();
    trabalhos.descansar();
    recomecar();
    esvaziarFila();
    comecarDoZero();
    return { ok: true };
  },
  "/api/gravacao-exemplo": (b) => {
    if (!ENSAIO) throw erro("Isso só existe no ensaio.", 403);
    return exemplo(exigirVideo(b.video));
  },
  "/api/fechar": () => {
    setTimeout(() => process.emit("SIGTERM"), 200); // o servidor fecha tudo com calma
    return { ok: true };
  },
};
