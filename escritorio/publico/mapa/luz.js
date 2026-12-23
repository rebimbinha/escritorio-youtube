// Luz do escritório: um shader por cima do desenho. Sol pelas janelas, brilho das telas, fogo, água do aquário, holofote e a hora do dia.
import { AQUARIO, JANELAS, LAREIRA } from "./desenho.js";
const N = 24,
  J = JANELAS.length;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 s; uniform sampler2D tela; uniform float t, dia, tarde; uniform vec4 vista; uniform vec4 foco; uniform vec4 luz[${N}]; uniform vec3 cor[${N}]; uniform int n; uniform vec4 lago; uniform vec3 jan[${J}]; uniform vec4 onda;
float ruido(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 p = vista.xy + v * vista.zw, q = p;
  float agua = step(lago.x, p.x) * step(p.x, lago.x + lago.z) * step(lago.y, p.y) * step(p.y, lago.y + lago.w);
  q += agua * vec2(sin(p.y * .16 + t * 1.7) * 1.4, sin(p.x * .11 + t * 1.3) * 1.);
  vec2 lar = p - vec2(${LAREIRA[0]}., ${LAREIRA[1]}.); float calor = exp(-dot(lar * vec2(.022, .012), lar * vec2(.022, .012))) * step(lar.y, 24.); q.x += calor * sin(p.y * .32 - t * 9.) * 1.6; // o ar quente treme
  // onda de luz quando o trabalho troca de mãos
  float anel = 0.; if (onda.z < 1.) { vec2 dd = p - onda.xy; float d = length(dd * vec2(1., 1.5)), raio = 20. + 230. * sqrt(onda.z); anel = exp(-pow((d - raio) / 17., 2.)) * (1. - onda.z); q -= normalize(dd + .01) * anel * 7. * onda.w; }
  vec3 c = texture(tela, (q - vista.xy) / vista.zw).rgb;
  // brilho macio em três tamanhos, com amostras giradas para não aparecer quadrado
  vec3 brilho = vec3(0.); for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, d = 5. + float(i) * 3.6; vec3 x = textureLod(tela, v + vec2(cos(a), sin(a)) * d / vista.zw, 2.5).rgb; float m = max(x.r, max(x.g, x.b)) - min(x.r, min(x.g, x.b)); brilho += x * smoothstep(.45, .8, m) * smoothstep(.55, .95, max(x.r, max(x.g, x.b))); } brilho *= .034;
  // noite do lado de fora das janelas, com estrelas e luzes da cidade
  float vidro = 0.; for (int i = 0; i < ${J}; i++) vidro = max(vidro, step(jan[i].x + 4., p.x) * step(p.x, jan[i].x + jan[i].z - 4.) * step(18., p.y) * step(p.y, 64.));
  if (vidro > 0. && c.b > .38) { vec2 g = floor(p / 3.); float e1 = ruido(g), pisca = .6 + .4 * sin(t * 2. + e1 * 60.); vec3 ceu = mix(vec3(.05, .07, .20), vec3(.20, .13, .34), (p.y - 14.) / 54.) + c * .10; if (e1 > .965 && p.y < 44.) ceu += vec3(.9, .9, 1.) * pisca; if (e1 > .90 && p.y > 48.) ceu += vec3(1., .72, .3) * .8 * pisca; c = mix(mix(c, c * vec3(1.15, .82, .62), tarde * .8), ceu, 1. - dia); }
  float ca = abs(sin(p.x * .07 + t * .8 + sin(p.y * .11 + t * .6) * 1.6) + sin(p.y * .09 - t * .7 + sin(p.x * .06) * 1.4)); c += agua * pow(max(0., 1. - ca), 3.) * vec3(.30, .42, .38); c += agua * vec3(.02, .07, .08) * (1. - dia); // luz dançando na água
  // ambiente pela hora
  vec3 noite = vec3(.66, .68, .92), sol = mix(vec3(1.02, 1., .97), vec3(1.05, .92, .80), tarde);
  vec3 amb = mix(noite, sol, dia); amb = mix(amb, vec3(1.07, 1.02, .97), .80);
  vec3 soma = vec3(0.);
  // sol que entra pelas janelas e anda devagar
  for (int i = 0; i < ${J}; i++) { float d = p.y - 96.; if (d > 0. && d < 330.) { float x0 = jan[i].x + d * .42, w = jan[i].z * .5 + d * .06; float k = smoothstep(w, w - 16., abs(p.x - x0 - jan[i].z * .5)); float barra = smoothstep(2., 5., abs(p.x - x0 - jan[i].z * .5)); soma += k * mix(.55, 1., barra) * (1. - d / 330.) * dia * mix(vec3(.20, .17, .10), vec3(.30, .16, .05), tarde) * (.9 + .1 * sin(t * .3 + float(i)));
    soma += k * mix(.4, 1., barra) * pow(1. - d / 330., 1.4) * (1. - dia) * vec3(.045, .085, .19) * (.88 + .12 * sin(t * .22 + float(i) * 1.7)); } } // de noite, luar
  float po = 0.; if (dia > .3 && p.y < 420.) { vec2 g = floor((p + vec2(t * 5., -t * 3.)) / 26.); vec2 f = fract((p + vec2(t * 5., -t * 3.)) / 26.) - .5; float a = ruido(g); if (a > .93) po = smoothstep(.07, .0, length(f - (vec2(ruido(g + 3.), ruido(g + 7.)) - .5) * .7)) * .35 * soma.r * 4.; }
  // a água do aquário dança no tapete da frente
  vec2 la = (p - vec2(lago.x + lago.z * .5, lago.y + lago.w + 84.)) / vec2(lago.z * .62, 74.); float perto = max(0., 1. - dot(la, la));
  if (perto > 0.) { float w = abs(sin(p.x * .052 + t * .7 + sin(p.y * .083 + t * .5) * 1.7) + sin(p.y * .071 - t * .6 + sin(p.x * .044) * 1.5)); soma += pow(max(0., 1. - w), 2.) * perto * vec3(.10, .24, .26) * mix(1.1, .5, dia); }
  float claro = 0.;
  vec3 refl = vec3(0.); for (int i = 0; i < n; i++) { float d = length((p - luz[i].xy) * vec2(1., 1.15)) / luz[i].z; float k = max(0., 1. - d); claro += k * k * luz[i].w; soma += cor[i] * k * k * luz[i].w * mix(1.0, .5, dia) * (.96 + .04 * sin(t * 7. + float(i) * 2.1));
    vec2 e2 = p - luz[i].xy; if (e2.y > 0.) refl += cor[i] * exp(-pow(e2.x / (luz[i].z * .26), 2.)) * smoothstep(0., 40., e2.y) * exp(-e2.y / 85.) * luz[i].w; }
  // poeirinha que só aparece onde há luz
  { vec2 a = p + vec2(sin(t * .21) * 14. + t * 2.4, -t * 5.), g = floor(a / 38.), f = fract(a / 38.) - .5; float q = ruido(g + 11.);
    if (q > .82) po += smoothstep(.055, .0, length(f - (vec2(ruido(g + 5.), ruido(g + 9.)) - .5) * .7)) * min(.5, claro) * (.45 + .55 * sin(t * (.6 + q) + q * 40.)) * .55 * (1. - dia * .6); }
  // o piso de madeira é encerado: devolve um reflexo comprido de telas e lâmpadas
  float madeira = smoothstep(.62, .80, c.r) * smoothstep(.12, .24, c.r - c.b) * smoothstep(.45, .6, c.g) * step(100., p.y); float veio = .72 + .28 * ruido(vec2(floor(p.x / 9.), floor(p.y / 30.)));
  soma += refl * madeira * veio * mix(.42, .2, dia);
  // sombra de quem encosta na parede e no rodapé dá volume ao ambiente
  amb *= 1. - .16 * smoothstep(150., 96., p.y) * step(95., p.y); amb *= 1. - .30 * smoothstep(-8., -220., p.y);
  c = c * amb + c * soma + brilho * mix(1.25, .6, dia) + po * vec3(1., .88, .66) + anel * vec3(1., .78, .25) * .55 * onda.w;
  // o que está em volta escurece ou clareia o ponto: dá relevo aos móveis e às pessoas
  float viz = dot(textureLod(tela, v, 4.5).rgb, vec3(.3, .59, .11)), aqui = dot(texture(tela, v).rgb, vec3(.3, .59, .11)); c *= 1. + clamp(aqui - viz, -.22, .16) * .34;
  float alto = max(c.r, max(c.g, c.b)); if (alto > .90) c *= (.90 + .10 * tanh((alto - .90) / .16)) / alto; // claro não estoura mais
  c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.08);
  if (foco.w > 0.) { vec2 fd = (p - foco.xy) * vec2(1., 1.18); float cone = smoothstep(150., 70., length(fd)); c *= mix(1., mix(.42, 1.10, cone), foco.w); c += vec3(1., .80, .45) * exp(-pow((length(fd) - 112.) / 26., 2.)) * .10 * foco.w; } // holofote em quem você procura
  vec2 m = v - .5; c *= 1. - dot(m, m) * .30;
  c = mix(c, c * c * (3. - 2. * c), .12); s = vec4(c, 1.);
}`;
const VERT = `#version 300 es
out vec2 v; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

