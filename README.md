# Juega y Gana con Doña Ana — Sandbox

Landing + backend de **prueba** para validar el flujo de venta de tickets, ventana de bloqueo por transmisión en vivo, carga manual de talonario y panel de administración. Nada aquí cobra dinero real.

## Estructura
```
├── package.json
├── server.js          # Backend Express + "base de datos" en memoria
└── public/
    ├── index.html      # Landing pública
    └── admin.html      # Panel de administración (protegido)
```

## Probar en local

1. Instala [Node.js 18+](https://nodejs.org/).
2. En la carpeta del proyecto:
   ```bash
   npm install
   npm start
   ```
3. Abre `http://localhost:3000` para la landing.
4. Abre `http://localhost:3000/admin` para el panel (te pedirá usuario/clave del navegador):
   - Usuario: `doñaana`
   - Clave: `prueba123`
5. Consola del servidor: ahí verás los "WhatsApp simulados" cada vez que se aprueba un pago o alguien intenta comprar en la ventana de bloqueo (hoy 20:00–21:00 hora Perú).

> Nota: la base de datos es **en memoria** — si reinicias el servidor, los tickets vuelven a cero.

## Subir a GitHub

```bash
git init
git add .
git commit -m "Landing de prueba - Juega y Gana con Doña Ana"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```

## Desplegar en Render

1. Entra a [render.com](https://render.com) y crea un **New Web Service**.
2. Conecta tu repositorio de GitHub.
3. Configuración:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Environment:** Node
4. Render asigna la variable `PORT` automáticamente; el `server.js` ya la usa (`process.env.PORT`).
5. Una vez desplegado, tu landing estará en la URL que Render te asigne (ej. `https://tu-app.onrender.com`) y el panel en `/admin`.

## Qué es simulado (para reemplazar antes de producción)

- **Pago Culqi Sandbox (Yape):** siempre "aprueba" si hay stock y no es la ventana de bloqueo. Falta integrar las llaves reales de Culqi.
- **Mensajes de WhatsApp:** se imprimen en la consola del servidor en vez de enviarse de verdad. Falta conectar una API de WhatsApp (ej. Twilio, WhatsApp Business API).
- **Usuario/clave del panel:** son de prueba, cámbialos antes de usar en producción.
- **Términos y condiciones:** el footer tiene un texto marcado como `[PENDIENTE — reemplazar con términos reales]`.
- **Imágenes:** son fotos de stock de Unsplash como placeholder.
