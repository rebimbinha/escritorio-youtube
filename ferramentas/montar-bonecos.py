"""Monta a equipe do escritorio com pecas do Universal LPC Spritesheet Character Generator.
So usa pecas com licenca OGA-BY, CC-BY ou CC0 e escreve os creditos de cada autor.
Uso: python montar-bonecos.py <pasta-de-pecas-baixadas> <pasta-de-saida>"""
import csv, io, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

RAIZ = "https://raw.githubusercontent.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator/master/"
CACHE, SAIDA = sys.argv[1:3]
os.makedirs(CACHE, exist_ok=True); os.makedirs(SAIDA, exist_ok=True)

def baixa(caminho):
    f = os.path.join(CACHE, caminho.replace("/", "__"))
    if not os.path.exists(f):
        try: dados = urllib.request.urlopen(RAIZ + caminho, timeout=40).read()
        except Exception: dados = b""
        open(f, "wb").write(dados)
    d = open(f, "rb").read()
    return d or None

pal = {k: json.loads(baixa(f"palette_definitions/{k}/{k}_ulpc.json")) for k in ("cloth", "hair", "body")}
BASE = {"cloth": "white", "hair": "orange", "body": "light"}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
H, M = "male", "female"
def pessoa(corpo, pele, cabelo, cor, blusa, cblusa, calca, ccalca, sapato="black", cabeca=None, extra=()):
    t = "male" if corpo == H else "thin"
    c = [(f"body/bodies/{corpo}", "body", pele), (f"legs/{calca}/{t}", "cloth", ccalca), (f"feet/shoes/basic/{t}", "cloth", sapato),
         (f"torso/clothes/{blusa}/{corpo}", "cloth", cblusa), (f"head/heads/human/{cabeca or corpo}", "body", pele)]
    c += [x for x in extra if x[0].startswith(("beards", "head"))]
    if cabelo: c.append((f"hair/{cabelo}/adult", "hair", cor))
    return c + [x for x in extra if not x[0].startswith(("beards", "head"))]
OCULOS = ("facial/glasses/glasses/adult", None, None)
L, C, S = "longsleeve/longsleeve2", "shortsleeve/tshirt", "shortsleeve/shortsleeve_polo"
GENTE = {
    "mestre": pessoa(H, "taupe", "balding", "white", "longsleeve/longsleeve2_cardigan", "yellow", "formal", "brown", "brown", "male_elderly", [("beards/beard/trimmed", "hair", "white"), OCULOS]),
    "pauta": pessoa(M, "bronze", "curly_short", "black", L + "_vneck", "teal", "pants", "navy"),
    "inserts": pessoa(H, "light", "halfmessy", "redhead", L + "_buttoned", "forest", "pants", "tan", "leather"),
    "roteiro": pessoa(M, "olive", "bob", "dark_brown", "longsleeve/longsleeve2_cardigan", "maroon", "pants", "gray", "black", None, [OCULOS]),
    "encaixe": pessoa(H, "brown", "flat_top_fade", "black", S, "sky", "formal", "charcoal"),
    "montagem": pessoa(M, "amber", "lob", "raven", C, "charcoal", "pants2", "blue"),
    "motion": pessoa(H, "olive", "curtains", "black", C, "orange", "pants", "navy"),
    "personagem": pessoa(M, "light", "bob_side_part", "pink", L + "_scoop", "lavender", "pants", "charcoal"),
    "som": pessoa(H, "bronze", "dreadlocks_short", "dark_brown", C, "purple", "pants", "black", "white", None, [("hat/headband/thick/adult", "cloth", "black")]),
    "thumb": pessoa(M, "brown", "natural", "black", "shortsleeve/shortsleeve_cardigan", "rose", "pants", "white", "maroon"),
    "depois": pessoa(H, "light", "parted3", "gray", L + "_polo", "blue", "formal", "gray", "brown", None, [OCULOS]),
    "dono1": pessoa(M, "taupe", "curly_long", "dark_brown", C, "green", "pants", "blue"),
    "dono2": pessoa(H, "amber", "plain", "chestnut", C, "green", "pants", "blue"),
    "dono3": pessoa(H, "black", "buzzcut", "black", C, "green", "pants", "blue"),
    "dono4": pessoa(M, "light", "idol", "blonde", C, "green", "pants", "blue"),
}
creditos = {r["filename"].strip(): r for r in csv.DictReader(io.StringIO(baixa("CREDITS.csv").decode("utf8")), skipinitialspace=True)}
LIVRE = re.compile(r"OGA-BY|CC0|CC-BY(?!-SA)")
usados, faltou = {}, set()

