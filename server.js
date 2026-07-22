/**
 * Juega y Gana con Doña Ana — Backend de PRUEBA (sandbox)
 * -----------------------------------------------------------
 * Todo aquí es DATA FICTICIA para validar el flujo completo:
 * compra, ventana de bloqueo por transmisión en vivo, carga
 * manual de talonario y panel de administración.
 *
 * NADA de esto cobra dinero real. "Culqi Sandbox (Yape)" está
 * SIMULADO: siempre "aprueba" el pago si hay stock disponible
 * y no estamos en la ventana de bloqueo.
 */

const express = require("express");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ------------------------------------------------------------------
// CONFIGURACIÓN DE PRUEBA
// ------------------------------------------------------------------

const ADMIN_USER = "doñaana";
const ADMIN_PASS = "prueba123";

// Ventana de bloqueo de prueba (transmisión en vivo programada): hoy 20:00–21:00 hora Perú
const VENTANA_BLOQUEO_INICIO_HORA = 20;
const VENTANA_BLOQUEO_FIN_HORA = 21;

function ahoraPeru() {
  // Perú no usa horario de verano: UTC-5 todo el año.
  const utc = Date.now() + new Date().getTimezoneOffset() * 60000;
  return new Date(utc - 5 * 60 * 60 * 1000);
}

function enVentanaDeBloqueo() {
  const h = ahoraPeru().getHours();
  return h >= VENTANA_BLOQUEO_INICIO_HORA && h < VENTANA_BLOQUEO_FIN_HORA;
}

function fechaCierrePrueba() {
  // Mañana a las 20:00 hora Perú
  const p = ahoraPeru();
  const cierre = new Date(p);
  cierre.setDate(cierre.getDate() + 1);
  cierre.setHours(20, 0, 0, 0);
  // Convertir de "hora Perú simulada" de vuelta a un instante real en UTC-5
  return new Date(cierre.getTime() + 5 * 60 * 60 * 1000);
}

// ------------------------------------------------------------------
// "BASE DE DATOS" EN MEMORIA (se reinicia si el server se reinicia)
// ------------------------------------------------------------------

const sorteo = {
  id: "prueba-1",
  nombre: "Sorteo de prueba #1",
  premio: "Departamento de prueba - S/150,000",
  imagen:
    "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80",
  precioTicket: 2,
  metaTickets: 100,
  vendidos: 0,
  fechaCierre: fechaCierrePrueba().toISOString(),
};

const proximosPremios = [
  {
    nombre: "Departamento de prueba",
    detalle: "S/ 150,000 en zona de prueba",
    imagen:
      "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80",
  },
  {
    nombre: "Auto 0KM de prueba",
    detalle: "Sedán equipado full (ejemplo)",
    imagen:
      "https://images.unsplash.com/photo-1494905998402-395d579af36f?auto=format&fit=crop&w=800&q=80",
  },
  {
    nombre: "Efectivo de prueba",
    detalle: "S/ 10,000 en efectivo (ejemplo)",
    imagen:
      "https://images.unsplash.com/photo-1633158829585-23ba8f7c8caf?auto=format&fit=crop&w=800&q=80",
  },
];

const historialSorteos = [
  {
    fecha: "2026-06-15",
    nombre: "Sorteo de prueba — Moto 0KM",
    ganador: "J. Ejemplo P.",
    premio: "Moto 0KM (dato ficticio)",
  },
  {
    fecha: "2026-05-20",
    nombre: "Sorteo de prueba — Efectivo S/5,000",
    ganador: "M. Ejemplo R.",
    premio: "S/ 5,000 en efectivo (dato ficticio)",
  },
  {
    fecha: "2026-04-10",
    nombre: "Sorteo de prueba — Laptop + Smart TV",
    ganador: "C. Ejemplo V.",
    premio: "Laptop + Smart TV (dato ficticio)",
  },
];

