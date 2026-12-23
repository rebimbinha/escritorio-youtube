// O escritório: servidor local. Uso: node escritorio/servidor.mjs [--abrir] [--ensaio] [--porta N]
//   --ensaio  a equipe finge que trabalha e nada é gasto
// pedidos que trazem um arquivo no corpo (som, imagem, vídeo) em vez de JSON
import { extname, join, normalize, sep } from "node:path";
import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { spawn } from "node:child_process";
import { transcrever } from "./lib/voz.mjs";
import { SEGURANCA, TIPOS, bruto, corpo, igual, json, mandarArquivo } from "./lib/web.mjs";
import { ABRIR, DADOS, ENSAIO, PORTA, SENHA, TMP, URL_, modo } from "./lib/config.mjs";
import { arquivoRef, lerPerfil, lerRefs, receberRef } from "./lib/perfil.mjs";
import {
  analises,
  cerebro,
  dicas,
  estudo,
  exigirVideo,
  iaAtual,
  ias,
  login,
  ouvir,
  resumoTrabalhos,
  soltarOuvintes,
  trabalhos,
  videos,
} from "./lib/escritorio.mjs";
import { gravacoes, receber } from "./lib/narracao.mjs";
import { ESTUDIO, IDS, NOME_CANAL, RADAR, erro, ler, lerEtapas } from "./lib/base.mjs";
import { bloco } from "./lib/fluxo.mjs";
import { resumoFila } from "./lib/fila.mjs";
import { doVideo, validar } from "./lib/entrega.mjs";
import { TREINO, ideias } from "./lib/ideias.mjs";
import { conferir } from "./lib/ferramentas.mjs";
import { lerRadar } from "./lib/radar.mjs";
import { acervo, liberados, procurar } from "./lib/acervo.mjs";
import { ACOES } from "./lib/acoes.mjs";
const ARQUIVOS = {
  "/api/ouvir": async (req) => ({
    texto: await transcrever(
      await bruto(req, 12e6),
      TMP,
      String(lerPerfil().respostas.nome || "").slice(0, 60),
    ),
  }),
  "/api/referencia": async (req, q) => ({ ref: await receberRef(req, q.get("tipo"), q.get("nome")) }),
  "/api/estudo-video": (req, q) => estudo.receber(req, String(q.get("canal"))),
  "/api/gravacao": (req, q) => receber(req, exigirVideo(q.get("video")), q.get("nome")),
  "/api/capa-exemplo": async (req, q) => {
    const n = Number(q.get("n"));
    if (!ENSAIO || ![1, 2, 3].includes(n)) throw erro("Isso só existe no ensaio.", 403);
    const imagem = await bruto(req, 6e6),
      pasta = join(DADOS, "capas");
    if (imagem.subarray(1, 4).toString() !== "PNG") throw erro("Não é uma imagem.");
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, `capa-${n}.png`), imagem);
    return { ok: true };
  },
};

// o que a página pode ler
async function estadoGeral() {
  const e = lerEtapas(),
    blocos = (estados) => Object.fromEntries(IDS.map((i) => [i, bloco(e.etapas, i, estados)]));
  return {
    ...e,
    blocos: blocos(),
    videos: (await videos()).map((v) => ({ ...v, projeto: null, blocos: blocos(v.etapas) })),
    trabalhos: resumoTrabalhos(),
    fila: resumoFila(),
    estudo: estudo.ver(),
    cerebro: cerebro.todos(),
    conversas: cerebro.resumo(),
    dicas: dicas.lista(),
    modo,
    pasta: NOME_CANAL,
    perfil: lerPerfil(),
    login: await login(),
  };
}
const LEITURAS = {
  "/api/estado": estadoGeral,
  "/api/gravacoes": (q) => ({ arquivos: gravacoes(exigirVideo(q.get("video"))) }),
  "/api/entrega": (q) => {
    const v = exigirVideo(q.get("video")),
      e = lerEtapas().etapas.find((x) => x.id === q.get("etapa"));
    return { itens: e ? doVideo(v, e.entrega).map(({ arq, ...x }) => x) : [] };
  },
  "/api/perfil": () => ({ perfil: lerPerfil(), refs: lerRefs().filter((r) => !r.fora), ensaio: ENSAIO }),
  "/api/ideias": (q) => ({ treino: TREINO, ideias: ideias(q.get("tema")) }),
  "/api/ferramentas": async (q) => ({
    itens: conferir(ENSAIO, iaAtual()),
    login: await login(q.get("conta") === "de-novo"),
  }),
  "/api/ias": () => ias(),
  "/api/radar": () => lerRadar(),
  "/api/canal": async () => {
    await videos();
    return { analises: analises.lista(), numeros: null };
  },
  "/api/acervo": async (q) => {
    const d = acervo(await videos()),
      busca = q.get("q");
    return busca ? { achados: procurar(d, busca.slice(0, 80)) } : d;
  },
  "/api/diario": () => trabalhos.diario(),
};
// arquivos que a página mostra: cada um só sai se for conhecido do escritório
const VER = {
  "/api/arquivo": (q) => {
    const v = q.get("video");
    return validar(q.get("f") || "", v ? exigirVideo(v) : null, [RADAR, ...liberados()]);
  },
  "/api/referencia-ver": (q) => arquivoRef(q.get("id")),
  "/api/estudo-imagem": (q) => estudo.imagem(q.get("c"), q.get("v")),
};
const rota = (tabela, caminho) => (Object.hasOwn(tabela, caminho) ? tabela[caminho] : null);

