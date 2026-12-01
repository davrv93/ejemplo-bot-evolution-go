// ─────────────────────────────────────────────────────────────────────────────
// ESTE ES EL ARCHIVO QUE VAS A CAMBIAR.
// Aquí vive lo que el bot contesta. No hay inteligencia artificial: son reglas.
// Cambia los textos por los de tu negocio y vuelve a levantar el bot:
//     docker compose up -d --build bot
// ─────────────────────────────────────────────────────────────────────────────

export const NEGOCIO = "Bodega Don Lenin";

const MENU = `Hola, soy el asistente de *${NEGOCIO}*. ¿En qué te ayudo?

1. Horarios
2. Precios
3. Ubicación
4. Hablar con una persona

Escribe el número de la opción.`;

const OPCIONES = {
  "1": "Atendemos de lunes a sábado, de 8:00 a. m. a 9:00 p. m. Los domingos, de 9:00 a. m. a 1:00 p. m.",
  "2": "Estos son algunos precios:\n• Arroz (kg): S/ 4,50\n• Azúcar (kg): S/ 4,20\n• Aceite (1 L): S/ 9,90\n\nEscribe *menú* para volver.",
  "3": "Estamos en Av. Ejemplo 123, a media cuadra del parque. Escribe *menú* para volver.",
};

/**
 * Decide qué contestar.
 * @param {string} texto  lo que escribió la persona
 * @returns {{ texto: string, pasarAHumano?: boolean }}
 */
export function responder(texto) {
  const t = texto.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); // sin tildes

  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|menu|inicio|empezar)\b/.test(t)) return { texto: MENU };
  if (OPCIONES[t]) return { texto: OPCIONES[t] };
  if (t === "4" || /\b(persona|humano|asesor|vendedor)\b/.test(t)) {
    return { texto: "Listo. Una persona te va a escribir por este chat. El asistente queda en silencio por 30 minutos.", pasarAHumano: true };
  }
  if (/\b(gracias|chau|adios|hasta luego)\b/.test(t)) return { texto: "¡Gracias por escribir! Cuando quieras, escribe *menú*." };

  return { texto: "No entendí ese mensaje. Escribe *menú* para ver las opciones." };
}