const testimonios = [
  {
    nombre: "Rosa (testimonio de prueba)",
    texto:
      "Compré mis tickets desde el celular y en minutos ya tenía mis números confirmados. Súper fácil.",
  },
  {
    nombre: "Jorge (testimonio de prueba)",
    texto:
      "Me gustó poder ver el avance del sorteo en tiempo real, se siente todo más transparente.",
  },
  {
    nombre: "Karina (testimonio de prueba)",
    texto:
      "Vi la transmisión en vivo y comprobé mis números al toque desde la misma página.",
  },
];

/** @type {Array<{numero:number, nombre:string, celular:string, monto:number, origen:string, fecha:string}>} */
const tickets = [];

// ------------------------------------------------------------------
// AUTENTICACIÓN BÁSICA PARA /admin Y SUS ENDPOINTS
// ------------------------------------------------------------------

function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");

  if (scheme === "Basic" && encoded) {
    const decoded = Buffer.from(encoded, "base64").toString("utf8");
    const sep = decoded.indexOf(":");
    const user = decoded.slice(0, sep);
    const pass = decoded.slice(sep + 1);
    if (user === ADMIN_USER && pass === ADMIN_PASS) {
      return next();
    }
  }

  res.set("WWW-Authenticate", 'Basic realm="Panel Doña Ana (prueba)"');
  return res.status(401).send("Acceso restringido — panel de prueba.");
}

// ------------------------------------------------------------------
// ENDPOINTS PÚBLICOS
// ------------------------------------------------------------------

// Estado actual del sorteo (usado por el polling del frontend)
app.get("/api/estado", (req, res) => {
  res.json({
    sorteo: {
      id: sorteo.id,
      nombre: sorteo.nombre,
      premio: sorteo.premio,
      imagen: sorteo.imagen,
      precioTicket: sorteo.precioTicket,
      metaTickets: sorteo.metaTickets,
      vendidos: sorteo.vendidos,
      fechaCierre: sorteo.fechaCierre,
    },
    ventanaBloqueo: enVentanaDeBloqueo(),
    ventana: {
      inicioHoraPeru: VENTANA_BLOQUEO_INICIO_HORA,
      finHoraPeru: VENTANA_BLOQUEO_FIN_HORA,
    },
    proximosPremios,
    historialSorteos,
    testimonios,
  });
});

// Compra de tickets (simulación Culqi Sandbox / Yape)
app.post("/api/comprar", (req, res) => {
  const { nombre, celular, cantidad } = req.body || {};

  const cant = parseInt(cantidad, 10);
  if (!nombre || !celular || !cant || cant <= 0) {
    return res.status(400).json({
      success: false,
      mensaje: "Completa nombre, celular y una cantidad de tickets válida.",
    });
  }

  // 1) Ventana de bloqueo: el sorteo está en vivo, no se cobra nada.
  if (enVentanaDeBloqueo()) {
    console.log(
      `\n[SIMULACIÓN WHATSAPP] → Redirección al live\n` +
        `Para: ${celular}\n` +
        `Mensaje: "Hola ${nombre}, en este momento estamos EN VIVO con el sorteo. ` +
        `Las compras se reanudan al finalizar la transmisión. ` +
        `¡Sigue el live aquí! 🎥"\n`
    );
    return res.json({
      success: false,
      bloqueado: true,
      mensaje:
        "El sorteo está en vivo ahora mismo. Las compras se reanudan al finalizar la transmisión.",
    });
  }

  // 2) Verificar stock disponible
  const disponibles = sorteo.metaTickets - sorteo.vendidos;
  if (cant > disponibles) {
    return res.status(409).json({
      success: false,
      mensaje: `Solo quedan ${disponibles} tickets disponibles.`,
    });
  }

  // 3) Simular cobro exitoso en Culqi Sandbox (Yape)
  const monto = cant * sorteo.precioTicket;
  const numerosAsignados = [];
  for (let i = 0; i < cant; i++) {
    sorteo.vendidos += 1;
    const numero = sorteo.vendidos;
    numerosAsignados.push(numero);
    tickets.push({
      numero,
      nombre,
      celular,
      monto: sorteo.precioTicket,
      origen: "web",
      fecha: new Date().toISOString(),
    });
  }

  console.log(
    `\n[SIMULACIÓN WHATSAPP] → Pago aprobado (Culqi Sandbox / Yape)\n` +
      `Para: ${celular}\n` +
      `Mensaje: "¡Hola ${nombre}! Tu pago de S/ ${monto.toFixed(
        2
      )} fue aprobado. ` +
      `Tus números para '${sorteo.nombre}' son: ${numerosAsignados.join(
        ", "
      )}. ¡Mucha suerte! 🍀"\n`
  );

  return res.json({
    success: true,
    bloqueado: false,
    numeros: numerosAsignados,
    monto,
    mensaje: "Pago simulado aprobado. Tickets asignados correctamente.",
  });
});

