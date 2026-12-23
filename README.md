# Escritório YouTube

Um escritório em forma de joguinho que ajuda você a fazer vídeos para o YouTube. Cada funcionário cuida de uma parte: um busca assunto, outro escreve o roteiro, outro corta, outro faz a capa. Por trás deles trabalha a IA que você já usa: Claude Code, Codex ou Antigravity.

Você escolhe o assunto, aprova, grava a voz e publica. O resto é com a equipe.

![O escritório, com a equipe nas mesas](docs/imagens/escritorio.jpg)

Tudo roda no seu computador e é grátis. O uso da IA conta no seu plano, direto com a empresa dela.

## Começar

Você precisa do Windows 10 ou 11 e de uma conta no Claude Code, no Codex ou no Antigravity.

1. Clique em **Code** e em **Download ZIP**, aqui no GitHub.
2. Clique com o botão direito no ZIP e escolha **Extrair tudo**.
3. Abra o arquivo `ABRIR-ESCRITORIO.bat`.

Pronto, o resto é dentro do escritório. O Mestre recebe você, instala com um clique os programas que faltam e monta o canal junto. Nada gasta do seu plano sem um clique seu.

O Windows pode avisar que não conhece o arquivo, porque ele veio da internet. Clique em **Mais informações** e em **Executar assim mesmo**.

> **Versão nova.** Ainda não fizemos um vídeo inteiro por aqui. Acompanhe de perto e [conte o que quebrar](https://github.com/rebimbinha/escritorio-youtube/issues).

| Chegada | Canais de que você gosta | O seu estilo |
| --- | --- | --- |
| ![O Mestre recebe você](docs/imagens/chegada.jpg) | ![Os canais escolhidos](docs/imagens/referencias.jpg) | ![O estilo do canal](docs/imagens/estilo.jpg) |

## O que a equipe usa

| Programa | Para quê |
| --- | --- |
| [Claude Code](https://claude.com/claude-code), [Codex](https://developers.openai.com/codex/cli) ou [Antigravity](https://antigravity.google) | Pensa, pesquisa e comanda o resto. Basta um |
| FFmpeg | Mede, corta e converte vídeo e som |
| yt-dlp | Acha os canais de que você gosta |
| [Whisper.cpp](https://github.com/ggml-org/whisper.cpp) | Transforma fala em texto, no seu computador |
| FilmCraft | A mesa de edição |
| HyperFrames | As letras animadas |
| Audacity | Grava a sua voz (opcional) |

São todos gratuitos, menos o plano da IA. O escritório mostra o que falta e instala com o seu clique, nunca sozinho. Para mudar de IA, abra **Mais > Trocar a IA**.

As três IAs não trabalham igual:

- **Claude Code** pergunta na tela antes de mexer em alguma coisa.
- **Codex e Antigravity** não param para perguntar. Em troca, só escrevem na pasta do vídeo.

## Como um vídeo é feito

1. A pauteira procura assuntos que estão crescendo, com fonte e data. Você escolhe um ou traz o seu.
2. A equipe junta as imagens e escreve o roteiro. **Você aprova.**
3. **Você grava a voz.**
4. A equipe transcreve cada palavra, corta, anima e põe o som. **Você aprova.**
5. Saem três capas, três títulos e a descrição. **Você escolhe.**
6. **Você assiste, exporta e publica.**
7. O analista olha os números e guarda o que aprendeu para o próximo.

### A IA precisa provar que fez

Ela não fecha uma etapa só dizendo que terminou. O programa confere:

- fato do roteiro sem fonte não passa;
- imagem sem origem não passa;
- a prévia é medida quadro a quadro, e a gravação, palavra por palavra;
- tela preta, música alta demais e capa no tamanho errado voltam para refazer.

### O estilo é seu

Aqui não vem estilo pronto. Você conta de quais canais gosta, o escritório estuda os vídeos que foram além do normal em cada um e escreve o seu guia, em `meu-canal/estilo.md`. É um arquivo de texto: mude o que quiser.

## Privacidade

- O escritório só atende o seu próprio computador.
- O que você fala no microfone vira texto no seu computador, com o Whisper. O som não é guardado.
- A IA lê o que precisa para trabalhar, e isso passa pela empresa dela.
- O escritório entra no YouTube e em sites públicos sem a sua conta. Nunca pede nem guarda senha.
- Nada é publicado, e o vídeo final só sai pelas suas mãos.
- A pasta `meu-canal/` fica fora do Git: os seus vídeos e a sua voz não sobem por engano.

## O que tem em cada pasta

| Pasta | O que é |
| --- | --- |
| `escritorio/` | O programa: servidor, telas, bonecos e sons |
| `fluxo/` | A receita de cada etapa e as conferências |
| `testes/` | Os testes automáticos |
| `meu-canal/` | Tudo que é seu. Nasce no primeiro uso |
| `AGENTS.md` | As regras que a IA segue |

## Quer ajudar?

Achou um erro ou teve uma ideia? Abra uma [issue](https://github.com/rebimbinha/escritorio-youtube/issues). Para mexer no código, leia o [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenças

O código usa a [licença MIT](LICENSE). Bonecos, músicas e sons são de outros autores e têm licenças próprias: veja o [CREDITOS.txt](CREDITOS.txt). Músicas de [Scott Buckley](https://www.scottbuckley.com.au), CC BY 4.0.

Projeto independente, sem ligação com o YouTube nem com as empresas das IAs e dos programas citados.
