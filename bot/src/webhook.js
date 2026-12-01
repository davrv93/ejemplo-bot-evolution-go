// El webhook es el timbre: cada vez que llega un mensaje a tu WhatsApp, Evolution Go hace
// POST /webhook con los datos. Aquí se lee ese aviso y se decide si se contesta.
import { responder } from "./respuestas.js";

// Solo estos números reciben respuesta. Vacío = responde a todos (cuidado con tu número personal).
const SOLO = new Set((process.env.SOLO_NUMEROS || "").split(",").map((n) => n.replace(/\D/g, "")).filter(Boolean));
const MINUTOS_SILENCIO = 30;

const vistos = new Set();        // ids de mensajes ya atendidos: Evolution Go puede repetir un aviso
const enSilencio = new Map();    // número → hasta cuándo calla el bot (cuando pidió hablar con una persona)

const usuario = (jid) => String(jid || "").split("@")[0].split(":")[0];

function textoDe(m = {}) {
  return String(m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || "");
}

/**
 * @param {object} aviso    el JSON que manda Evolution Go
 * @param {(numero: string, texto: string) => Promise<any>} enviar  cómo se envía la respuesta
 * @returns {Promise<{hecho: string, numero?: string, respuesta?: string}>}
 */
export async function atender(aviso, enviar, ahora = Date.now()) {
  if (aviso?.event !== "Message") return { hecho: `evento ${aviso?.event || "desconocido"}: no es un mensaje` };

  const info = aviso.data?.Info || {};
  const chat = String(info.Chat || "");
  if (info.IsFromMe) return { hecho: "lo envié yo: no me contesto a mí mismo" };
  if (info.IsGroup || chat.endsWith("@g.us")) return { hecho: "es un grupo: no contesto en grupos" };
  if (chat.endsWith("@broadcast") || chat.endsWith("@newsletter")) return { hecho: "es un estado o un canal" };

  if (info.ID) {
    if (vistos.has(info.ID)) return { hecho: "aviso repetido" };
    vistos.add(info.ID);
    if (vistos.size > 2000) vistos.delete(vistos.values().next().value);
  }

  // WhatsApp a veces identifica al contacto con un «LID» en vez del teléfono; el teléfono viene en SenderAlt
  const remitente = String(info.Sender || chat);
  const numero = usuario(remitente.endsWith("@lid") ? info.SenderAlt || info.RecipientAlt : remitente).replace(/\D/g, "");
  if (!numero) return { hecho: "no pude leer el número" };
  if (SOLO.size && !SOLO.has(numero)) return { hecho: "número fuera de SOLO_NUMEROS", numero };

  const texto = textoDe(aviso.data?.Message);
  if (!texto.trim()) return { hecho: "no es texto (audio, sticker…): no contesto", numero };

  if ((enSilencio.get(numero) || 0) > ahora) return { hecho: "conversación en manos de una persona", numero };

  const r = responder(texto);
  if (r.pasarAHumano) enSilencio.set(numero, ahora + MINUTOS_SILENCIO * 60_000);
  await enviar(numero, r.texto);
  return { hecho: "respondido", numero, respuesta: r.texto };
}
