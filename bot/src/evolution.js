// Cliente mínimo de Evolution Go (fork davrv93/evolution-go).
// Hay dos claves, y las dos viajan en la cabecera `apikey`:
//   - GLOBAL_API_KEY: la llave maestra. Sirve para crear y listar instancias.
//   - INSTANCE_TOKEN: la llave de UNA instancia (un número de WhatsApp). Sirve para el QR y para enviar.

const URL_EVO = process.env.EVOLUTION_URL || "http://evolution-go:8081";
const GLOBAL = process.env.GLOBAL_API_KEY || "";
const INSTANCIA = process.env.INSTANCE_NAME || "bot";
const TOKEN = process.env.INSTANCE_TOKEN || "";
const WEBHOOK = process.env.WEBHOOK_URL || "http://bot:8082/webhook";

async function pedir(ruta, { metodo = "GET", clave = TOKEN, cuerpo } = {}) {
  const r = await fetch(URL_EVO + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", apikey: clave },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30000),
  });
  const texto = await r.text();
  let json = {};
  try { json = texto ? JSON.parse(texto) : {}; } catch { json = { crudo: texto }; }
  if (!r.ok) throw new Error(`${metodo} ${ruta} → ${r.status}: ${texto.slice(0, 200)}`);
  return json;
}

/** Crea la instancia si no existe y le dice a Evolution Go a dónde avisar (el webhook). */
export async function prepararInstancia() {
  const todas = await pedir("/instance/all", { clave: GLOBAL });
  const lista = Array.isArray(todas?.data) ? todas.data : [];
  if (!lista.some((i) => i.name === INSTANCIA)) {
    await pedir("/instance/create", { metodo: "POST", clave: GLOBAL, cuerpo: { name: INSTANCIA, token: TOKEN } });
  }
  // «subscribe: ALL» = avísame de todo: mensajes, QR, conexión…
  await pedir("/instance/connect", { metodo: "POST", cuerpo: { webhookUrl: WEBHOOK, subscribe: ["ALL"] } });
}

/** ¿El número ya está vinculado? */
export async function estado() {
  const d = (await pedir("/instance/status"))?.data || {};
  return { conectado: !!(d.connected ?? d.Connected), vinculado: !!(d.loggedIn ?? d.LoggedIn) };
}

/** Imagen del QR lista para un <img>, o null si todavía no hay. */
export async function qr() {
  const d = (await pedir("/instance/qr"))?.data || {};
  const img = String(d.qrcode || "");
  if (img.startsWith("data:image")) return img;
  return img ? "data:image/png;base64," + img : null;
}

/** Envía un mensaje de texto. `numero` va con código de país y sin «+»: 51987654321 */
export function enviarTexto(numero, texto) {
  return pedir("/send/text", { metodo: "POST", cuerpo: { number: String(numero), text: String(texto) } });
}
