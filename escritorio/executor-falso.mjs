// O ensaio: finge ser a IA, sem gastar nada. Só escreve arquivos de exemplo na pasta do vídeo do ensaio.
// Usa a mesma ponte de permissão do trabalho de verdade.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { randomUUID } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CANAL = process.env.ESTUDIO_CANAL || "ensaio";
const a = process.argv.slice(2),
  continua = a.includes("--resume");
let pedido = a[a.indexOf("-p") + 1];
const resposta = continua && pedido.startsWith("--");
if (resposta) {
  pedido = "";
  for await (const d of process.stdin) pedido += d;
}
const sessao = continua && !a.includes("--fork-session") ? a[a.indexOf("--resume") + 1] : randomUUID();
const manda = (o) => process.stdout.write(JSON.stringify({ session_id: sessao, ...o }) + "\n");
const espera = (ms) => new Promise((r) => setTimeout(r, ms * Number(process.env.ESTUDIO_RITMO || 1)));
const usa = async (name, input, ms = 1500) => {
  manda({ type: "assistant", message: { content: [{ type: "tool_use", id: randomUUID(), name, input }] } });
  await espera(ms);
};
const diz = async (text, ms = 900) => {
  manda({ type: "assistant", message: { content: [{ type: "text", text }] } });
  await espera(ms);
};
const fim = (t) => {
  manda({
    type: "result",
    subtype: "success",
    is_error: false,
    result: t + (/\[ESTUDIO: (pronto|precisa)/.test(t) ? "" : "\n[ESTUDIO: pronto]"),
    permission_denials: [],
  });
  process.exit(0);
};

const mcp = JSON.parse(a[a.indexOf("--mcp-config") + 1]).mcpServers.estudio;
const ponte = spawn(mcp.command, mcp.args, { env: process.env, stdio: ["pipe", "pipe", "inherit"] });
const esperas = new Map();
let n = 0;
createInterface({ input: ponte.stdout }).on("line", (l) => {
  const m = JSON.parse(l);
  esperas.get(m.id)?.(m);
});
const chama = (method, params) =>
  new Promise((ok) => {
    const id = ++n;
    esperas.set(id, ok);
    ponte.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
const permissao = async (tool_name, input) =>
  JSON.parse(
    (await chama("tools/call", { name: "perguntar_ao_dono", arguments: { tool_name, input } })).result
      .content[0].text,
  );

manda({ type: "system", subtype: "init" });
await chama("initialize", { protocolVersion: "2025-06-18" });
const json = (f) => {
  try {
    return JSON.parse(readFileSync(f, "utf8"));
  } catch {
    return null;
  }
};
if (resposta) {
  await usa("Read", { file_path: "roteiro.txt" });
  fim(
    `Entendi: "${pedido.trim().split("\n")[0].slice(0, 160)}".\n\nNo trabalho de verdade eu mudaria só isso e mostraria como ficou. [ESTUDIO: precisa do dono]`,
  );
}
await usa("Read", { file_path: `${CANAL}/estilo.md` });

if (/^PESQUISA DO MESTRE/.test(pedido)) {
  // só com o que a pessoa contou: o ensaio não entra na internet
  await usa("WebSearch", { query: "canais parecidos" }, 2200);
  const tema = (pedido.match(/^Assunto: (.+)$/m)?.[1] || "o seu assunto").slice(0, 80),
    t = tema.replace(/^./, (x) => x.toLowerCase());
  const j = {
    resumo: "No ensaio eu não olho a internet: estes três caminhos saíram só do que você contou.",
    caminhos: [
      {
        nome: "Uma história por vídeo",
        porque: `Cada vídeo conta um caso só, do começo ao fim, sobre ${t}.`,
        exemplo: `O que quase ninguém conta sobre ${t}`,
      },
      {
        nome: "Uma pergunta por vídeo",
        porque: "O título é uma dúvida de verdade e o vídeo responde.",
        exemplo: `Por que tanta gente se engana sobre ${t}?`,
      },
      {
        nome: "Eu testei para você",
        porque: "Você faz, erra, mostra e conta o que aprendeu.",
        exemplo: `Uma semana mergulhado em ${t}`,
      },
    ],
    canais: [],
    cuidado: "Escolha um caminho só para os três primeiros vídeos. Fica mais fácil comparar.",
  };
  fim(`Três caminhos na mesa.\n\n\`\`\`json\n${JSON.stringify(j)}\n\`\`\`\n[ESTUDIO: pronto]`);
}
if (/ANÁLISE ao analista/.test(pedido)) {
  await usa("Bash", { command: "x", description: "Lendo os números que você passou" });
  const j = {
    estudio_analise: 1,
    titulo: "Exemplo: muita gente vê a capa, pouca clica",
    resumo: "Os números abaixo são inventados, só para você ver como uma análise aparece aqui.",
    numeros: [
      { rotulo: "De cada 100 que viram a capa", valor: "3 clicaram", nota: "exemplo" },
      { rotulo: "Assistiram em média", valor: "1min40", nota: "exemplo" },
    ],
    graficos: [
      {
        titulo: "Quantos clicaram, a cada 100 (exemplo)",
        unidade: "",
        itens: [
          { nome: "Vídeo A", valor: 5 },
          { nome: "Vídeo B", valor: 3 },
          { nome: "Vídeo C", valor: 1 },
        ],
      },
    ],
    conclusoes: [
      {
        texto: "Capas com uma imagem grande chamaram mais.",
        prova: "No exemplo, o Vídeo A tem só um elemento na capa.",
        forca: "media",
      },
    ],
    fazer: [
      {
        texto: "Testar uma capa com uma coisa só, bem grande",
        etapa: "thumb",
        porque: "Foi o que funcionou no exemplo.",
      },
    ],
    faltou: ["O YouTube Studio só mostra esses números alguns dias depois de publicar."],
    fontes: ["Nenhuma: é ensaio."],
  };
  fim(`A análise de exemplo está pronta.\n\n\`\`\`json\n${JSON.stringify(j)}\n\`\`\`\n[ESTUDIO: pronto]`);
}
if (/^RADAR DE PAUTAS/.test(pedido)) {
  await usa("WebSearch", { query: "assuntos em alta" });
  fim("Deixei três ideias na mesa. Qual vira vídeo?\n[ESTUDIO: precisa do dono]");
}

const video = pedido.match(/\b(\d{4}-\d{2}-\d{2}_[a-z0-9-]+)/)?.[1],
  pasta = video && join(CANAL, "videos", video);
if (/CONFERIR O ANDAMENTO/.test(pedido)) {
  const p = json(join(pasta, "projeto.json"));
  fim(`"${p?.titulo || "O vídeo"}" está em dia. A luz acesa em cima mostra de quem é a vez.`);
}
if (/^O dono (falou|chamou) /.test(pedido)) {
  const fala = pedido.split("nas palavras dele:\n")[1] || "";
  await espera(900);
  fim(
    `Você disse: "${fala.trim().slice(0, 160)}".\n\nNo trabalho de verdade eu responderia ou faria isso agora.`,
  );
}

const titulo = json(join(pasta, "projeto.json"))?.titulo || "Meu vídeo",
  r = json(join(CANAL, "perfil.json"))?.respostas || {},
  canal = r.nome || "meu canal";
const LETREIRO =
    {
      limpa: "letras simples que entram deslizando",
      papel: "letras em pedaços de papel recortado",
      impacto: "letras enormes que batem na tela",
    }[r.cartela] || "letras simples",
  TROCA = { calmo: "5", medio: "3", rapido: "2" }[r.ritmo] || "3";
const grava = (nome, txt) => {
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, nome), txt);
};
const ABRE = {
  suspense: `Tem uma coisa sobre "${titulo}" que quase ninguém conta. E ela muda tudo.`,
  direto: `${titulo}. Em um minuto você vai entender.`,
  amigo: `Oi! Senta aí que hoje eu quero te contar sobre isso: ${titulo}.`,
};
const ETAPAS = {
  inserts: [
    ["WebSearch", { query: titulo }],
    "Lista de imagens escrita",
    () =>
      grava(
        "imagens.md",
        `# Imagens de apoio\n\nExemplo do ensaio. No trabalho de verdade, cada linha aponta para um arquivo baixado e diz de onde ele veio.\n\n1. Abertura: uma imagem forte sobre "${titulo}".\n2. Meio: a prova do que você está dizendo.\n3. Virada: uma imagem diferente de tudo que já apareceu.\n4. Final: você, ou o nome ${canal}, na tela.\n`,
      ),
    "imagens.md",
    "Quais imagens entram e onde",
    "Escolhi 4 imagens, uma para cada parte da história; Deixei a mais forte na abertura; Anotei onde cada uma entra",
  ],
  roteiro: [
    ["Write", { file_path: "roteiro.txt" }],
    "Roteiro escrito",
    () =>
      grava(
        "roteiro.txt",
        `${ABRE[r.tom] || ABRE.amigo}\n\nEu sou de ${canal}, e aqui a gente fala de ${r.tema || "coisas que valem a pena"}.\n\nPrimeiro, o que você precisa saber. [Aqui entra o começo da história, em duas frases curtas.]\n\nSó que aí vem a parte boa. [Aqui entra a virada: aquilo que a pessoa não esperava.]\n\nE é por isso que eu quis fazer este vídeo. [Aqui entra o que você pensa.]\n\nSe você chegou até aqui, me conta nos comentários: o que você faria?\n\n\nEste é um roteiro de exemplo do ensaio. No trabalho de verdade o texto vem completo, com os fatos conferidos.\n`,
      ),
    "roteiro.txt",
    "O texto para você ler em voz alta",
    "Escrevi um texto de mais ou menos 1 minuto; Abri com uma frase para prender; Marquei onde entra a virada; Usei o jeito de falar que você escolheu",
  ],
  encaixe: [
    ["Bash", { command: "x", description: "Escutando a sua gravação" }],
    "Gravação conferida",
    () =>
      grava(
        "voz-e-roteiro.md",
        "# Sua voz contra o roteiro\n\nExemplo do ensaio.\n\n- Você falou tudo que estava no texto.\n- Repetiu uma frase no meio: fica a segunda, que saiu melhor.\n",
      ),
    "voz-e-roteiro.md",
    "O que mudou entre o texto e a sua fala",
    "Ouvi a gravação inteira; Comparei com o roteiro, frase por frase; Marquei 1 repetição para cortar",
  ],
  montagem: [
    ["Bash", { command: "x", description: "Cortando os silêncios" }],
    "Cortes no lugar",
    () =>
      grava(
        "projeto.md",
        `# Como o vídeo está montado\n\nExemplo do ensaio. No trabalho de verdade, aqui está o projeto que você abre no editor.\n\n- Uma imagem nova a cada ${TROCA} segundos, mais ou menos.\n- Silêncios e repetições tirados.\n`,
      ),
    "projeto.md",
    "Como o vídeo está montado",
    `Tirei os silêncios e a frase repetida; Coloquei uma imagem nova a cada ${TROCA} segundos; Deixei um respiro antes da virada`,
  ],
  motion: [
    ["Bash", { command: "x", description: "Desenhando as letras animadas" }],
    "Animações prontas",
    () =>
      grava(
        "animacoes.md",
        `# Animações\n\nExemplo do ensaio.\n\n- Estilo: ${LETREIRO}.\n- Cor: ${r.cor || "a do canal"}.\n- Onde: no nome do vídeo, em um número importante e no final.\n`,
      ),
    "animacoes.md",
    "Onde entra cada animação",
    `Fiz 3 animações: no nome do vídeo, em um número importante e no final; Usei ${LETREIRO}; Pintei tudo com a cor do seu canal`,
  ],
  personagem: [
    ["Bash", { command: "x", description: "Combinando a boca com a voz" }],
    "Personagem em cena",
    () =>
      grava(
        "personagem.md",
        "# Personagem\n\nExemplo do ensaio.\n\n- Aparece na abertura, na virada e no final.\n- A boca mexe junto com a sua voz.\n",
      ),
    "personagem.md",
    "Quando o personagem aparece",
    "Coloquei o personagem na abertura, na virada e no final; Combinei a boca com a sua voz",
  ],
  som: [
    ["Bash", { command: "x", description: "Medindo o volume da música" }],
    "Som no lugar",
    () =>
      grava(
        "som.md",
        "# Som\n\nExemplo do ensaio.\n\n- Música baixinha, sempre abaixo da sua voz.\n- Um impacto na virada e um estalo em cada letra que aparece.\n",
      ),
    "som.md",
    "Que som entra em cada momento",
    "Coloquei uma música baixinha, sempre atrás da sua voz; Pus um impacto na virada; Pus um estalo quando a letra aparece",
  ],
  thumb: [
    ["Bash", { command: "x", description: "Montando três capas" }],
    "Capas prontas",
    () => {
      mkdirSync(join(pasta, "capas"), { recursive: true });
      for (const i of [1, 2, 3]) {
        const f = join(CANAL, ".ensaio", "capas", `capa-${i}.png`);
        if (existsSync(f)) copyFileSync(f, join(pasta, "capas", `capa-${i}.png`));
      }
      grava(
        "descricao.txt",
        `${titulo}\n\nNeste vídeo eu falo de ${r.tema || "um assunto que eu adoro"}. [Conte aqui, em duas linhas, o que a pessoa vai ver.]\n\nCréditos do que usei: [escreva aqui]\n\nRascunho do ensaio.\n`,
      );
      grava(
        "titulos.md",
        `# Títulos\n\n1. ${titulo}\n2. O que ninguém te contou sobre isso\n3. Eu precisava falar sobre isso\n\nExemplo do ensaio: só o primeiro usa o seu assunto.\n`,
      );
    },
    "titulos.md",
    "Três opções de título",
    "Fiz 3 capas diferentes, com a sua cor; Escrevi 3 títulos; Deixei um rascunho de descrição",
  ],
  depois: [
    ["Read", { file_path: "titulos.md" }],
    "Lições anotadas",
    () =>
      grava(
        "aprendizados.md",
        "# O que aprendemos\n\nExemplo do ensaio.\n\n- O começo prendeu mais do que o final.\n- No próximo, chegar na virada mais cedo.\n",
      ),
    "aprendizados.md",
    "O que levar para o próximo vídeo",
    "Olhei onde as pessoas pararam de assistir; Anotei 2 lições para o próximo vídeo",
  ],
};
const RECADO = {
  inserts: "Assunto escolhido! Vou atrás das imagens que provam a história.",
  roteiro: "As imagens já têm dono. Agora é a sua vez de escrever.",
  encaixe: "Chegou a gravação. Vou ouvir tudo antes de passar.",
  montagem: "Está tudo claro. Pode começar a cortar.",
  motion: "Cortes prontos. Faltam as letras.",
  personagem: "Letras no lugar. Agora entra o personagem.",
  som: "A imagem não muda mais. Pode colocar o som.",
  thumb: "Vídeo aprovado! Falta a capa.",
  depois: "O vídeo está no ar. Vamos ver o que dá para aprender.",
};
let etapas =
  pedido.match(/na ordem: ([a-z → ]+)\./)?.[1].split(" → ") ||
  [pedido.match(/pedido: só ([a-z]+)/)?.[1]].filter(Boolean);
if (/conferiu e aprovou/.test(pedido) && !etapas.length) fim("Aprovação anotada. O próximo passo é seu.");
if (!etapas.length) etapas = ["thumb"];
const primeiraVez = !existsSync(join(CANAL, ".ensaio", "ja-pediu")),
  ver = [];
for (const e of etapas) {
  const [passo, , faz, arquivo, legenda, fez] = ETAPAS[e] || ETAPAS.thumb;
  await diz(
    `[ESTUDIO: etapa ${e} | ${e === "inserts" && etapas.includes("montagem") ? "Conferi se a sua fala pede alguma imagem nova." : RECADO[e]}]`,
    700,
  );
  await usa(
    ...(e === "inserts" && etapas.includes("montagem")
      ? ["Bash", { command: "x", description: "Procurando imagens que faltam" }]
      : passo),
    2200,
  );
  if (primeiraVez && e === etapas[0]) {
    // um pedido só, no primeiro trabalho, para mostrar como é
    const q = await permissao("Write", {
      file_path: join(pasta, arquivo),
      content: `${legenda}, para "${titulo}".`,
    });
    writeFileSync(join(CANAL, ".ensaio", "ja-pediu"), "");
    if (q.behavior !== "allow") fim("Tudo bem, não escrevi nada. Quando quiser, é só mandar de novo.");
  }
  if (!(e === "inserts" && etapas.includes("montagem"))) {
    faz();
    ver.unshift(`[ESTUDIO: ver ${pasta.replaceAll("\\", "/")}/${arquivo} | ${legenda}]`);
  }
  if (e === "thumb")
    for (const i of [1, 2, 3])
      if (existsSync(join(pasta, "capas", `capa-${i}.png`)))
        ver.push(`[ESTUDIO: ver ${pasta.replaceAll("\\", "/")}/capas/capa-${i}.png | Capa ${i}]`);
  await diz(
    `[ESTUDIO: fez ${e} | ${e === "inserts" && etapas.includes("montagem") ? "Ouvi o que você mudou na gravação; Conferi as imagens: nenhuma nova precisa entrar" : fez}]`,
    300,
  );
}
const ultima = etapas.at(-1),
  PERGUNTA = {
    roteiro: "O roteiro está pronto. Leia em voz alta: soa como você?",
    som: "O vídeo está montado. Está do seu jeito?",
    thumb: "Três capas prontas. Qual delas faria você clicar?",
    depois: "Essas são as lições. Concorda com elas?",
  };
fim(
  `${PERGUNTA[ultima] || "Terminei a minha parte."}\n\n${ver.join("\n")}\n[ESTUDIO: ${PERGUNTA[ultima] ? "precisa do dono" : "pronto"}]`,
);
