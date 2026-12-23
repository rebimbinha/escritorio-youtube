"""A oficina: o que a equipe faz com OpenCV. Tudo roda neste computador.

  python fluxo/oficina.py camera <imagem> <saida.mp4> [--foco x,y,l,a] [--segundos 5] [--giro 14]
      Passeia pela imagem com perspectiva: mostra inteira, chega no foco, segura e volta.
  python fluxo/oficina.py marca <imagem> <saida.png> --perto x,y,l,a [--cor #ffd84a]
      Passa o marca-texto na linha mais perto da caixa. Mede a linha no pixel, para não cair no vão.
  python fluxo/oficina.py boca <voz> <saida.json> [--qps 30]
      Diz em quais quadros a boca do personagem abre: um movimento por sílaba forte, parada no silêncio.

As caixas são em pixels da imagem: esquerda, topo, largura, altura.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

LARGURA, ALTURA, QPS = 1920, 1080, 30


def abrir(caminho):
    # o imread não abre caminho com acento no Windows
    dados = np.fromfile(caminho, np.uint8)
    imagem = cv2.imdecode(dados, cv2.IMREAD_COLOR) if len(dados) else None
    if imagem is None:
        sys.exit(f"Não consegui abrir a imagem {caminho}.")
    return imagem


def caixa(texto):
    try:
        x, y, l, a = (int(float(v)) for v in texto.split(","))
    except ValueError:
        raise argparse.ArgumentTypeError("use quatro números: esquerda,topo,largura,altura")
    if l <= 0 or a <= 0:
        raise argparse.ArgumentTypeError("a largura e a altura precisam ser maiores que zero")
    return x, y, l, a


def cor(texto):
    t = texto.lstrip("#")
    if len(t) != 6:
        raise argparse.ArgumentTypeError("use uma cor como #ffd84a")
    return tuple(int(t[i : i + 2], 16) for i in (4, 2, 0))


def macio(t):
    t = min(1.0, max(0.0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


def vista(forma, centro, zoom, giro):
    """A matriz que leva a imagem, girada em pé no espaço, para a tela."""
    a, l = forma[:2]
    longe = LARGURA * 1.2
    g = np.radians(giro)
    cantos = np.float32([[0, 0], [l, 0], [l, a], [0, a]])
    na_tela = []
    for x, y in cantos:
        px, py = (x - centro[0]) * zoom, (y - centro[1]) * zoom
        fundo = max(longe + px * np.sin(g), longe * 0.15)
        na_tela.append(
            [LARGURA / 2 + px * np.cos(g) * longe / fundo, ALTURA / 2 + py * longe / fundo]
        )
    return cv2.getPerspectiveTransform(cantos, np.float32(na_tela))


def camera(o):
    imagem = abrir(o.imagem)
    a, l = imagem.shape[:2]
    inteira = min(LARGURA / l, ALTURA / a) * 0.86
    fx, fy, fl, fa = o.foco or (l * 0.2, a * 0.2, l * 0.6, a * 0.6)
    perto = max(inteira, min(LARGURA / fl, ALTURA / fa) * 0.8)
    meio, alvo = np.array([l / 2, a / 2]), np.array([fx + fl / 2, fy + fa / 2])
    fundo = cv2.GaussianBlur(cv2.resize(imagem, (LARGURA // 8, ALTURA // 8)), (0, 0), 12)
    fundo = (cv2.resize(fundo, (LARGURA, ALTURA)) * 0.35).astype(np.uint8)
    n = max(2, round(o.segundos * QPS))
    comando = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24"]
    comando += ["-s", f"{LARGURA}x{ALTURA}", "-r", str(QPS), "-i", "-", "-c:v", "libx264"]
    comando += ["-crf", "16", "-pix_fmt", "yuv420p", o.saida]
    with subprocess.Popen(comando, stdin=subprocess.PIPE) as filme:
        for i in range(n):
            t = i / (n - 1)
            # chega, segura para dar tempo de ler, volta
            k = macio((t - 0.08) / 0.27) - macio((t - 0.75) / 0.2)
            m = vista(imagem.shape, meio + (alvo - meio) * k, inteira * (perto / inteira) ** k, o.giro * (1 - k))
            quadro = cv2.warpPerspective(
                imagem, m, (LARGURA, ALTURA), dst=fundo.copy(), flags=cv2.INTER_AREA if k < 0.5 else cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_TRANSPARENT,
            )
            filme.stdin.write(quadro.tobytes())
    if filme.returncode:
        sys.exit("O FFmpeg não conseguiu gravar o vídeo.")
    print(f"Pronto: {o.saida}, {n} quadros.")


def trechos(cheio, vao):
    """Junta as posições preenchidas em trechos, aceitando buracos de até `vao`."""
    achados = []
    for i in np.flatnonzero(cheio):
        if achados and i - achados[-1][1] <= vao + 1:
            achados[-1][1] = int(i)
        else:
            achados.append([int(i), int(i)])
    return achados


def linha_de_texto(imagem, perto):
    x, y, l, a = perto
    altura, largura = imagem.shape[:2]
    x0, x1 = max(0, x), min(largura, x + l)
    y0, y1 = max(0, y - a), min(altura, y + 2 * a)
    if x0 >= x1 or y0 >= y1:
        sys.exit("A caixa está fora da imagem.")
    cinza = cv2.cvtColor(imagem[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    if int(cinza.max()) - int(cinza.min()) < 40:
        sys.exit("Não achei texto perto dessa caixa.")
    escuro = np.median(cinza) < 128
    _, tinta = cv2.threshold(cinza, 0, 255, (cv2.THRESH_BINARY if escuro else cv2.THRESH_BINARY_INV) | cv2.THRESH_OTSU)
    tinta = tinta > 0
    linhas = [t for t in trechos(tinta.sum(axis=1) > 0, 1) if t[1] - t[0] >= 5]
    if not linhas:
        sys.exit("Não achei texto perto dessa caixa.")
    centro = y + a / 2 - y0
    topo, base = min(linhas, key=lambda t: abs((t[0] + t[1]) / 2 - centro))
    colunas = np.flatnonzero(tinta[topo : base + 1].any(axis=0))
    folga = max(2, round((base - topo) * 0.18))
    esq, dir_ = max(0, x0 + int(colunas[0]) - folga), min(largura, x0 + int(colunas[-1]) + folga + 1)
    cima, baixo = max(0, y0 + topo - folga), min(altura, y0 + base + folga + 1)
    return (esq, cima, dir_ - esq, baixo - cima), bool(escuro)


def marca(o):
    imagem = abrir(o.imagem)
    (x, y, l, a), escuro = linha_de_texto(imagem, o.perto)
    parte = imagem[y : y + a, x : x + l].astype(np.float32)
    tinta = np.array(o.cor, np.float32)
    # no papel claro o marca-texto escurece o fundo; no escuro ele acende
    pintada = parte * 0.75 + tinta * 0.35 if escuro else parte * tinta / 255
    imagem[y : y + a, x : x + l] = np.clip(pintada, 0, 255).astype(np.uint8)
    ok, dados = cv2.imencode(".png", imagem)
    if not ok:
        sys.exit("Não consegui guardar a imagem.")
    dados.tofile(o.saida)
    print(json.dumps({"linha": [x, y, l, a], "saida": o.saida}, ensure_ascii=False))


def boca(o):
    from scipy.signal import find_peaks

    taxa = 48000
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", o.voz, "-f", "f32le", "-ac", "1", "-ar", str(taxa), "-"],
        capture_output=True,
    )
    som = np.frombuffer(r.stdout, np.float32)
    if r.returncode or not len(som):
        sys.exit("Não consegui ouvir essa gravação.")
    n = int(np.ceil(len(som) * o.qps / taxa))
    pontos = np.linspace(0, len(som), n + 1).astype(int)
    forca = np.array([np.sqrt(np.mean(som[a:b] ** 2)) if b > a else 0 for a, b in zip(pontos, pontos[1:])])
    db = 20 * np.log10(forca + 1e-6)
    fala = np.percentile(db, 95) - 24  # abaixo disso é pausa
    picos, _ = find_peaks(db, height=fala, distance=max(1, round(o.qps * 0.25)), prominence=1.2)
    aberta = np.zeros(n, bool)
    antes, depois = max(1, round(o.qps / 30)), max(1, round(o.qps / 10))
    for p in picos:
        aberta[max(0, p - antes) : p + depois] = True
    aberta &= db > fala - 6
    falando = max(1 / o.qps, float((db > fala).sum()) / o.qps)
    saida = {
        "qps": o.qps,
        "quadros": n,
        "aberta": [[a, b + 1] for a, b in trechos(aberta, 0)],
        "aberturas_por_segundo_de_fala": round(len(picos) / falando, 2),
    }
    Path(o.saida).write_text(json.dumps(saida), encoding="utf-8")
    print(f"Pronto: {len(saida['aberta'])} aberturas em {n / o.qps:.1f} s. Guardei em {o.saida}.")


def principal():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    partes = p.add_subparsers(required=True)
    c = partes.add_parser("camera")
    c.add_argument("imagem")
    c.add_argument("saida")
    c.add_argument("--foco", type=caixa)
    c.add_argument("--segundos", type=float, default=5)
    c.add_argument("--giro", type=float, default=14)
    c.set_defaults(faz=camera)
    m = partes.add_parser("marca")
    m.add_argument("imagem")
    m.add_argument("saida")
    m.add_argument("--perto", type=caixa, required=True)
    m.add_argument("--cor", type=cor, default="#ffd84a")
    m.set_defaults(faz=marca)
    b = partes.add_parser("boca")
    b.add_argument("voz")
    b.add_argument("saida")
    b.add_argument("--qps", type=float, default=30)
    b.set_defaults(faz=boca)
    o = p.parse_args()
    o.faz(o)


if __name__ == "__main__":
    principal()
