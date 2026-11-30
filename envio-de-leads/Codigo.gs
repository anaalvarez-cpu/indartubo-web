/**
 * Indartubo · Envío de leads del formulario de la web.
 *
 * Recibe el formulario de indartubo.com.ar, guarda una fila en esta planilla (respaldo)
 * y manda un mail a ventas@. Responde {ok:true} solo si el mail salió: la web muestra el
 * "gracias" y dispara la conversión únicamente con esa respuesta.
 *
 * Se pega en: Planilla "Leads web Indartubo" > Extensiones > Apps Script.
 * Pasos completos en INSTRUCCIONES.md (misma carpeta).
 */

// ---- Configuración -----------------------------------------------------------
var MAIL_DESTINO = 'ventas@indartubo.com.ar';   // a dónde llegan los leads (separar varios con coma)
var NOMBRE_REMITENTE = 'Web Indartubo';
var HOJA = 'Leads';

var COLUMNAS = ['Fecha', 'Para qué', 'Nombre', 'WhatsApp / teléfono', 'Mail', 'Qué necesita',
                'Producto', 'Página', 'Campaña', 'Mail enviado'];

// ---- Recepción del formulario ------------------------------------------------
function doPost(e) {
  var p = (e && e.parameter) || {};

  // Campo trampa: si un robot lo completó, se responde OK sin guardar ni mandar nada.
  if (p.web) return responder(true);

  var lead = {
    tipo: limpiar(p.tipo_cliente, 40),
    nombre: limpiar(p.nombre, 100),
    telefono: limpiar(p.telefono, 30),
    email: limpiar(p.email, 150),
    consulta: limpiar(p.consulta, 2000),
    producto: limpiar(p.producto, 40),
    pagina: limpiar(p.pagina, 100),
    campania: limpiar(p.campania, 40)
  };

  // Mismos obligatorios que en la web (por si alguien manda datos sin pasar por el formulario).
  if (!lead.tipo || lead.nombre.length < 2 || lead.telefono.replace(/\D/g, '').length < 8 || lead.consulta.length < 3) {
    return responder(false, 'faltan datos');
  }

  // 1) Respaldo en la planilla (si falla, igual se intenta el mail).
  var fila = null;
  try {
    var hoja = obtenerHoja();
    hoja.appendRow([new Date(), lead.tipo, texto(lead.nombre), texto(lead.telefono), texto(lead.email), texto(lead.consulta),
                    lead.producto || 'Sin especificar', lead.pagina, lead.campania, 'Enviando…']);
    fila = hoja.getLastRow();
  } catch (err) {
    console.error('No se pudo guardar en la planilla: ' + err);
  }

  // 2) Mail a ventas. Si falla, la web muestra error y la persona puede reintentar.
  try {
    enviarMail(lead);
    marcar(fila, 'Sí');
    return responder(true);
  } catch (err) {
    console.error('No se pudo mandar el mail: ' + err);
    marcar(fila, 'NO: ' + err);
    return responder(false, 'error al enviar');
  }
}

// Abrir la URL en el navegador muestra esto (sirve para verificar que está publicado).
function doGet() {
  return ContentService.createTextOutput('Formulario de Indartubo: activo.');
}

// ---- Mail ----------------------------------------------------------------------
function enviarMail(lead) {
  var asunto = 'Pedido de presupuesto web' +
    (lead.producto ? ' · ' + lead.producto : '') + ' · ' + lead.nombre +
    (lead.tipo ? ' (' + lead.tipo.toLowerCase() + ')' : '');

  var filas = [
    ['Para qué lo necesita', lead.tipo],
    ['Nombre', lead.nombre],
    ['WhatsApp / teléfono', lead.telefono],
    ['Mail', lead.email || '(no lo dejó)'],
    ['Producto', lead.producto || 'Sin especificar'],
    ['Qué necesita', lead.consulta],
    ['Página', lead.pagina],
    ['Campaña', lead.campania || '-']
  ];

  var html = '<p>Llegó un pedido de presupuesto desde la web:</p><table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' +
    filas.map(function (f) {
      return '<tr><td style="border:1px solid #ddd;background:#f5f5f5;font-weight:bold;vertical-align:top">' + html_(f[0]) +
             '</td><td style="border:1px solid #ddd">' + html_(f[1]).replace(/\n/g, '<br>') + '</td></tr>';
    }).join('') + '</table>';
  var plano = filas.map(function (f) { return f[0] + ': ' + f[1]; }).join('\n');

  var opciones = { name: NOMBRE_REMITENTE, htmlBody: html };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) opciones.replyTo = lead.email; // "Responder" le escribe al cliente

  MailApp.sendEmail(MAIL_DESTINO, asunto, plano, opciones);
}

// ---- Prueba: ejecutar a mano desde el editor (también sirve para dar los permisos) ----
function probarEnvio() {
  var r = doPost({ parameter: {
    tipo_cliente: 'Para trabajar', nombre: 'PRUEBA (no responder)', telefono: '11 5555 5555',
    email: '', consulta: 'Esto es una prueba del formulario de la web.', producto: 'Hierros',
    pagina: '/hierros', campania: ''
  }});
  console.log(r.getContent());
}

// ---- Auxiliares --------------------------------------------------------------
function obtenerHoja() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheetByName(HOJA);
  if (!hoja) {
    hoja = libro.insertSheet(HOJA);
    hoja.appendRow(COLUMNAS);
    hoja.setFrozenRows(1);
    hoja.getRange(1, 1, 1, COLUMNAS.length).setFontWeight('bold');
  }
  return hoja;
}

function marcar(fila, estado) {
  if (!fila) return;
  try { obtenerHoja().getRange(fila, COLUMNAS.length).setValue(estado); } catch (err) { console.error(err); }
}

function responder(ok, motivo) {
  var cuerpo = { ok: ok };
  if (motivo) cuerpo.motivo = motivo;
  return ContentService.createTextOutput(JSON.stringify(cuerpo)).setMimeType(ContentService.MimeType.JSON);
}

function limpiar(v, max) { return String(v || '').trim().slice(0, max); }

// Evita que la planilla tome lo escrito como número o fórmula ("+54…", "=…").
function texto(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }

function html_(t) {
  return String(t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
