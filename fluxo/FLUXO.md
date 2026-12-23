# O caminho do vídeo

Cada vídeo tem uma pasta em `meu-canal/videos/<vídeo>/`. Tudo dele fica lá. Os caminhos das fichas partem dessa pasta.

| Etapa | O que sai dela | Quem faz |
| --- | --- | --- |
| `pauta` | o assunto, com fonte | equipe, e a pessoa escolhe |
| `inserts` | as imagens de apoio, com origem | equipe |
| `roteiro` | o texto para ler em voz alta | equipe, e a pessoa aprova |
| `narracao` | a voz | **a pessoa** |
| `encaixe` | a voz transcrita e comparada com o texto | equipe |
| `inserts`, de novo | as imagens que a fala real pede | equipe |
| `montagem` | os cortes | equipe |
| `motion` | as letras e os quadros animados | equipe |
| `personagem` | o personagem em cena, se o canal tiver um | equipe |
| `som` | música e efeitos | equipe, e a pessoa aprova |
| `thumb` | três capas, três títulos e a descrição | equipe, e a pessoa escolhe |
| `publicacao` | o vídeo no ar | **a pessoa** |
| `depois` | o que os números ensinaram | equipe, e a pessoa aprova |

## Em toda etapa

1. Rode `node fluxo/etapa.mjs <vídeo> <etapa>`. Ele mostra a ficha e o que falta.
2. Leia o que a ficha manda ler. Se houver combinados da pessoa no pedido, eles valem mais.
3. Faça. Compare com o `estilo.md` antes de achar que acabou.
4. Rode de novo com `--fechar`.

A pessoa muda muita coisa quando grava. Depois da narração, quem manda é a fala, não o roteiro.

## Conferir de verdade

`node fluxo/olhar.mjs <vídeo> <etapa>` compara todos os quadros da prévia, separa folhas de quadros e transcreve cada palavra. Abra cada folha e escreva em `conferencia/<etapa>/vi.json` o que aparece nela:

```json
{
  "folha-01.jpg": "O farol à noite, o título entra pela esquerda e some aos 4 s",
  "folha-02.jpg": "..."
}
```

Achou erro, conserte, faça a prévia de novo e meça de novo. Medição de prévia antiga não vale.

## Ferramentas

- **FilmCraft**: a mesa de edição. Guarde o projeto na pasta do vídeo.
- **HyperFrames**: letras e quadros animados.
- **FFmpeg**: corta, junta, converte e faz a prévia.
- **yt-dlp**: busca material público. Sem cookies e sem login.
- **Whisper**: transcreve a voz, neste computador.
- **OpenCV**: câmera com perspectiva, marca-texto e boca do personagem, com `ferramentas/python/Scripts/python.exe fluxo/oficina.py --help`. Para outra conta de imagem, escreva um script na pasta do vídeo e use o mesmo Python.
- **PhotoCraft**: as capas, em camadas. Pela linha de comando, `"C:/Program Files/PhotoCraft/photocraft-cli.exe" --help`.
- **earshot**: efeitos de som. `ferramentas/python/Scripts/earshot.exe make "a soft whoosh" -o som.wav`. O pedido é em inglês.

Falta alguma? Diga qual e para que serve. Não instale sozinho.
