// Pruebas sin WhatsApp: se le pasa al bot un aviso como los de Evolution Go y se mira qué contestaría.
//     cd bot && npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { atender } from "../src/webhook.js";
import { responder } from "../src/respuestas.js";

const hola = JSON.parse(readFileSync(new URL("./webhook-hola.json", import.meta.url)));
let n = 0;
function aviso(texto, cambios = {}) {
  const a = structuredClone(hola);
  a.data.Message = { conversation: texto };
  a.data.Info.ID = "PRUEBA" + ++n;
  Object.assign(a.data.Info, cambios);
  return a;
}
function buzon() {
  const enviados = [];
  return { enviados, enviar: async (numero, texto) => { enviados.push({ numero, texto }); } };
}

test("«hola» recibe el menú en el número de quien escribió", async () => {
  const b = buzon();
  const r = await atender(aviso("Hola"), b.enviar);
  assert.equal(r.hecho, "respondido");
  assert.equal(b.enviados[0].numero, "51987654321");
  assert.match(b.enviados[0].texto, /1\. Horarios/);
});

test("la opción 1 contesta los horarios", () => {
  assert.match(responder("1").texto, /lunes a sábado/);
});

test("con tildes y mayúsculas también entiende «MENÚ»", () => {
  assert.match(responder("MENÚ").texto, /Escribe el número/);
});

test("no se contesta a sí mismo, ni a grupos, ni a estados", async () => {
  const b = buzon();
  await atender(aviso("hola", { IsFromMe: true }), b.enviar);
  await atender(aviso("hola", { IsGroup: true, Chat: "1203630@g.us" }), b.enviar);
  await atender(aviso("hola", { Chat: "status@broadcast" }), b.enviar);
  assert.equal(b.enviados.length, 0);
});

test("un aviso repetido se contesta una sola vez", async () => {
  const b = buzon(), a = aviso("hola");
  await atender(a, b.enviar);
  await atender(a, b.enviar);
  assert.equal(b.enviados.length, 1);
});

test("si llega con LID, usa el teléfono de SenderAlt", async () => {
  const b = buzon();
  await atender(aviso("hola", { Sender: "98765432101234@lid", Chat: "98765432101234@lid", SenderAlt: "51911222333:7@s.whatsapp.net" }), b.enviar);
  assert.equal(b.enviados[0].numero, "51911222333");
});

test("tras pedir una persona, el bot calla 30 minutos y luego vuelve", async () => {
  const b = buzon(), quien = { Sender: "51900000001@s.whatsapp.net", Chat: "51900000001@s.whatsapp.net" };
  const t0 = 1_000_000;
  await atender(aviso("4", quien), b.enviar, t0);
  await atender(aviso("hola", quien), b.enviar, t0 + 5 * 60_000);
  assert.equal(b.enviados.length, 1, "a los 5 minutos sigue callado");
  await atender(aviso("hola", quien), b.enviar, t0 + 31 * 60_000);
  assert.equal(b.enviados.length, 2, "a los 31 minutos vuelve a contestar");
});

test("los avisos que no son mensajes (QR, conexión) se ignoran", async () => {
  const b = buzon();
  const r = await atender({ event: "Connected", data: {} }, b.enviar);
  assert.match(r.hecho, /no es un mensaje/);
  assert.equal(b.enviados.length, 0);
});