def camada(peca, tipo, cor, anim):
    nome = f"{peca}/{anim}.png"; d = baixa("spritesheets/" + nome)
    if not d: return None
    lic = creditos.get(nome) or creditos.get(f"{peca}/walk.png")
    if not lic or not LIVRE.search(lic["licenses"]): raise SystemExit(f"Sem licenca livre: {nome}")
    usados[nome] = lic
    im = Image.open(io.BytesIO(d)).convert("RGBA")
    if tipo:
        if cor not in pal[tipo]: raise SystemExit(f"Cor {cor} nao existe em {tipo}: {list(pal[tipo])}")
        troca = {rgb(a): rgb(b) for a, b in zip(pal[tipo][BASE[tipo]], pal[tipo][cor])}
        im.putdata([(*troca.get(p[:3], p[:3]), p[3]) for p in im.getdata()])
    return im

LARG = {"walk": 9, "idle": 2, "sit": 3, "emote": 3, "jump": 5, "run": 8}
# nome, animacao de origem, direcao (0 costas, 2 frente, 3 lado), quadros usados
TIRAS = [("parado", "idle", 2, [0, 1]), ("andando", "walk", 3, range(1, 9)), ("agindo", "sit", 0, [0, 1, 2]), ("subindo", "walk", 0, range(1, 9)), ("descendo", "walk", 2, range(1, 9)),
         ("acenando", "emote", 2, [0, 1, 2]), ("pulando", "jump", 2, range(5)), ("correndo", "run", 3, range(8)), ("sentado", "sit", 2, [0, 1, 2]), ("costas", "idle", 0, [0, 1])]

def monta(id, camadas):
    folha = {}
    for anim, larg in LARG.items():
        tudo = Image.new("RGBA", (64 * larg, 256))
        for peca, tipo, cor in camadas:
            im = camada(peca, tipo, cor, anim)
            if im is None:
                if anim in ("walk", "sit", "emote", "jump", "run"): faltou.add((peca, anim))
                if anim == "walk": continue
                im = camada(peca, tipo, cor, "walk")
                q = Image.new("RGBA", (64 * larg, 256))
                for k in range(larg): q.paste(im.crop((0, 0, 64, 256)), (k * 64, 0))
                im = q
            q = Image.new("RGBA", tudo.size); q.paste(im.crop((0, 0, min(im.width, 64 * larg), min(im.height, 256)))); tudo.alpha_composite(q)
        folha[anim] = tudo
    s = Image.new("RGBA", (64 * 8, 64 * len(TIRAS)))
    for l, (_, a, d, qs) in enumerate(TIRAS):
        for i, k in enumerate(qs): s.paste(folha[a].crop((k * 64, d * 64, k * 64 + 64, d * 64 + 64)), (i * 64, l * 64))
    s.save(os.path.join(SAIDA, id + ".png"), optimize=True)
    bb = s.crop((0, 0, 64, 64)).getbbox()
    return {"w": 64, "h": 64, "n": [len(t[3]) for t in TIRAS], "cx": 32, "pe": bb[3] - 1, "topo": bb[1]}

pecas = {f"spritesheets/{p}/{a}.png" for c in GENTE.values() for p, _, _ in c for a in ("walk", "idle", "sit", "emote", "jump", "run")}
with ThreadPoolExecutor(12) as ex: list(ex.map(baixa, pecas))
medidas = {i: monta(i, c) for i, c in GENTE.items()}
json.dump(medidas, open(os.path.join(SAIDA, "medidas.json"), "w"))
with open(os.path.join(SAIDA, "CREDITOS-BONECOS.csv"), "w", encoding="utf8", newline="") as f:
    w = csv.DictWriter(f, ["filename", "notes", "authors", "licenses", "urls"]); w.writeheader(); w.writerows(usados[k] for k in sorted(usados))
print("prontos:", len(medidas), "| pecas:", len(usados), "| faltou:", faltou)
