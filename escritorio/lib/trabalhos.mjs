// Inicia, acompanha e para os trabalhos da IA. Um por vídeo; o radar anda à parte.
import { spawn, execFile } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { ESTUDIO, IDS, NOME_CANAL, PROJETO, RADAR, TECNICO, erro, ler, lerJson } from "./base.mjs";
import { chaveDoComando, ehEdicaoDoVideo, explicar, passo, proibido } from "./permissao.mjs";
import { lerComando, lerMarcas, semMarcas } from "./fluxo.mjs";
import { juntar } from "./entrega.mjs";
import { separar } from "./analises.mjs";
import { IAS, iaValida } from "./ias.mjs";
import { deVolta } from "./pedidos.mjs";

const AVISO = [
  "Este trabalho foi iniciado pelo estúdio, um painel local em forma de escritório. O dono do canal pediu por lá em vez de pedir no chat, mas o jeito de trabalhar é o mesmo: as regras estão em AGENTS.md. Ele não vê a conversa: lê a sua última mensagem, os recados entre etapas e os pedidos de permissão.",
  "Fale em português simples, sem jargão. Nunca publique, nunca renderize o vídeo final e nunca apague arquivos.",
  "O pedido diz quais etapas fazer. Faça todas, na ordem, uma atrás da outra, sem perguntar se pode seguir, e pare no fim delas. Só pare antes se precisar mesmo de uma decisão dele; aí termine com uma pergunta clara.",
  "No estúdio cada etapa é de um funcionário diferente, e um passa o trabalho para o outro. Ao começar CADA etapa, escreva uma linha sozinha: [ESTUDIO: etapa <id> | <recado curto de quem terminou para quem vai pegar: o que ficou pronto e no que prestar atenção>]. Na primeira etapa, o recado diz o que você vai fazer.",
  "Ao TERMINAR cada etapa, antes de passar adiante, escreva também uma linha sozinha: [ESTUDIO: fez <id> | <coisa pronta>; <outra>; <outra>]. De 2 a 5 frases curtas na primeira pessoa, no passado, com coisas concretas e número quando houver (ex.: Baixei 9 clipes; Deixei 3 trechos sem imagem, porque não achei fonte boa). É o relatório que o dono lê de cada funcionário.",
  "O dono confere pelo estúdio, vendo. Na última mensagem conte em poucas linhas o que foi feito, o que mudou, o que você conferiu, o que não conferiu e o que ele precisa olhar ou decidir. Depois ponha uma linha por arquivo que vale abrir, o mais importante primeiro: [ESTUDIO: ver <caminho a partir da raiz do projeto> | <o que ele vai ver ali>]. Inclua de 3 a 8 imagens que mostrem o resultado (folha de quadros, print, capa, quadro do vídeo), se a etapa tiver algo visual, e os arquivos de texto ou projeto que ele deve abrir. Só arquivos que existem nas pastas deste vídeo.",
  "Termine com uma linha sozinha: [ESTUDIO: pronto] se acabou e nada depende dele, ou [ESTUDIO: precisa do dono] se falta resposta, escolha ou aprovação dele.",
].join(" ");
const SEM_PERGUNTA =
  "Você está numa área protegida e não há como pedir permissão durante o trabalho. Se algo for barrado, não tente contornar: siga com o resto e diga no fim o que ficou faltando.";
const VIVOS = ["trabalhando", "permissao"];

