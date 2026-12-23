# Escritório YouTube

Um escritório em forma de joguinho que faz vídeos para o YouTube com você. Cada funcionário cuida de uma parte: um busca assunto, outro escreve o roteiro, outro corta, outro faz a capa. Por trás deles trabalha a IA que você já usa: Claude Code, Codex ou Antigravity.

Você escolhe o assunto, aprova, grava a voz e publica. O resto é com a equipe.

![O escritório, com a equipe nas mesas](docs/imagens/escritorio.jpg)

**Este é o fluxo que usamos nos nossos próprios vídeos, já publicados.** Aqui ele vem pronto para você usar no seu canal, do seu jeito.

[Instalar](#instalar) · [Usar](#usar) · [É seguro?](#é-seguro) · [Tutorial do primeiro vídeo](docs/TUTORIAL.md)

## Instalar

Você precisa do Windows 10 ou 11 e de uma conta no Claude Code, no Codex ou no Antigravity.

1. Clique em **Code** e em **Download ZIP**, no alto desta página.
2. Clique com o botão direito no ZIP e escolha **Extrair tudo**.
3. Na pasta nova, abra o arquivo `ABRIR-ESCRITORIO.bat`.

O escritório abre no seu navegador. Você não precisa digitar nenhum comando: os programas que faltam aparecem numa lista, com um botão para instalar.

<details>
<summary>O Windows mostrou um aviso azul?</summary>

Ele aparece porque o arquivo veio da internet e ainda é pouco conhecido. Clique em **Mais informações** e em **Executar assim mesmo**. Quer olhar antes? O `ABRIR-ESCRITORIO.bat` é um texto curto, que abre no Bloco de Notas.

</details>

## Usar

1. **Converse com o Mestre.** Ele recebe você e pergunta que canal você quer fazer. Responda por voz ou por texto.
2. **Diga de quais canais você gosta.** Ele estuda os vídeos deles e monta o seu estilo.
3. **Siga a seta.** Ela aponta quem é a vez. Clique na pessoa e em **Pode começar**.
4. **Aprove, grave e publique.** O escritório chama você quando chega a sua parte.

O [tutorial](docs/TUTORIAL.md) mostra o primeiro vídeo do começo ao fim, com imagens.

| Chegada | Canais de que você gosta |
| --- | --- |
| ![O Mestre recebe você](docs/imagens/chegada.jpg) | ![Os canais escolhidos](docs/imagens/referencias.jpg) |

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

## É seguro?

O código está todo aberto aqui, para qualquer pessoa conferir. Estas são as regras dele:

- **Fica no seu computador.** O escritório só atende a sua própria máquina. Ninguém de fora entra.
- **Nunca pede senha.** Você entra na sua conta pela janela da própria IA.
- **Nada roda sem o seu clique.** Se um trabalho gasta do seu plano, a tela avisa antes.
- **Só instala o que está na lista,** e só quando você manda. Os programas vêm do instalador da Microsoft, das lojas oficiais do Node e do Python ou da página de quem fez.
- **Nunca publica nem apaga.** O vídeo final só sai pelas suas mãos, e a sua gravação ganha uma cópia guardada.
- **Sua voz no microfone vira texto aí mesmo,** e o som é apagado em seguida.
- **Seus vídeos não sobem para o GitHub.** Eles ficam na pasta `meu-canal/`, que o Git ignora.

O que você precisa saber:

- A IA lê textos e imagens do vídeo para trabalhar. Isso passa pela empresa dela, como em qualquer uso da IA.
- O Claude Code pergunta na tela antes de mexer em alguma coisa. O Codex e o Antigravity não perguntam, mas só escrevem na pasta do vídeo.
- O escritório entra no YouTube e em sites públicos para pesquisar, sem usar a sua conta.

## Os programas da equipe

| Programa | Para quê |
| --- | --- |
| [Claude Code](https://claude.com/claude-code), [Codex](https://developers.openai.com/codex/cli) ou [Antigravity](https://antigravity.google) | Pensa, pesquisa e comanda o resto. Basta um |
| [FilmCraft](https://getartcraft.com/apps/filmcraft) | A mesa de edição |
| [HyperFrames](https://hyperframes.heygen.com) | As letras animadas |
| [OpenCV](https://opencv.org), com Python | Câmera com perspectiva, marca-texto e boca do personagem |
| [PhotoCraft](https://getartcraft.com/apps/photocraft) | As capas, em camadas |
| [earshot](https://github.com/Leonxlnx/earshot) | Cria os efeitos de som |
| [FFmpeg](https://ffmpeg.org) | Mede, corta e converte vídeo e som |
| [Whisper.cpp](https://github.com/ggml-org/whisper.cpp) | Transforma fala em texto, no seu computador |
| [yt-dlp](https://github.com/yt-dlp/yt-dlp) | Acha os canais de que você gosta |
| [Audacity](https://www.audacityteam.org) | Grava a sua voz (opcional) |

O escritório é grátis, e os programas também. Só a IA tem plano, direto com a empresa dela. Para mudar de IA, abra **Mais > Trocar a IA**.

## O que tem em cada pasta

| Pasta | O que é |
| --- | --- |
| `escritorio/` | O programa: servidor, telas, bonecos e sons |
| `fluxo/` | A receita de cada etapa e as conferências |
| `docs/` | O tutorial e as imagens |
| `testes/` | Os testes automáticos |
| `meu-canal/` | Tudo que é seu. Nasce no primeiro uso |
| `AGENTS.md` | As regras que a IA segue |

## Quer ajudar?

Achou um erro ou teve uma ideia? Abra uma [issue](https://github.com/rebimbinha/escritorio-youtube/issues). Para mexer no código, leia o [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenças

O código usa a [licença MIT](LICENSE). Bonecos, músicas e sons são de outros autores e têm licenças próprias: veja o [CREDITOS.txt](CREDITOS.txt). Músicas de [Scott Buckley](https://www.scottbuckley.com.au), CC BY 4.0.

Projeto independente, sem ligação com o YouTube nem com as empresas das IAs e dos programas citados.