// Buscador de tickets por celular
app.get("/api/buscar", (req, res) => {
  const celular = String(req.query.celular || "").trim();
  if (!celular) {
    return res.status(400).json({ success: false, mensaje: "Falta el celular a buscar." });
  }

  const encontrados = tickets
    .filter((t) => t.celular === celular)
    .map((t) => ({ numero: t.numero, fecha: t.fecha }));

  res.json({
    success: true,
    encontrado: encontrados.length > 0,
    tickets: encontrados,
  });
});

// ------------------------------------------------------------------
// ENDPOINTS DE ADMINISTRACIÓN (protegidos)
// ------------------------------------------------------------------

// Página del panel (protegida con basic auth)
app.get("/admin", requireAdminAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// Datos para el panel: lista de tickets + conteo
app.get("/api/admin/tickets", requireAdminAuth, (req, res) => {
  res.json({
    vendidos: sorteo.vendidos,
    meta: sorteo.metaTickets,
    tickets: [...tickets].sort((a, b) => b.numero - a.numero),
  });
});

// Carga manual de talonario físico — SUMA al contador pero NO dispara WhatsApp
app.post("/api/admin/carga-manual", requireAdminAuth, (req, res) => {
  const { nombre, celular, cantidad } = req.body || {};
  const cant = parseInt(cantidad, 10);

  if (!nombre || !celular || !cant || cant <= 0) {
    return res.status(400).json({
      success: false,
      mensaje: "Completa nombre, celular y una cantidad válida.",
    });
  }

  const disponibles = sorteo.metaTickets - sorteo.vendidos;
  if (cant > disponibles) {
    return res.status(409).json({
      success: false,
      mensaje: `Solo quedan ${disponibles} tickets disponibles.`,
    });
  }

  const numerosAsignados = [];
  for (let i = 0; i < cant; i++) {
    sorteo.vendidos += 1;
    const numero = sorteo.vendidos;
    numerosAsignados.push(numero);
    tickets.push({
      numero,
      nombre,
      celular,
      monto: sorteo.precioTicket,
      origen: "talonario",
      fecha: new Date().toISOString(),
    });
  }

  // Nota: a propósito NO se imprime ningún log de WhatsApp aquí.
  console.log(
    `[CARGA MANUAL] ${cant} ticket(s) del talonario físico registrados para ${nombre} (${celular}). Números: ${numerosAsignados.join(", ")}`
  );

  res.json({
    success: true,
    numeros: numerosAsignados,
    mensaje: "Tickets del talonario cargados correctamente.",
  });
});

// ------------------------------------------------------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🎟️  Juega y Gana con Doña Ana (SANDBOX) escuchando en puerto ${PORT}`);
  console.log(`   Panel admin: /admin  (usuario: ${ADMIN_USER} / clave: ${ADMIN_PASS})`);
  console.log(`   Ventana de bloqueo de prueba: ${VENTANA_BLOQUEO_INICIO_HORA}:00–${VENTANA_BLOQUEO_FIN_HORA}:00 hora Perú\n`);
});