export function criarTrabalhos({
  modo,
  ias = IAS,
  qualIA = () => "claude",
  pastaDados,
  porta,
  avisar,
  idsDeVideo,
  cerebro,
  nomeDoVideo = (v) => v,
  aoMudarEtapa = () => {},
  aoAnalisar = () => null,
}) {
  mkdirSync(pastaDados, { recursive: true });
  const arq = join(pastaDados, "trabalhos.json"),
    diario = join(pastaDados, "diario.jsonl");
  const prontos = new Map(); // id -> o que fazer quando a entrega passa
  const muros = new Map(); // id -> função que diz o que falta no trabalho entregue
  const processos = new Map(); // só o que ESTE servidor iniciou: id -> { filho, chave, pedidos }
  let lista = lerJson(arq) || [];
  for (const t of lista)
    if (VIVOS.includes(t.estado)) {
      t.estado = "parado";
      t.pedidos = [];
      t.fala = "O estúdio foi fechado no meio deste trabalho.";
    }

  // o bastão: quem está com o trabalho agora
  function mudarEtapa(t, id, recado = "") {
    if (!IDS.includes(id) || !t.cadeia.includes(id)) return;
    const de = t.etapa,
      volta = de !== "chefe" && t.cadeia.indexOf(id) < t.cadeia.indexOf(de);
    if (volta) return;
    if (de === id) {
      const b = t.bastoes.at(-1);
      if (recado && b?.para === id && !b.recado) b.recado = recado;
      else if (recado && !t.bastoes.length && !t.abertura) t.abertura = recado;
      return;
    }
    fecharRelato(t);
    t.bastoes.push({ de, para: id, recado, em: Date.now() });
    t.etapa = id;
    relatoDe(t);
    aoMudarEtapa(t, de, id);
    anotar(t, `recebeu o trabalho${recado ? ": " + recado : ""}`);
  }
  // o relatório de cada funcionário: quando pegou, quando largou, o que diz que fez e o que mudou mesmo na pasta
  function relatoDe(t, id = t.etapa) {
    t.relatos ??= [];
    let r = t.relatos.findLast((x) => x.etapa === id);
    if (!r) t.relatos.push((r = { etapa: id, ini: Date.now(), fim: null, fez: [], arquivos: [] }));
    return r;
  }
  function fecharRelato(t) {
    const r = relatoDe(t);
    r.fim = Date.now();
    if (t.video)
      r.arquivos = juntar(t.video, r.ini)
        .slice(0, 12)
        .map(({ arq, ...x }) => x);
  }
  function olharTexto(t, texto) {
    const m = lerMarcas(texto);
    for (const f of m.fez || []) if (t.cadeia.includes(f.id)) relatoDe(t, f.id).fez = f.itens;
    if (m.etapa) mudarEtapa(t, m.etapa.id, m.etapa.recado);
    if (m.ver.length) t.apontados = m.ver.slice(0, 24); // os da última mensagem; sem nenhum novo, valem os de antes
  }
  function olharComando(t, cmd) {
    const c = lerComando(cmd);
    if (!c) return;
    if (!t.video && c.video && idsDeVideo().includes(c.video)) t.video = c.video; // pauta escolhida: a pasta nasceu agora
    if (t.video && c.video && c.video !== t.video) return;
    if (!c.fecha) mudarEtapa(t, c.etapa);
  }

  let timer = null;
  const salvar = () => {
    writeFileSync(arq, JSON.stringify(lista, null, 1));
  };
  let parou = false;
  const mudou = () => {
    if (parou) return;
    avisar();
    timer ??= setTimeout(() => {
      timer = null;
      salvar();
    }, 400);
  };
  const anotar = (t, o) =>
    appendFileSync(
      diario,
      JSON.stringify({
        quando: new Date().toISOString(),
        trabalho: t.id,
        etapa: t.etapa,
        video: t.video,
        o_que: o,
      }) + "\n",
    );
  const vivoEm = (chave) =>
    lista.find((t) => (t.raia || t.video || "radar") === chave && VIVOS.includes(t.estado));

  // no ensaio, quem atende é o executor falso, com os mesmos argumentos do Claude Code
  function quemAtende(t) {
    if (modo === "falso") return [ias.claude, [process.execPath, [join(ESTUDIO, "executor-falso.mjs")]]];
    const ia = ias[t.ia] || ias.claude,
      programa = ia.achar();
    if (!programa) throw erro(`Não achei o ${ia.nome} neste computador.`, 500);
    return [ia, programa];
  }

  function rodar(t, pedido, porEntrada, noFim) {
    const [ia, [exe, antes]] = quemAtende(t),
      chave = randomBytes(24).toString("hex"),
      soLe = t.raia === "mestre" || t.soLe,
      vazia = join(pastaDados, "vazia");
    mkdirSync(vazia, { recursive: true });
    const { args, cwd, entrada } = ia.comando({
      pedido,
      porEntrada,
      soLe,
      vazia,
      aviso: ia.pergunta ? AVISO : `${AVISO} ${SEM_PERGUNTA}`,
      sessao: t.sessao,
      cerebro: t.cerebro,
      pasta: t.video && !soLe ? join(TECNICO, t.video) : PROJETO,
      internet: t.cadeia.includes("inserts"), // só o Caçador baixa imagens
      titulo:
        `Estúdio: ${t.video ? nomeDoVideo(t.video) : t.raia === "canal" ? "análises do canal" : "pauta"}`
          .replace(/[^\p{L}\p{N} :,.?!-]/gu, "")
          .slice(0, 80),
      ponte: {
        type: "stdio",
        command: process.execPath,
        args: [join(ESTUDIO, "lib", "permissao-mcp.mjs")],
        env: { ESTUDIO_PORTA: "${ESTUDIO_PORTA}", ESTUDIO_CHAVE: "${ESTUDIO_CHAVE}" },
      },
    });
    const env = { ...process.env, ESTUDIO_CANAL: NOME_CANAL };
    if (ia.pergunta) Object.assign(env, { ESTUDIO_PORTA: String(porta), ESTUDIO_CHAVE: chave });
    delete env.NODE_OPTIONS;
    for (const k of Object.keys(env)) if (/^(CLAUDECODE|CLAUDE_CODE_|CLAUDE_AGENT_)/.test(k)) delete env[k]; // não herdar de outra sessão
    const filho = spawn(exe, [...antes, ...args], {
      cwd,
      env,
      shell: false,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    const p = { filho, chave, pedidos: new Map(), erros: "", pedido, noFim: noFim ? [noFim] : [] };
    processos.set(t.id, p);
    Object.assign(t, {
      estado: "trabalhando",
      fala: "Começando…",
      inicio: Date.now(),
      fim: null,
      pedidos: [],
      resultado: null,
      pede: null,
      falhou: false,
      problema: null,
    });
    filho.stdin.on("error", () => {});
    filho.stdin.end(entrada);
    const traduz = ia.tradutor();
    createInterface({ input: filho.stdout }).on("line", (l) => {
      try {
        for (const e of traduz(JSON.parse(l))) evento(t, e);
      } catch {
        /* linha que não é do formato */
      }
    });
    filho.stderr.on("data", (d) => {
      p.erros = (p.erros + d).slice(-2000);
    });
    filho.on("error", (e) => {
      p.erros += e.message;
      acabou(t, p, -1);
    });
    filho.on("close", (c) => acabou(t, p, c));
    mudou();
  }

  function evento(t, e) {
    if (e.type === "system" && e.subtype === "init" && e.session_id) {
      t.sessao = e.session_id;
    }
    const u = e.type === "assistant" && !e.parent_tool_use_id && e.message?.usage;
    if (u)
      t.tamanho =
        (u.input_tokens || 0) +
        (u.cache_read_input_tokens || 0) +
        (u.cache_creation_input_tokens || 0) +
        (u.output_tokens || 0);
    if (e.type === "assistant")
      for (const b of e.message?.content || []) {
        if (b.type === "tool_use" && ["Bash", "PowerShell"].includes(b.name) && !e.parent_tool_use_id)
          olharComando(t, b.input?.command);
        if (b.type === "text" && !e.parent_tool_use_id) olharTexto(t, b.text);
        if (b.type === "tool_use" && ["Read", "WebFetch"].includes(b.name))
          (t.abertos ??= []).push(String(b.input?.file_path || b.input?.url || "").replaceAll("\\", "/"));
        if (b.type === "tool_use" && b.name !== "mcp__estudio__perguntar_ao_dono")
          dizer(t, passo(b.name, b.input));
        if (b.type === "text" && b.text?.trim() && !e.parent_tool_use_id)
          dizer(t, semMarcas(b.text).slice(0, 220));
      }
    if (e.type === "result") {
      t.resultado = String(e.result || (e.errors || []).join("\n") || "");
      t.falhou = e.is_error === true || (e.subtype && e.subtype !== "success");
      t.negados = (e.permission_denials || []).length;
      const g = Object.values(e.modelUsage || {}).reduce(
        (s, m) => ({
          novo: s.novo + (m.inputTokens || 0) + (m.cacheCreationInputTokens || 0),
          relido: s.relido + (m.cacheReadInputTokens || 0),
          escrito: s.escrito + (m.outputTokens || 0),
        }),
        { novo: 0, relido: 0, escrito: 0 },
      ); // conta também os ajudantes
      if (g.novo + g.relido)
        t.gasto = {
          novo: (t.gasto?.novo || 0) + g.novo,
          relido: (t.gasto?.relido || 0) + g.relido,
          escrito: (t.gasto?.escrito || 0) + g.escrito,
        };
    }
    mudou();
  }
  function dizer(t, frase) {
    if (!frase) return;
    t.fala = frase;
    if (t.passos.at(-1)?.texto !== frase) t.passos.push({ em: Date.now(), etapa: t.etapa, texto: frase });
    if (t.passos.length > 80) t.passos.splice(0, t.passos.length - 80);
  }

  // o muro: o programa confere a entrega e, se faltar prova, devolve para a mesma conversa. Duas chances.
  function naoPassou(t) {
    const conta = modo === "falso" || (ias[t.ia] || ias.claude).provaAbertos, // nem toda IA diz o que abriu
      falta = muros.get(t.id)?.(t.resultado, conta ? t.abertos || [] : null, t) || [];
    if (!falta.length) return false;
    (t.voltou ??= []).push(falta.slice(0, 12));
    anotar(t, `conferência: faltou ${falta.length}`);
    if (t.voltou.length > 2 || !t.sessao) {
      t.falhou = true;
      t.resultado =
        "A entrega não passou na conferência, mesmo depois de refazer. Faltou:\n- " +
        falta.slice(0, 6).join("\n- ");
      return false;
    }
    dizer(t, "A conferência achou coisa faltando. Vou refazer essa parte.");
    const inicio = t.inicio;
    rodar(t, deVolta(falta, t.soLe), true);
    t.inicio = inicio;
    return true;
  }
  function acabou(t, p, codigo) {
    if (processos.get(t.id) !== p) return;
    processos.delete(t.id);
    for (const r of p.pedidos.values()) r({ behavior: "deny", message: "O trabalho foi encerrado." });
    if (
      t.antiga &&
      !p.parar &&
      /no (conversation|rollout) found|(session|conversation|thread) .*not found/i.test(
        (t.resultado || "") + p.erros,
      )
    ) {
      // a conversa antiga sumiu do computador: começa outra, uma vez só
      cerebro.esquecer(t.raia || t.video, comQuem(t));
      t.sessao = null;
      t.continua = t.antiga = false;
      try {
        return rodar(t, p.pedido, false);
      } catch {
        /* cai no erro comum */
      }
    }
    if (!p.parar && codigo === 0 && !t.falhou && t.resultado && naoPassou(t)) return;
    t.pedidos = [];
    t.fim = Date.now();
    t.visto = false;
    if (t.cerebro && !t.fechou && t.sessao && (t.tamanho || t.ia !== "claude"))
      cerebro.guardar(t.raia || t.video, comQuem(t), t.sessao, t.tamanho);
    for (const f of p.noFim) f();
    fecharRelato(t);
    if (p.parar) {
      t.estado = "parado";
      t.fala = "Parado por você.";
    } else if (codigo !== 0 || t.falhou || t.resultado === null) {
      t.estado = "erro";
      t.fala = "Deu problema.";
      t.resultado ||= p.erros.trim() || "A IA fechou sem dizer o motivo.";
      t.problema = motivo(t.resultado);
    } else {
      const m = lerMarcas(t.resultado),
        s = t.analise && separar(t.resultado);
      if (s?.analise) {
        t.resultado = s.texto;
        t.board = aoAnalisar(t, s.analise);
      }
      if (m.ver.length) t.apontados = m.ver;
      t.resultado = semMarcas(t.resultado);
      t.estado = m.fim || (/\?\s*$/.test(t.resultado) ? "pergunta" : "pronto");
      t.fala = t.estado === "pergunta" ? "Preciso da sua resposta." : "Terminei! Vem ver.";
    }
    if (["pronto", "pergunta"].includes(t.estado)) prontos.get(t.id)?.(t.resultado, t);
    muros.delete(t.id);
    prontos.delete(t.id);
    if (t.estado === "pronto" || t.estado === "pergunta")
      t.ver = juntar(t.video, t.primeiro, t.apontados, [RADAR]);
    if (t.estado === "pronto" && t.fechando && t.etapa === t.fechando) t.visto = true; // só fechou o que o dono acabou de aprovar: a vez já é da próxima etapa
    if (t.estado === "pronto" || t.estado === "pergunta") aoMudarEtapa(t, t.etapa, null);
    anotar(
      t,
      { pronto: "terminou", pergunta: "parou para perguntar", parado: "foi parado", erro: "deu problema" }[
        t.estado
      ],
    );
    mudou();
  }

  return {
    lista: () => lista,
    rodando: () => processos.size,
    ocupado: (chave) => !!vivoEm(chave),
    ultimo: (chave) => lista.find((t) => (t.raia || t.video || "radar") === chave),
    iniciar({
      etapa,
      video,
      pedido,
      resumo,
      cadeia,
      recado,
      fechando,
      pensa,
      nova,
      raia,
      analise,
      guarda,
      confere,
      aoPassar,
      soLe,
    }) {
      const chave = raia || video || "radar",
        outro = vivoEm(chave);
      if (outro)
        throw erro(
          raia === "mestre"
            ? "Já estou pesquisando. Um instante."
            : raia
              ? "O analista já está fazendo uma análise. É uma por vez."
              : video
                ? "Já tem alguém trabalhando neste vídeo. É uma pessoa por vez."
                : "A pauteira já está procurando. É um pedido por vez.",
          409,
        );
      for (const v of lista)
        if (
          (v.raia || v.video || null) === (raia || video || null) &&
          !VIVOS.includes(v.estado) &&
          !(guarda && v.estado === "pergunta" && v.etapa !== etapa)
        )
          v.visto = true; // o novo toma o lugar dos avisos antigos, menos do que ainda espera resposta
      const t = {
        id: randomUUID(),
        etapa,
        video: video || null,
        resumo: resumo || null,
        recado: recado || null,
        fechando: fechando || null,
        livre: etapa === "chefe",
        cadeia: cadeia || [etapa],
        bastoes: [],
        primeiro: Date.now(),
        passos: [],
        ver: [],
        sessao: null,
        cerebro: null,
        visto: false,
        teste: modo !== "claude",
        relatos: [],
        raia: raia || null,
        soLe: soLe === true,
        analise: analise || null,
        ia: modo === "falso" ? "claude" : iaValida(qualIA()),
      };
      relatoDe(t);
      if (pensa) {
        t.cerebro = cerebro.de(pensa);
        t.fechou = pensa === "fechar";
        if (!nova && !t.fechou) t.sessao = cerebro.conversa(raia || video, comQuem(t));
        t.continua = t.antiga = !!t.sessao;
      }
      if (confere) muros.set(t.id, confere);
      if (aoPassar) prontos.set(t.id, aoPassar);
      lista = [t, ...lista].slice(0, 200); // o novo na frente
      try {
        rodar(t, pedido, false);
      } catch (e) {
        lista = lista.filter((x) => x !== t);
        throw e;
      }
      anotar(t, resumo ? `começou: ${resumo}` : "começou");
      return t;
    },
    responder(id, texto, { diz = texto, noFim } = {}) {
      const t = lista.find((x) => x.id === id);
      if (!t || VIVOS.includes(t.estado)) throw erro("Este trabalho não está esperando resposta.", 409);
      if (!t.sessao) throw erro("Não dá para continuar esta conversa. Mande trabalhar de novo.", 409);
      if (vivoEm(t.raia || t.video || "radar"))
        throw erro("Já tem alguém trabalhando neste vídeo. É uma pessoa por vez.", 409);
      t.passos.push({ em: Date.now(), etapa: "dono", texto: "Você: " + diz.slice(0, 200) });
      t.visto = true;
      t.recado = diz;
      t.continua = true;
      t.antiga = false;
      rodar(t, texto, true, noFim);
      anotar(t, "você respondeu");
      return t;
    },
    achar: (id) => lista.find((x) => x.id === id),
    parar(id) {
      const p = processos.get(id),
        t = lista.find((x) => x.id === id);
      if (!p || !t) throw erro("Este trabalho já terminou.", 409);
      p.parar = true;
      t.fala = "Parando…";
      mudou();
      if (p.filho.exitCode !== null || !p.filho.pid) return;
      // encerra só a árvore do processo que este servidor iniciou
      if (process.platform === "win32")
        execFile("taskkill", ["/PID", String(p.filho.pid), "/T", "/F"], { windowsHide: true }, () => {});
      else p.filho.kill("SIGTERM");
    },
    ver(id) {
      const t = lista.find((x) => x.id === id);
      if (t && !VIVOS.includes(t.estado)) {
        t.visto = true;
        mudou();
      }
    },
    pedirPermissao(chave, ferramenta, entrada) {
      // chamado pela ponte; fica esperando o clique
      const par = [...processos].find(([, p]) => p.chave === chave);
      if (!par) return null;
      const [id, p] = par,
        t = lista.find((x) => x.id === id);
      const nao = proibido(ferramenta, entrada);
      if (nao) {
        dizer(t, "Barrado pelo estúdio: " + nao);
        anotar(t, `barrado: ${ferramenta}`);
        mudou();
        return Promise.resolve({ behavior: "deny", message: nao });
      }
      if (t.raia === "mestre" || t.soLe)
        return Promise.resolve({
          behavior: "deny",
          message: "Neste trabalho só vale ler e pesquisar.",
        });
      const doVideo = ehEdicaoDoVideo(ferramenta, entrada, t.video);
      const chaveCmd = chaveDoComando(ferramenta, entrada);
      if (chaveCmd && p.liberados?.has(chaveCmd.chave))
        return Promise.resolve({ behavior: "allow", updatedInput: entrada });
      if (doVideo && p.liberouEdicoes) return Promise.resolve({ behavior: "allow", updatedInput: entrada });
      const pid = randomUUID();
      t.pedidos.push({
        id: pid,
        ferramenta,
        doVideo,
        sempre: doVideo ? "Deixar mudar arquivos deste vídeo até o fim" : chaveCmd?.texto || null,
        chaveCmd: chaveCmd?.chave || null,
        ...explicar(ferramenta, entrada),
      });
      t.estado = "permissao";
      t.fala = "Posso? Preciso do seu ok.";
      mudou();
      return new Promise((ok) => p.pedidos.set(pid, ok)).then((r) => {
        t.pedidos = t.pedidos.filter((x) => x.id !== pid);
        if (!t.pedidos.length && t.estado === "permissao") t.estado = "trabalhando";
        mudou();
        return r.behavior === "allow" ? { behavior: "allow", updatedInput: entrada } : r;
      });
    },
    decidir(id, pid, decisao, motivo) {
      const p = processos.get(id),
        t = lista.find((x) => x.id === id),
        r = p?.pedidos.get(pid);
      if (!r) throw erro("Este pedido já foi respondido.", 409);
      const ped = t.pedidos.find((x) => x.id === pid);
      p.pedidos.delete(pid);
      if (decisao === "sempre" && ped.doVideo) p.liberouEdicoes = true;
      else if (decisao === "sempre" && ped.chaveCmd) (p.liberados ??= new Set()).add(ped.chaveCmd);
      const sim = decisao === "sim" || decisao === "sempre";
      anotar(t, `${sim ? "você deixou" : "você não deixou"}: ${ped.titulo}`);
      dizer(t, sim ? "Obrigado, seguindo." : "Tudo bem, sem isso.");
      r(
        sim
          ? { behavior: "allow" }
          : { behavior: "deny", message: "O dono não deixou." + (motivo ? " Ele disse: " + motivo : "") },
      );
    },
    diario: () =>
      (ler(diario) || "")
        .split("\n")
        .filter(Boolean)
        .slice(-300)
        .map((l) => {
          try {
            return JSON.parse(l);
          } catch {
            return null;
          }
        })
        .filter(Boolean)
        .reverse(),
    descansar() {
      parou = true;
      clearTimeout(timer);
      timer = null;
    }, // o ensaio vai recomeçar: não escreve mais nada
    encerrarTudo() {
      for (const id of [...processos.keys()]) this.parar(id);
      salvar();
    },
  };
}

// a conversa que continua é sempre com a mesma IA; no Claude Code, também com o mesmo modelo
const comQuem = (t) => (t.ia === "claude" ? t.cerebro.modelo : t.ia);

// erros que o dono resolve sozinho: a tela explica como
function motivo(t) {
  if (
    /auth(entication)? (login|required)|not (logged|signed) in|401 unauthorized|failed to authenticate|invalid api key|\/login|oauth token/i.test(
      t,
    )
  )
    return "login";
  if (/usage limit|limit reached|rate limit|out of .*usage|limit will reset/i.test(t)) return "limite";
  if (/overloaded|ENOTFOUND|ECONN|network|internet|\b5\d\d\b.*error/i.test(t)) return "internet";
  return null;
}
