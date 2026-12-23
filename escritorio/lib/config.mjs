// Como o escritório foi aberto: ensaio ou de verdade, porta, senha desta sessão e onde os dados ficam.

import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { CANAL } from "./base.mjs";
const args = process.argv.slice(2),
  porta = args.indexOf("--porta") + 1;
export const ABRIR = args.includes("--abrir");
export const modo = args.includes("--ensaio") ? "falso" : "claude",
  ENSAIO = modo === "falso";
export const PORTA = porta ? Number(args[porta]) : ENSAIO ? 4830 : 4829;
export const URL_ = `http://127.0.0.1:${PORTA}`,
  SENHA = randomBytes(24).toString("hex");
export const DADOS = join(CANAL, ENSAIO ? ".ensaio" : ".escritorio"),
  TMP = join(DADOS, "tmp");
mkdirSync(DADOS, { recursive: true });
