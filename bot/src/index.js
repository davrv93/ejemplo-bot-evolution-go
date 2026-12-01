// Servidor del bot. Sin librerías: solo Node 22.
//   GET  /            página para vincular el número (QR) y ver el estado
//   GET  /api/estado  ¿está vinculado?
//   GET  /api/qr      imagen del QR
//   POST /webhook     aquí «toca el timbre» Evolution Go cuando llega un mensaje
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import * as evo from "./evolution.js";
import { atender } from "./webhook.js";
import { NEGOCIO } from "./respuestas.js";

const PUERTO = Number(process.env.PORT || 8082);
const json = (res, codigo, dato) => res.writeHead(codigo, { "Content-Type": "application/json" }).end(JSON.stringify(dato));

async function cuerpo(req) {
  let crudo = "";
  for await (const trozo of req) crudo += trozo;
  try { return JSON.parse(crudo || "{}"); } catch { return {}; }
}

createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/webhook") {
      const aviso = await cuerpo(req);
      json(res, 200, { ok: true });            // se contesta enseguida; el trabajo sigue después
      const r = await atender(aviso, evo.enviarTexto);
      if (r.hecho === "respondido") console.log(`→ ${r.numero}: ${r.respuesta.split("\n")[0]}`);
      return;
    }
    if (req.url === "/api/estado") return json(res, 200, { negocio: NEGOCIO, ...(await evo.estado()) });
    if (req.url === "/api/qr") return json(res, 200, { imagen: await evo.qr() });
    if (req.url === "/") {
      const html = await readFile(new URL("../public/index.html", import.meta.url));
      return res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html);
    }
    json(res, 404, { error: "no encontrado" });
  } catch (e) {
    console.error("error:", e.message);
    if (!res.headersSent) json(res, 502, { error: e.message });
  }
}).listen(PUERTO, () => console.log(`bot escuchando en el puerto ${PUERTO}`));

// Evolution Go tarda unos segundos en arrancar: se reintenta hasta que conteste.
(async () => {
  for (let intento = 1; intento <= 60; intento++) {
    try {
      await evo.prepararInstancia();
      console.log("instancia lista y webhook configurado");
      return;
    } catch (e) {
      if (intento % 5 === 1) console.log(`esperando a Evolution Go… (${e.message.slice(0, 80)})`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  console.error("Evolution Go no respondió. Revisa: docker compose logs evolution-go");
})();
