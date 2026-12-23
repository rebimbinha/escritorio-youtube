// Dicas do dono para cada funcionário. Entram no pedido da etapa; a IA anota no aprendizados.md do vídeo.
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { IDS, lerJson } from "./base.mjs";

export function criarDicas(arq) {
  const lista = lerJson(arq) || [];
  const grava = () => {
    mkdirSync(dirname(arq), { recursive: true });
    writeFileSync(arq, JSON.stringify(lista, null, 1));
  };
  const valem = (etapas, video) =>
    lista.filter((d) => d.ativa && etapas.includes(d.quem) && (!d.video || d.video === video));
  return {
    lista: () => lista,
    nova(quem, texto, video) {
      if (!IDS.includes(quem) || !texto) return null;
      const d = {
        id: randomUUID(),
        quem,
        texto,
        video: video || null,
        em: Date.now(),
        ativa: true,
        usos: [],
      };
      lista.unshift(d);
      grava();
      return d;
    },
    guardar(id, ativa) {
      const d = lista.find((x) => x.id === id);
      if (!d) return false;
      d.ativa = ativa;
      grava();
      return true;
    }, // nada é apagado: a dica só deixa de valer
    // o texto que vai junto do pedido; "novas" manda só as que este trabalho ainda não recebeu
    texto(etapas, video, trabalho = null) {
      const v = valem(etapas, video)
        .filter((d) => !trabalho || !d.usos.some((u) => u.trabalho === trabalho))
        .slice(0, 14);
      if (!v.length) return { txt: "", marcar() {} };
      return {
        txt: `\n\nDicas que o dono deixou para quem faz estas etapas. Valem como pedido dele: siga cada uma na etapa dela e, no fim, diga em uma linha como seguiu.\n${v.map((d) => `- ${d.quem}: ${d.texto.replace(/\s+/g, " ")}${d.video ? " (só neste vídeo)" : ""}`).join("\n")}\nSe a dica ainda não estiver nas regras do canal, anote em aprendizados.md do vídeo como pendente, para ele decidir na etapa "depois" se vira regra.`,
        marcar(id) {
          for (const d of v) d.usos = [{ trabalho: id, video, em: Date.now() }, ...d.usos].slice(0, 20);
          grava();
        },
      };
    },
  };
}
