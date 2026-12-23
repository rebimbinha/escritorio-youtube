// Ideias de exemplo por assunto. São perguntas que funcionam em qualquer canal do tema, sem inventar notícia.
const I = {
  jogos: [
    [
      "O jogo que todo mundo larga no meio",
      "Por que tanta gente desiste de jogos que ama, e o que faz alguém chegar até o fim.",
    ],
    [
      "Três detalhes que quase ninguém percebe no meu jogo favorito",
      "Coisas pequenas que os criadores esconderam e que mudam o jeito de jogar.",
    ],
    ["O primeiro jogo que me marcou", "A história de um jogo e do momento da vida em que ele apareceu."],
  ],
  historias: [
    [
      "A ilha que apareceu do nada",
      "Em 1963 o mar da Islândia começou a soltar fumaça. Pouco depois, tinha uma ilha ali.",
    ],
    [
      "O dia em que uma cidade inteira parou",
      "Um acontecimento estranho da sua região, contado como suspense.",
    ],
    ["A foto que ninguém conseguiu explicar", "Uma imagem famosa, o que diziam dela e o que era de verdade."],
  ],
  tecnologia: [
    [
      "O aparelho que você usa errado todo dia",
      "Um hábito comum com o celular e o que muda quando você faz diferente.",
    ],
    [
      "Por que as coisas ficaram tão difíceis de consertar",
      "O que tem dentro de um aparelho de hoje, comparado com um antigo.",
    ],
    ["Uma semana sem um aplicativo que eu usava todo dia", "Um teste simples com começo, meio e fim."],
  ],
  humor: [
    [
      "Coisas que todo mundo finge que entende",
      "Situações do dia a dia em que ninguém tem coragem de perguntar.",
    ],
    [
      "Tentei seguir a pior dica da internet",
      "Você testa uma dica ruim, do começo ao fim, e conta o que deu.",
    ],
    ["Tipos de pessoa em qualquer grupo", "Personagens que o público reconhece na hora."],
  ],
  educacao: [
    [
      "A explicação que faltou na escola",
      "Um assunto que muita gente decorou sem entender, explicado com um exemplo só.",
    ],
    ["Por que o céu muda de cor no fim do dia", "Uma pergunta de criança com uma resposta bonita."],
    ["O erro que quase todo iniciante comete", "O tropeço mais comum da sua área e como sair dele."],
  ],
  filmes: [
    ["A cena que mudou o filme inteiro", "Uma cena só, vista com calma: o que ela faz com quem assiste."],
    ["Por que esse vilão funciona tão bem", "O que faz um personagem ruim ser o preferido do público."],
    ["O final que dividiu todo mundo", "Os dois lados de um final polêmico, sem escolher um logo de cara."],
  ],
  comida: [
    ["O prato simples que quase todo mundo erra", "Um clássico da cozinha e o detalhe que muda tudo."],
    ["Fiz a receita da minha avó pela primeira vez", "O passo a passo, os erros e a prova no final."],
    ["O que dá para cozinhar com cinco ingredientes", "Um desafio curto, bom de assistir e de copiar."],
  ],
  outro: [
    [
      "A primeira coisa que eu queria ter ouvido sobre isso",
      "O conselho que você daria para quem está começando no seu assunto.",
    ],
    ["O maior engano sobre o que eu faço", "Uma ideia errada que muita gente tem, e como é de verdade."],
    ["Três coisas que me fizeram gostar disso", "Sua história com o assunto, em três momentos."],
  ],
};
export const ideias = (tema) =>
  (I[tema] || I.outro).map(([titulo, resumo], i) => ({
    titulo,
    resumo,
    tipo: "Ideia de exemplo",
    nota: [9, 8.5, 8][i],
    porque: "É uma pergunta que a pessoa quer ver respondida.",
    risco: "Confira os fatos antes de gravar.",
  }));
export const TREINO = {
  titulo: "Oi, esse é o meu canal",
  resumo: "Um minuto para dizer quem você é, sobre o que vai falar e por que vale a pena ficar.",
};
