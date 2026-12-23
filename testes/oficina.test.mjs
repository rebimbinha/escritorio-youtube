// A lista de programas e a oficina. O teste da oficina só roda onde já existe um Python com OpenCV: aqui nada é instalado.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { RECEITAS, temPeca } from "../escritorio/lib/instalar.mjs";

const OFICINA = fileURLToPath(new URL("../fluxo/oficina.py", import.meta.url)),
  serve = spawnSync("python", ["-c", "import cv2, numpy, scipy"]).status === 0,
  pula = !serve && "sem Python com OpenCV";
const roda = (...a) => execFileSync("python", ["-B", OFICINA, ...a], { encoding: "utf8", stdio: "pipe" });

test("peça que não existe não conta como instalada, e o earshot tem versão fixa", () => {
  assert.equal(temPeca("Lib", "site-packages", "nao-existe"), false);
  assert.match(
    RECEITAS.sons.python[0],
    /^https:\/\/github\.com\/Leonxlnx\/earshot\/archive\/[0-9a-f]{40}\.zip$/,
  );
});

test("o marca-texto cai na linha, e não no vão", { skip: pula }, () => {
  const d = mkdtempSync(join(tmpdir(), "oficina-ção-"));
  try {
    const img = join(d, "matéria.png");
    execFileSync("python", [
      "-c",
      `import cv2,numpy as np
i=np.full((400,800,3),255,np.uint8)
for y in (100,200,300): cv2.putText(i,"UMA LINHA DE TEXTO",(60,y),0,1.2,(0,0,0),2)
cv2.imencode(".png",i)[1].tofile(r"${img}")`,
    ]);
    // a caixa pedida está torta, quase no vão entre a segunda e a terceira linha
    const { linha } = JSON.parse(roda("marca", img, join(d, "saída.png"), "--perto", "40,195,700,34"));
    assert.ok(linha[1] > 160 && linha[1] + linha[3] < 215, linha.join());
    assert.throws(() => roda("marca", img, join(d, "x.png"), "--perto", "40,900,700,30"), /fora da imagem/);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test("a boca abre nas sílabas e fica parada no silêncio", { skip: pula }, () => {
  const d = mkdtempSync(join(tmpdir(), "oficina-"));
  try {
    const voz = join(d, "voz.wav"),
      sai = join(d, "boca.json");
    execFileSync("python", [
      "-c",
      `import numpy as np
from scipy.io import wavfile
t=np.arange(48000*4)/48000
s=.4*np.sin(2*np.pi*180*t)*np.clip(np.sin(2*np.pi*1.5*t),0,1)*(t<2)
wavfile.write(r"${voz}",48000,(s*32767).astype(np.int16))`,
    ]);
    roda("boca", voz, sai);
    const b = JSON.parse(readFileSync(sai, "utf8"));
    assert.equal(b.quadros, 120);
    assert.equal(b.aberta.length, 3);
    assert.ok(b.aberta.every(([, fim]) => fim <= 62));
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