async function gravar(req, res, u) {
  const deArquivo = rota(ARQUIVOS, u.pathname);
  if (!deArquivo && !/^application\/json\b/.test(req.headers["content-type"] || ""))
    throw erro("Pedido inválido.", 415);
  if (u.pathname === "/interno/permissao") {
    // vem da ponte da IA, nunca do navegador: vale a chave daquele trabalho
    if (req.headers.origin) throw erro("Não.", 403);
    const b = await corpo(req, 20e6),
      resposta = trabalhos.pedirPermissao(
        String(req.headers["x-estudio-trabalho"] || ""),
        String(b.ferramenta),
        b.entrada || {},
      );
    if (!resposta) throw erro("Trabalho desconhecido.", 403);
    return json(res, await resposta);
  }
  if (req.headers.origin !== URL_ || !igual(req.headers["x-estudio"], SENHA))
    throw erro("Pedido de fora do jogo.", 403);
  if (deArquivo) return json(res, await deArquivo(req, u.searchParams));
  const acao = rota(ACOES, u.pathname);
  if (!acao) throw erro("Não existe.", 404);
  json(res, await acao(await corpo(req, 50e3)));
}
async function mostrar(req, res, u) {
  const daqui = (req.headers["sec-fetch-site"] ?? "same-origin") === "same-origin";
  if (!daqui || !igual(req.headers["x-estudio"] || u.searchParams.get("s"), SENHA))
    throw erro("Pedido de fora do jogo.", 403);
  if (u.pathname === "/api/eventos") return ouvir(res);
  const ver = rota(VER, u.pathname);
  if (ver) {
    const a = ver(u.searchParams);
    if (!a) throw erro("Não achei esse arquivo.", 404);
    return mandarArquivo(req, res, a);
  }
  const leitura = rota(LEITURAS, u.pathname);
  if (!leitura) throw erro("Não existe.", 404);
  json(res, await leitura(u.searchParams));
}
function pagina(req, res, u) {
  if (u.pathname === "/") {
    if (req.headers["sec-fetch-site"] === "cross-site" && req.headers["sec-fetch-dest"] !== "document")
      throw erro("Não.", 403);
    res.writeHead(200, { ...SEGURANCA, "Content-Type": TIPOS[".html"] });
    return res.end(ler(join(ESTUDIO, "publico", "index.html")).replace("{{SENHA}}", SENHA));
  }
  const daArte = u.pathname.startsWith("/assets/"),
    base = join(ESTUDIO, daArte ? "assets" : "publico"),
    f = normalize(join(daArte ? ESTUDIO : base, decodeURIComponent(u.pathname))),
    tipo = TIPOS[extname(f)];
  if (!f.startsWith(base + sep) || !tipo || !statSync(f, { throwIfNoEntry: false })?.isFile())
    throw erro("Não existe.", 404);
  // a arte quase nunca muda: o navegador guarda por uma hora e o escritório abre mais rápido
  res.writeHead(200, {
    ...SEGURANCA,
    "Content-Type": tipo,
    ...(daArte ? { "Cache-Control": "private, max-age=3600" } : {}),
  });
  createReadStream(f).pipe(res);
}

const servidor = http.createServer(async (req, res) => {
  try {
    // só o próprio computador, pelo endereço certo (barra sites que tentem se passar pelo jogo)
    if (req.headers.host !== `127.0.0.1:${PORTA}`) throw erro("Endereço errado.", 403);
    const u = new URL(req.url, URL_);
    if (req.method === "POST") await gravar(req, res, u);
    else if (req.method !== "GET") throw erro("Não.", 405);
    else if (u.pathname.startsWith("/api/")) await mostrar(req, res, u);
    else pagina(req, res, u);
  } catch (e) {
    if (!e.codigo) console.error(e);
    if (!res.headersSent)
      json(res, { erro: e.codigo ? e.message : "Algo deu errado por aqui. Tente de novo." }, e.codigo || 500);
  }
});
servidor.requestTimeout = 0; // pedido de permissão espera o dono o tempo que for
const abrir = () => {
  if (ABRIR) spawn("explorer.exe", [URL_], { detached: true, stdio: "ignore" }).unref();
};
let saindo = false;
function sair() {
  if (saindo) return;
  saindo = true;
  estudo.parar();
  trabalhos.encerrarTudo();
  soltarOuvintes();
  servidor.close();
  setTimeout(() => process.exit(0), 400);
}
servidor.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.log("O escritório já está aberto. Abrindo a página.");
    abrir();
    setTimeout(() => process.exit(0), 800);
  } else throw e;
});
servidor.listen(PORTA, "127.0.0.1", () => {
  console.log(
    `Escritório aberto em ${URL_}${modo === "claude" ? "" : "  (ensaio: nada é gasto)"}\nPara fechar, use o botão "Fechar o escritório", no menu Mais, ou feche esta janela.`,
  );
  abrir();
});
for (const s of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(s, sair);
