# Bot de WhatsApp de ejemplo con Evolution Go

Un bot pequeño que contesta por WhatsApp con un menú: horarios, precios, ubicación y «hablar con una
persona». No usa inteligencia artificial ni claves de pago: son reglas que tú escribes. Sirve para entender
cómo se conecta un programa a WhatsApp antes de ponerle un modelo.

Usa [Evolution Go](https://github.com/davrv93/evolution-go), el mismo servicio de la sesión 3 del curso.

<img src="docs/img/conversacion.png" alt="Conversación de ejemplo: la persona escribe hola y el bot contesta con el menú de la bodega" width="340">

*Ilustración: los textos son los que devuelve el bot de este ejemplo.*

## Cómo funciona

![Esquema: WhatsApp le pasa el mensaje a Evolution Go, Evolution Go avisa a tu bot por el webhook y tu bot contesta con /send/text](docs/img/como-funciona.png)

El webhook es un timbre: cuando llega un mensaje, Evolution Go «toca el timbre» de tu bot con los datos del
mensaje. Tu bot decide qué contestar y le pide a Evolution Go que lo envíe.

## Qué necesitas

- **Docker Desktop** abierto.
- **Un número de WhatsApp de pruebas.** No uses tu número personal: el bot contesta a quien le escriba, y
  WhatsApp puede suspender números que parezcan automáticos.
- Un segundo celular (o un amigo) para escribirle al número de pruebas.

## Ponerlo en marcha

1. **Crea tu archivo de claves.** Copia `.env.example` como `.env` y cambia los tres valores. Cada clave
   puede ser cualquier texto largo; este comando te da una:

   ```bash
   cp .env.example .env
   openssl rand -hex 16     # córrelo tres veces y pega cada resultado en .env
   ```

2. **Levanta todo.** La primera vez compila Evolution Go y tarda varios minutos.

   ```bash
   docker compose up -d --build
   ```

3. **Vincula el número.** Abre <http://localhost:18082>. Aparece un código QR: en el celular de pruebas ve a
   WhatsApp → Dispositivos vinculados → Vincular un dispositivo, y escanéalo. La página cambia a «Número
   vinculado».

   | Antes de escanear | Después |
   |---|---|
   | <img src="docs/img/vincular-qr.png" alt="Página con el código QR y los tres pasos para vincular" width="300"> | <img src="docs/img/numero-vinculado.png" alt="Página que dice Número vinculado" width="300"> |

   El código de la imagen es un dibujo de muestra. El tuyo será distinto y cambia cada pocos segundos.

4. **Pruébalo.** Desde otro celular, escribe `hola` al número de pruebas. El bot contesta con el menú.

Para ver qué está pasando: `docker compose logs -f bot`. Para apagarlo: `docker compose down`.

## Cambiar lo que contesta

Todo está en un solo archivo: [`bot/src/respuestas.js`](bot/src/respuestas.js). Cambia el nombre del
negocio, el menú y los textos, y vuelve a levantar solo el bot:

```bash
docker compose up -d --build bot
```

## Limitar a quién le contesta

En `.env`, pon en `SOLO_NUMEROS` los números que sí pueden recibir respuesta, con código de país y
separados por coma:

```
SOLO_NUMEROS=51987654321,51911222333
```

Con ese valor vacío, el bot le contesta a cualquiera que escriba. Mientras pruebas, déjalo con tu número.

## Probar sin WhatsApp

Las pruebas le pasan al bot un aviso igual a los de Evolution Go y revisan qué contestaría. No envían nada
a WhatsApp. Necesitas Node 20 o más nuevo:

```bash
cd bot
npm test
```

También puedes tocar el timbre a mano con el bot encendido:

```bash
curl -X POST localhost:18082/webhook -H 'Content-Type: application/json' -d @bot/pruebas/webhook-hola.json
```

Ese aviso viene del número ficticio 51987654321, así que Evolution Go intentará escribirle a ese número.
Cambia el número del archivo por el tuyo antes de probarlo así.

## Qué hay en cada archivo

| Archivo | Para qué |
|---|---|
| `docker-compose.yml` | Las tres piezas: la base de datos, Evolution Go y el bot |
| `bot/src/respuestas.js` | **Lo que el bot contesta. Es el que vas a editar.** |
| `bot/src/webhook.js` | Lee el aviso y decide si se contesta (ignora grupos, estados y mensajes propios) |
| `bot/src/evolution.js` | Las llamadas a Evolution Go: crear la instancia, pedir el QR, enviar texto |
| `bot/src/index.js` | El servidor: la página del QR y la ruta `/webhook` |
| `bot/pruebas/` | Pruebas y un aviso de ejemplo |

## Reglas que ya trae el bot

- No se contesta a sí mismo, ni contesta en grupos, estados o canales.
- Si Evolution Go repite un aviso, el mensaje se contesta una sola vez.
- Solo contesta texto. Audios, stickers y fotos sin texto se ignoran.
- Si la persona elige «hablar con una persona», el bot calla 30 minutos en ese chat para que contestes tú.

## Si algo falla

| Qué ves | Qué hacer |
|---|---|
| La página dice «Evolution Go todavía está arrancando» por más de 2 minutos | `docker compose logs evolution-go` y revisa que las claves de `.env` no tengan espacios |
| Se queda en «Preparando el código QR…» | `docker compose restart evolution-go` y recarga la página. Si sigue igual, en los registros busca `Client outdated (405)`: significa que hay que actualizar Evolution Go (`docker compose build --no-cache evolution-go`) |
| El QR se escanea pero el bot no contesta | Revisa `SOLO_NUMEROS` y mira `docker compose logs -f bot` mientras escribes |
| `docker compose up` dice que falta una clave | No creaste `.env` o dejaste un valor vacío |

## Siguiente paso

Cuando esto funcione, cambia `responder()` de `respuestas.js` para que llame a un modelo en lugar de usar
reglas. El resto (webhook, envío, QR) queda igual: esa es la gracia de separar las piezas.
