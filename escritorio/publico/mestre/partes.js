// As partes da conversa com o Mestre, as cores e os assuntos para escolher.

export const PARTES = [
  ["Chegada", ["oi", "nivel"]],
  ["Seu canal", ["livre", "entendi", "tema", "publico", "aparecer", "tamanho", "tom", "nome"]],
  ["Ferramentas", ["ia", "ferramentas"]],
  ["Referências", ["canais"]],
  ["Aula rápida", ["aula"]],
  ["Seu estilo", ["estudo", "guia"]],
  ["Sua equipe", ["equipe", "primeiro"]],
];
// telas que não fazem parte do caminho: só abrem se a pessoa quiser mexer
export const EXTRAS = ["capas", "movimento", "sons", "ritmo", "cartela", "capa"];
export const PASSOS = PARTES.flatMap(([, p]) => p),
  CORES = [
    ["#19a583", "Verde"],
    ["#2f7de1", "Azul"],
    ["#7a52d6", "Roxo"],
    ["#e0457b", "Rosa"],
    ["#ee4b2b", "Vermelho"],
    ["#f58220", "Laranja"],
    ["#f2b705", "Amarelo"],
    ["#3a3f4b", "Grafite"],
  ];
export const TEMAS = [
  ["jogos", "Jogos"],
  ["historias", "Histórias e curiosidades"],
  ["tecnologia", "Tecnologia"],
  ["humor", "Humor"],
  ["educacao", "Ensinar algo"],
  ["filmes", "Filmes e séries"],
  ["comida", "Comida"],
  ["outro", "Outro assunto"],
];
// quem entra no escritório depois de cada parte
export const CHEGAM = {
  tema: ["pauta"],
  aparecer: ["roteiro"],
  nome: ["encaixe"],
  ia: ["depois", "personagem"],
  canais: ["inserts"],
  aula: ["montagem", "motion", "som"],
  estudo: ["thumb"],
};
