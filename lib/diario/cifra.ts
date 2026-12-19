import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

const MAGIA = "Somini1";
const SAL = "Somini-dados-v1";
let chavePronta: Buffer | null = null;

export function chaveDosDados(): Buffer {
  if (chavePronta) return chavePronta;
  const direta = process.env.DATA_KEY?.trim();
  if (direta) {
    const buf = Buffer.from(direta, "base64");
    if (buf.length !== 32) throw new Error("DATA_KEY precisa ter 32 bytes em base64.");
    chavePronta = buf;
    return buf;
  }
  const segredo = process.env.AUTH_SECRET;
  if (!segredo?.trim()) throw new Error("DATA_KEY ou AUTH_SECRET é obrigatório para cifrar o caderno.");
  chavePronta = scryptSync(segredo, SAL, 32);
  return chavePronta;
}

export function cifrar(texto: string, chave: Buffer = chaveDosDados()): Buffer {
  return cifrarBytes(Buffer.from(texto, "utf8"), chave);
}

export function decifrar(arquivo: Buffer, chave: Buffer = chaveDosDados()): string {
  return decifrarBytes(arquivo, chave).toString("utf8");
}

export function cifrarBytes(bytes: Buffer, chave: Buffer = chaveDosDados()): Buffer {
  const iv = randomBytes(12);
  const cifra = createCipheriv("aes-256-gcm", chave, iv);
  const corpo = Buffer.concat([cifra.update(bytes), cifra.final()]);
  const tag = cifra.getAuthTag();
  return Buffer.concat([Buffer.from(MAGIA), iv, tag, corpo]);
}

const MAGIA_LEGADA = "YOKA1";

export function decifrarBytes(arquivo: Buffer, chave: Buffer = chaveDosDados()): Buffer {
  let deslocamento: number;
  if (arquivo.subarray(0, MAGIA.length).toString("utf8") === MAGIA) {
    deslocamento = MAGIA.length;
  } else if (arquivo.subarray(0, MAGIA_LEGADA.length).toString("utf8") === MAGIA_LEGADA) {
    deslocamento = MAGIA_LEGADA.length;
  } else {
    throw new Error("Caderno ilegível.");
  }
  const iv = arquivo.subarray(deslocamento, deslocamento + 12);
  const tag = arquivo.subarray(deslocamento + 12, deslocamento + 28);
  const corpo = arquivo.subarray(deslocamento + 28);
  const cifra = createDecipheriv("aes-256-gcm", chave, iv);
  cifra.setAuthTag(tag);
  return Buffer.concat([cifra.update(corpo), cifra.final()]);
}

export function textoClaro(bruto: Buffer): boolean {
  const inicio = bruto.subarray(0, 1).toString("utf8");
  return inicio === "{" || inicio === " " || inicio === "\n" || inicio === "\r";
}
