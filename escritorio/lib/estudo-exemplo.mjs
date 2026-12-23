// O resultado que o ensaio mostra. Não descreve nenhum canal de verdade: é só o formato do que a pessoa vai receber.
const i = (id, regra, porque) => ({ id, regra, porque, de: "exemplo" });
export const EXEMPLO = {
  resumo:
    "Isto é um exemplo: no ensaio eu não entro no YouTube. Na versão de verdade, cada linha abaixo sai do que eu vi nos canais que você citou, com o minuto em que aparece.",
  itens: [
    i(
      "gancho",
      "A frase mais forte vem nos primeiros 5 segundos, já com a imagem que prova. Umas 12 trocas de imagem nos primeiros 30 segundos.",
      "Quem chegou entende na hora por que vale ficar.",
    ),
    i(
      "fala",
      "Frases curtas, umas 150 palavras por minuto, com uma pausa de meio segundo antes de cada virada.",
      "Parece conversa, não leitura.",
    ),
    i(
      "apoio",
      "Toda coisa citada aparece: foto, mapa, print. Entra na palavra exata, não depois.",
      "A pessoa vê em vez de imaginar.",
    ),
    i(
      "cortes",
      "Uma imagem fica uns 3 segundos. Em momento sério, até 8. Nenhum silêncio maior que 1 segundo sem motivo.",
      "O ritmo muda junto com a história.",
    ),
    i(
      "camera",
      "Zoom bem lento, de 100% a 106%, enquanto a imagem está na tela. Um zoom rápido só na frase mais forte.",
      "Dá vida até para foto parada.",
    ),
    i(
      "motion",
      "Nome, data e número entram em 8 quadros, passam um pouco do ponto e voltam. Uma cor de destaque só.",
      "O olho vai direto para o que importa.",
    ),
    i(
      "vfx",
      "Tremor ou clarão no máximo uma vez por minuto, sempre em uma virada.",
      "Raro, o efeito continua forte.",
    ),
    i(
      "som",
      "Música bem abaixo da voz. Some antes da frase mais importante. Cada letra que entra tem um som curto.",
      "O silêncio avisa que vem coisa boa.",
    ),
    i(
      "legenda",
      "Só nas frases de impacto, com duas ou três palavras por vez, no meio de baixo da tela.",
      "Dá para acompanhar sem som.",
    ),
    i(
      "capas",
      "Um rosto ou objeto grande, fundo simples e no máximo 3 palavras.",
      "Entende em um segundo, até no celular.",
    ),
  ],
  ritmo: "medio",
  cartela: "impacto",
  capa: "grande",
};
