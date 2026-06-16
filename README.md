# MailFlow — Email Marketing con IA

Aplicación de email marketing con asistente IA integrado (Claude de Anthropic).

## Requisitos

- Node.js 18+
- Una API key de Anthropic → https://console.anthropic.com

---

## Desarrollo local

```bash
# 1. Instalar dependencias
npm install

# 2. Crear archivo de variables de entorno
cp .env.example .env.local
# Edita .env.local y añade tu API key real

# 3. Arrancar en modo desarrollo
npm run dev
```

Abre http://localhost:5173 en el navegador.

---

## Despliegue en Vercel (recomendado)

### Opción A — Desde GitHub (más fácil)

1. Sube esta carpeta a un repositorio de GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/TU_USUARIO/mailflow.git
   git push -u origin main
   ```

2. Ve a https://vercel.com → "Add New Project" → importa el repositorio

3. En el paso de configuración, añade la variable de entorno:
   - **Nombre:** `ANTHROPIC_API_KEY`
   - **Valor:** tu API key (empieza por `sk-ant-...`)

4. Haz clic en "Deploy" → en ~60 segundos tendrás tu URL pública

### Opción B — Vercel CLI

```bash
npm install -g vercel
vercel login
vercel
# Sigue las instrucciones del asistente
# Cuando pregunte por variables de entorno, añade ANTHROPIC_API_KEY
```

---

## Estructura del proyecto

```
mailflow/
├── api/
│   └── chat.js          ← Serverless function (protege la API key)
├── src/
│   ├── main.jsx         ← Punto de entrada React
│   └── App.jsx          ← Aplicación completa
├── public/
├── index.html
├── vite.config.js
├── vercel.json
└── package.json
```

## Cómo funciona la seguridad

```
Navegador → /api/chat (Vercel) → Anthropic API
              ↑
         API key guardada
         como variable de entorno
         (nunca llega al cliente)
```

La función serverless en `api/chat.js` actúa de intermediaria:
el navegador nunca ve tu API key.

---

## Personalización

- **Colores:** busca `#534AB7` en `App.jsx` para cambiar el color principal
- **Nombre:** cambia "MailFlow" en el sidebar y en `index.html`
- **Modelo IA:** en `api/chat.js`, cambia `claude-sonnet-4-6` por otro modelo
