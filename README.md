# Bot de respuestas automáticas para Instagram

Responde al instante los mensajes directos (DM) de Instagram usando Claude (IA de Anthropic).
El bot solo usa la información que escribas en **`negocio.md`**: horarios, precios, preguntas frecuentes, etc.
Si no sabe algo, no se lo inventa: dice que una persona del equipo responderá pronto.

## Cómo funciona

1. Un cliente te escribe por Instagram.
2. Instagram avisa a este bot (webhook).
3. El bot le pide a Claude una respuesta corta basada en `negocio.md` y en la conversación reciente.
4. El bot envía la respuesta por Instagram, en segundos.

## Lo que necesitas

- Una cuenta de Instagram **profesional** (Empresa o Creador).
- Una cuenta en [developers.facebook.com](https://developers.facebook.com) (gratis).
- Una clave de la API de Claude en [platform.claude.com](https://platform.claude.com) (se paga por uso; con mensajes cortos el coste es bajo).
- Un sitio donde dejar el bot encendido 24/7 con una dirección `https://` pública (Render, Railway, Fly.io, un VPS…). Incluye un `Dockerfile`.

## Paso a paso

### 1. Rellena la información del negocio
Edita `negocio.md` con tus datos reales. Es lo más importante para que las respuestas sean buenas.

### 2. Crea la app en Meta
1. En developers.facebook.com → **Mis apps → Crear app** → tipo **Empresa**.
2. Añade el producto **Instagram** → **API con inicio de sesión de Instagram**.
3. En **Generar tokens de acceso**, conecta tu cuenta de Instagram y copia el token → `INSTAGRAM_ACCESS_TOKEN`.
4. En **Configuración de la app → Básica**, copia la **Clave secreta de la app** → `INSTAGRAM_APP_SECRET`.
5. Permisos necesarios: `instagram_business_basic` e `instagram_business_manage_messages`.

### 3. Configura las variables
Copia `.env.example` a `.env` (o ponlas como variables de entorno en tu hosting) y rellena:

| Variable | Qué es |
|---|---|
| `ANTHROPIC_API_KEY` | Clave de Claude |
| `INSTAGRAM_ACCESS_TOKEN` | Token del paso 2.3 |
| `INSTAGRAM_APP_SECRET` | Clave secreta del paso 2.4 |
| `WEBHOOK_VERIFY_TOKEN` | Una palabra secreta inventada por ti |

### 4. Pon el bot en línea
En local:
```bash
pip install -r requirements.txt
uvicorn bot.main:app --port 8000
```
En un hosting con Docker basta con desplegar este repositorio. Al abrir `https://TU-DOMINIO/` debe salir `{"ok": true}`.

### 5. Conecta el webhook
En la app de Meta → **Instagram → Configurar webhooks**:
- **URL de devolución de llamada:** `https://TU-DOMINIO/webhook`
- **Token de verificación:** el mismo `WEBHOOK_VERIFY_TOKEN`
- Suscríbete al campo **`messages`**.

En la app de Instagram del teléfono: **Configuración → Mensajes → Herramientas conectadas → Permitir acceso a los mensajes** (activado).

### 6. Prueba y publica
Mientras la app de Meta esté en **modo desarrollo**, solo responde a cuentas añadidas como probadoras de la app.
Para que responda a cualquier cliente, pasa la app a **modo en vivo** y solicita el **acceso avanzado** a `instagram_business_manage_messages` (revisión de Meta).

## Bueno saber

- Recuerda los últimos 10 mensajes de cada conversación (en memoria; se borran si el bot se reinicia).
- Si Claude falla o no está disponible, el cliente recibe: *"¡Gracias por tu mensaje! En breve una persona del equipo te responde por aquí."*
- Si el cliente manda una foto o audio sin texto, el bot responde amablemente y deriva a una persona si hace falta.
- El modelo se cambia con `CLAUDE_MODEL` (por defecto `claude-opus-5-5`).
- Instagram solo permite responder dentro de las 24 h desde el último mensaje del cliente; como el bot responde al momento, no es problema.

## Pruebas
```bash
pip install pytest
python -m pytest
```
