# Como ajudar

Obrigado por querer melhorar o escritório! Quem usa isto pode nunca ter editado um vídeo nem aberto um terminal. Toda mudança passa por essa pergunta: ficou mais simples para essa pessoa?

## Rodar e testar

Esta parte é para quem mexe no código. Para usar o escritório, basta abrir o `ABRIR-ESCRITORIO.bat`.

Só precisa do Node.js 20 ou mais novo. O projeto não usa nenhum pacote.

```
npm run ensaio   # abre o ensaio
npm test         # roda os testes
```

O ensaio é só para quem mexe no código: usa um executor falso e guarda tudo em `ensaio/`. Desenvolva nele, porque não gasta nada. Os testes também não chamam IA nenhuma.

## Onde fica cada coisa

| Onde | O quê |
| --- | --- |
| `escritorio/servidor.mjs` | As portas de entrada e a segurança delas |
| `escritorio/lib/acoes.mjs` | O que a página pode pedir |
| `escritorio/lib/pedidos.mjs` | Os textos que vão para a IA |
| `escritorio/lib/ias.mjs` | Claude Code, Codex e Antigravity: argumentos e tradução |
| `escritorio/lib/instalar.mjs` | Instala os programas que faltam, com o clique da pessoa |
| `escritorio/lib/trabalhos.mjs` | Começa, acompanha e para cada trabalho |
| `escritorio/lib/provas.mjs` | O que cada etapa do vídeo precisa provar |
| `escritorio/lib/muros.mjs` | O que o estudo dos canais e o radar precisam provar |
| `escritorio/lib/medir.mjs` | Mede vídeo e som, quadro a quadro e palavra por palavra |
| `escritorio/publico/mestre/` | A conversa do começo |
| `escritorio/publico/mapa/` | O desenho do escritório e a vida nele |
| `escritorio/publico/paineis/` | Os painéis de cada funcionário |
| `fluxo/` | A ficha de cada etapa e os comandos que conferem |

## Combinados

- **Nada roda sem clique.** Se gasta do plano da pessoa, a tela avisa antes.
- **Nunca pule as permissões da IA.** Nenhuma opção `--dangerously-*`, nem opcional.
- **O escritório nunca publica, exporta o vídeo final nem apaga** arquivos da pessoa.
- **O servidor só atende `127.0.0.1`** e confere a origem e a senha da sessão.
- **Só se instala o que está na lista** do `instalar.mjs`, vindo do winget, do npm ou do site oficial com a impressão digital conferida.
- **Programas são chamados com lista de argumentos**, nunca com texto colado no terminal.
- **Um muro novo vem com teste**, mostrando o que passa e o que não passa.
- **Texto da tela é para quem está começando.** Português simples, frase curta, sem jargão.
- **Arte e som** só entram com licença que permita redistribuir, anotada no `CREDITOS.txt`.

O código é em português, com um assunto por arquivo. A formatação é do Prettier, com o `.prettierrc.json` do projeto.

## Mandar a mudança

1. Faça um fork e crie um ramo.
2. Uma ideia por pull request. Se mudou a tela, junte uma imagem de antes e depois.
3. Rode `npm test`.

Encontrou uma falha de segurança? Não abra uma issue: use **Security > Report a vulnerability**, aqui no GitHub.