export function criarLuz(alvo) {
  // devolve null se o computador não tiver WebGL2: aí o jogo mostra o desenho puro
  const gl = alvo.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const faz = (tipo, txt) => {
    const x = gl.createShader(tipo);
    gl.shaderSource(x, txt);
    gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(x));
      return null;
    }
    return x;
  };
  const a = faz(gl.VERTEX_SHADER, VERT),
    b = faz(gl.FRAGMENT_SHADER, FRAG);
  if (!a || !b) return null;
  const pr = gl.createProgram();
  gl.attachShader(pr, a);
  gl.attachShader(pr, b);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(pr));
    return null;
  }
  gl.useProgram(pr);
  const u = (k) => gl.getUniformLocation(pr, k),
    U = Object.fromEntries(
      ["vista", "foco", "t", "dia", "tarde", "luz", "cor", "n", "lago", "jan", "onda"].map((k) => [k, u(k)]),
    );
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform4f(U.lago, ...AQUARIO);
  gl.uniform3fv(U.jan, JANELAS.flat());
  const vl = new Float32Array(N * 4),
    vc = new Float32Array(N * 3);
  let caiu = false;
  alvo.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    caiu = true;
  });
  return (tela, vista, t, luzes, hora, onda, foco) => {
    if (caiu) return false;
    if (alvo.width !== tela.width || alvo.height !== tela.height) {
      alvo.width = tela.width;
      alvo.height = tela.height;
      gl.viewport(0, 0, tela.width, tela.height);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tela);
    gl.generateMipmap(gl.TEXTURE_2D);
    const n = Math.min(N, luzes.length);
    luzes.slice(0, n).forEach((l, i) => {
      vl.set([l.x, l.y, l.raio, l.forca], i * 4);
      vc.set(l.cor, i * 3);
    });
    const s = (a_, b_, x) => {
      x = Math.max(0, Math.min(1, (x - a_) / (b_ - a_)));
      return x * x * (3 - 2 * x);
    };
    gl.uniform4f(U.onda, onda?.x || 0, onda?.y || 0, onda?.t ?? 1, onda ? 1 : 0);
    gl.uniform4f(U.vista, vista.x, vista.y, vista.w, vista.h);
    gl.uniform4f(U.foco, foco?.x || 0, (foco?.y || 0) - 34, 0, foco?.forca || 0);
    gl.uniform1f(U.t, t);
    gl.uniform1f(U.dia, s(5, 7.5, hora) * (1 - s(17.5, 20, hora)));
    gl.uniform1f(U.tarde, s(15, 18, hora));
    gl.uniform1i(U.n, n);
    gl.uniform4fv(U.luz, vl);
    gl.uniform3fv(U.cor, vc);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}
