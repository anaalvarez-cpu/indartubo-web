/* Indartubo · JS compartido (sin librerías). */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Vista local: al abrir los archivos con doble clic (file://) los links "/hierros"
  // no existen como archivo; se pasan a "hierros.html". En el sitio publicado no hace nada.
  // ---------------------------------------------------------------------------
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href^="/"]').forEach(function (a) {
      var partes = a.getAttribute('href').split('#');
      var archivo = partes[0] === '/' ? 'index.html' : partes[0].slice(1) + '.html';
      a.setAttribute('href', archivo + (partes[1] ? '#' + partes[1] : ''));
    });
  }

  // Cerrar el menú mobile al tocar un link.
  document.querySelectorAll('details.menu-movil a').forEach(function (a) {
    a.addEventListener('click', function () {
      var d = a.closest('details'); if (d) d.removeAttribute('open');
    });
  });

  // ---------------------------------------------------------------------------
  // Desplegable "Productos" (escritorio). Sin JS ya abre con hover y con foco;
  // esto suma clic (aria-expanded), Esc para cerrar y cierre al hacer clic afuera.
  // ---------------------------------------------------------------------------
  document.querySelectorAll('.desplegable').forEach(function (d) {
    var boton = d.querySelector('.desplegable__boton');
    var cerrar = function () { boton.setAttribute('aria-expanded', 'false'); };
    boton.addEventListener('click', function () {
      d.classList.remove('cerrado');
      boton.setAttribute('aria-expanded', boton.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { cerrar(); d.classList.add('cerrado'); boton.focus(); }
    });
    d.addEventListener('mouseleave', function () { d.classList.remove('cerrado'); });
    d.addEventListener('focusout', function (e) {
      if (!d.contains(e.relatedTarget)) { cerrar(); d.classList.remove('cerrado'); }
    });
    document.addEventListener('click', function (e) { if (!d.contains(e.target)) cerrar(); });
  });

  // ---------------------------------------------------------------------------
  // Aparición suave al entrar en pantalla. Solo se ocultan elementos que están
  // por debajo de la pantalla al cargar: lo visible nunca parpadea y, si este
  // archivo no carga, todo el contenido se ve igual.
  // ---------------------------------------------------------------------------
  // Garantías de visibilidad (nada depende solo del IntersectionObserver):
  //  - sin JS, sin IntersectionObserver o con movimiento reducido: no se oculta nada;
  //  - respaldo por scroll: todo lo que ya entró (o quedó arriba) se muestra igual;
  //  - el mapa no se anima nunca; al imprimir se ve todo (CSS @media print).
  var reducirMovimiento = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducirMovimiento && 'IntersectionObserver' in window) {
    var SELECTOR = '.seccion h2, .seccion__bajada, .tarjeta, .nosotros__grilla > div:first-child, ' +
      '.collage__foto, .collage__dato, .ubicacion__grilla > div:first-child, .diferenciales__lista li, ' +
      '.variedad, .ficha__bloque, .otros > li, .publico, .resena';
    var pendientes = [];

    var revelar = function (el) {
      var i = pendientes.indexOf(el);
      if (i === -1) return;
      pendientes.splice(i, 1);
      observador.unobserve(el);
      el.classList.add('revelar--visible');
      el.addEventListener('transitionend', function fin(ev) {
        if (ev.propertyName !== 'opacity') return;
        el.classList.remove('revelar', 'revelar--visible');
        el.style.removeProperty('--retraso');
        el.removeEventListener('transitionend', fin);
      });
    };

    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) { if (en.isIntersecting) revelar(en.target); });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

    document.querySelectorAll(SELECTOR).forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return; // ya visible: no se toca
      var hermanos = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--retraso', (hermanos % 3) * 90 + 'ms');
      el.classList.add('revelar');
      pendientes.push(el);
      observador.observe(el);
    });

    // Respaldo: al scrollear o cambiar el tamaño, revelar lo que ya está a la vista o por encima.
    var programado = false;
    var revisar = function () {
      programado = false;
      pendientes.slice().forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) revelar(el);
      });
      if (!pendientes.length) {
        window.removeEventListener('scroll', alScrollear);
        window.removeEventListener('resize', alScrollear);
      }
    };
    var alScrollear = function () {
      if (!programado) { programado = true; requestAnimationFrame(revisar); }
    };
    window.addEventListener('scroll', alScrollear, { passive: true });
    window.addEventListener('resize', alScrollear);
  }

  var form = document.getElementById('formulario-presupuesto');
  if (!form) return;

  var campoProducto = form.elements.producto; // oculto: lo define cada página
  var boton = form.querySelector('[type="submit"]');
  var estado = form.querySelector('.formulario__estado');
  var textoBoton = boton.textContent;
  var TIEMPO_MAXIMO = 20000; // ms
  var radiosTipo = form.querySelectorAll('[name="tipo_cliente"]');
  var consulta = form.querySelector('[name="consulta"]');

  // ---------------------------------------------------------------------------
  // "¿Para qué lo necesitás?": el ejemplo del campo "¿Qué necesitás?" cambia según la
  // opción (trabajo → pedido con medidas; proyecto → "quiero techar un quincho…").
  // ---------------------------------------------------------------------------
  function actualizarEjemplo() {
    var elegido = form.querySelector('[name="tipo_cliente"]:checked');
    if (!consulta || !elegido) return;
    var ej = elegido.value === 'Para un proyecto' ? consulta.getAttribute('data-ejemplo-proyecto')
                                                   : consulta.getAttribute('data-ejemplo-trabajo');
    if (ej) consulta.setAttribute('placeholder', ej);
  }
  radiosTipo.forEach(function (r) {
    r.addEventListener('change', function () {
      actualizarEjemplo();
      validarTipo();
    });
  });

  // ---------------------------------------------------------------------------
  // Botones "Pedir precio" / "Pedir asesoramiento" (data-tipo): bajan al formulario
  // (el scroll lo hace el propio link #presupuesto) y dejan elegida la opción.
  // ---------------------------------------------------------------------------
  document.querySelectorAll('[data-tipo]').forEach(function (link) {
    link.addEventListener('click', function () {
      var valor = link.getAttribute('data-tipo');
      radiosTipo.forEach(function (r) { r.checked = (r.value === valor); });
      actualizarEjemplo();
      validarTipo();
      var campo = form.querySelector('.tipo');
      campo.classList.add('campo--resaltado');
      setTimeout(function () { campo.classList.remove('campo--resaltado'); }, 1800);
      // Foco en el formulario sin abrir el teclado del celular.
      setTimeout(function () { form.focus({ preventScroll: true }); }, 400);
    });
  });

  // ---------------------------------------------------------------------------
  // Tarjetas de variedad (páginas de producto): el link baja al formulario y acá se
  // agrega "Consulta por: [variedad]" al campo Consulta SIN borrar lo ya escrito.
  // Si ya hay una línea "Consulta por: …" al principio, se suma la variedad a esa línea.
  // ---------------------------------------------------------------------------
  document.querySelectorAll('[data-variedad]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!consulta) return;
      var variedad = link.getAttribute('data-variedad');
      var texto = consulta.value;
      var m = texto.match(/^Consulta por: ([^\n]*)/);
      if (m) {
        var lista = m[1].split(', ').filter(Boolean);
        if (lista.indexOf(variedad) === -1) lista.push(variedad);
        consulta.value = 'Consulta por: ' + lista.join(', ') + texto.slice(m[0].length);
      } else {
        consulta.value = 'Consulta por: ' + variedad + (texto ? '\n' + texto : '\n');
      }
      var campo = consulta.closest('.campo');
      campo.classList.add('campo--resaltado');
      setTimeout(function () { campo.classList.remove('campo--resaltado'); }, 1800);
      setTimeout(function () { form.focus({ preventScroll: true }); }, 400);
    });
  });

  // ---------------------------------------------------------------------------
  // Validación
  // ---------------------------------------------------------------------------
  var reglas = {
    nombre: function (v) { return v.trim().length >= 2 || 'Escribí tu nombre.'; },
    telefono: function (v) {
      if (!v.trim()) return 'Escribí tu WhatsApp o teléfono.';
      return v.replace(/\D/g, '').length >= 8 || 'Revisá el número: con código de área, al menos 8 números.';
    },
    consulta: function (v) { return v.trim().length >= 3 || 'Contanos qué necesitás.'; },
    email: function (v) { // opcional: solo se revisa si lo completan
      if (!v.trim()) return true;
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Revisá el mail: parece incompleto.';
    }
  };

  // Opción "¿Para qué lo necesitás?" (obligatoria).
  function validarTipo() {
    var ok = !!form.querySelector('[name="tipo_cliente"]:checked');
    var error = document.getElementById('f-tipo-error');
    var grupo = form.querySelector('.tipo');
    if (ok) { grupo.removeAttribute('data-invalido'); error.textContent = ''; error.hidden = true; }
    else { grupo.setAttribute('data-invalido', 'true'); error.textContent = 'Elegí para qué lo necesitás.'; error.hidden = false; }
    return ok;
  }

  function marcar(campo, mensaje) {
    var error = document.getElementById(campo.id + '-error');
    if (mensaje) {
      campo.setAttribute('aria-invalid', 'true');
      if (error) { error.textContent = mensaje; error.hidden = false; }
    } else {
      campo.removeAttribute('aria-invalid');
      if (error) { error.textContent = ''; error.hidden = true; }
    }
  }

  function validarCampo(campo) {
    var regla = reglas[campo.name];
    if (!regla) return true;
    var r = regla(campo.value);
    marcar(campo, r === true ? '' : r);
    return r === true;
  }

  Object.keys(reglas).forEach(function (nombre) {
    var campo = form.elements[nombre];
    if (!campo) return;
    campo.addEventListener('blur', function () { if (campo.value) validarCampo(campo); });
    campo.addEventListener('input', function () {
      if (campo.getAttribute('aria-invalid') === 'true') validarCampo(campo);
    });
  });

  function mostrarEstado(tipo, html) {
    estado.className = 'formulario__estado formulario__estado--' + tipo;
    estado.innerHTML = html;
    estado.hidden = false;
  }

  function escapar(t) {
    return t.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var MENSAJE_ERROR = 'No pudimos enviar tu consulta. Revisá tu conexión y probá de nuevo. ' +
    'Si sigue sin funcionar, escribinos a <a href="mailto:ventas@indartubo.com.ar">ventas@indartubo.com.ar</a>.';

  // ---------------------------------------------------------------------------
  // Envío: espera la respuesta. "Gracias" y dataLayer SOLO si el servidor confirma.
  // Si falla, no se borra nada de lo que escribió la persona.
  // ---------------------------------------------------------------------------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    estado.hidden = true;

    var primeroInvalido = validarTipo() ? null : radiosTipo[0];
    Object.keys(reglas).forEach(function (nombre) {
      var campo = form.elements[nombre];
      if (campo && !validarCampo(campo) && !primeroInvalido) primeroInvalido = campo;
    });
    if (primeroInvalido) { primeroInvalido.focus(); return; }

    // Versión de prueba (construir.py --preview): valida, pero no envía nada ni dispara el evento.
    if (form.getAttribute('data-prueba') === 'si') {
      mostrarEstado('aviso', '<strong>Esta es una versión de prueba.</strong> El formulario no envía datos. ' +
        'En el sitio publicado, la consulta llega a ventas@indartubo.com.ar.');
      estado.setAttribute('tabindex', '-1');
      estado.focus();
      return;
    }


    var endpoint = form.getAttribute('action');
    if (!endpoint) {
      console.error('Formulario sin destino: completar "form_endpoint" en fuente/config.json y correr construir.py');
      mostrarEstado('error', MENSAJE_ERROR);
      return;
    }

    // Campo trampa completado = robot: se muestra el "gracias" pero no se manda nada ni se mide.
    if (form.elements.web && form.elements.web.value) {
      form.reset();
      mostrarEstado('ok', '<strong>¡Gracias!</strong> Recibimos tu consulta.');
      return;
    }

    // Envío a Cliengo (API Siteless/contactSave), con los nombres de campo que pide Cliengo.
    // Todo lo que no tiene campo propio en Cliengo va en el mensaje, para que el vendedor lo vea
    // en el aviso de nuevo contacto y en la ficha. Se manda como formulario común
    // (application/x-www-form-urlencoded).
    var paraQue = form.querySelector('[name="tipo_cliente"]:checked').value;
    var campania = new URLSearchParams(location.search).get('para') || '';
    var mensaje = '[' + paraQue + ']' +
      (campoProducto && campoProducto.value ? ' [' + campoProducto.value + ']' : '') + ' ' +
      form.elements.consulta.value.trim() +
      '\n\nPágina: ' + decodeURIComponent(location.pathname) + (campania ? ' · Campaña: ' + campania : '');
    var datos = new URLSearchParams();
    datos.set('name', form.elements.nombre.value.trim());
    datos.set('phone', form.elements.telefono.value.trim());
    datos.set('email', form.elements.email.value.trim());
    datos.set('message', mensaje);
    datos.set('ldkCompanyId', form.getAttribute('data-cliengo-company'));
    datos.set('ldkWebsiteId', form.getAttribute('data-cliengo-website'));
    var producto = campoProducto && campoProducto.value ? campoProducto.value : 'Sin especificar';
    var tipo = form.querySelector('[name="tipo_cliente"]:checked').value === 'Para un proyecto' ? 'particular' : 'profesional';

    boton.disabled = true;
    boton.textContent = 'Enviando…';
    var control = new AbortController();
    var temporizador = setTimeout(function () { control.abort(); }, TIEMPO_MAXIMO);

    fetch(endpoint, { method: 'POST', body: datos, headers: { 'Accept': 'application/json' }, signal: control.signal })
      .then(function (r) {
        // Éxito = respuesta 2xx de Cliengo (226 incluido). Cualquier otra cosa es error.
        if (!r.ok) throw new Error('HTTP ' + r.status);
        // Si el servidor responde JSON con { ok: false }, también es error.
        return r.text().then(function (t) {
          try { var j = JSON.parse(t); if (j && j.ok === false) throw new Error('ok:false'); } catch (err) {
            if (err.message === 'ok:false') throw err;
          }
        });
      })
      .then(function () {
        var nombre = form.elements.nombre.value.trim().split(' ')[0];
        form.reset();
        if (consulta) consulta.setAttribute('placeholder', consulta.getAttribute('data-ejemplo-trabajo'));
        mostrarEstado('ok', '<strong>¡Gracias' + (nombre ? ', ' + escapar(nombre) : '') +
          '!</strong> Recibimos tu consulta. Te respondemos a la brevedad.');
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'indartubo_form_enviado', producto: producto, tipo_cliente: tipo });
      })
      .catch(function (err) {
        console.error('Error al enviar el formulario:', err);
        mostrarEstado('error', MENSAJE_ERROR);
      })
      .then(function () {
        clearTimeout(temporizador);
        boton.disabled = false;
        boton.textContent = textoBoton;
        estado.setAttribute('tabindex', '-1');
        estado.focus();
      });
  });
})();
