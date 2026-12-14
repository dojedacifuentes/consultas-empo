/* Ventanilla de EMPO · dashboard. Lee window.VENTANILLA (datos.js, que escribe validar.py) y dibuja todo.
   Todo texto que viene de los datos entra con textContent: nunca como HTML. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var MODULOS = {
    1: 'Introducción a la IA generativa y prompt básico',
    2: 'Comunicación y redacción profesional',
    3: 'Investigación y análisis de información',
    4: 'Contenido visual, sonoro y audiovisual',
    5: 'Automatización de tareas repetitivas',
    6: 'Taller de IA generativa para entornos laborales',
    0: 'El curso en general'
  };
  var ORDEN_MOD = [1, 2, 3, 4, 5, 6, 0];
  /* Cuatro estados en orden: un solo color de la marca, de claro a oscuro; «todavía no empiezo» va sin color. */
  var VAN = [
    { k: 'al_dia', n: 'Al día', color: '#9FD0FA', tinta: '#04132B' },
    { k: 'algun_atraso', n: 'Con algún atraso, pero avanzando', color: '#3D9BE9', tinta: '#04132B' },
    { k: 'bastante_atrasado', n: 'Bastante atrasado o atrasada', color: '#1F6FB2', tinta: '#FFFFFF' },
    { k: 'no_empiezo', n: 'Todavía no empiezo', color: 'rgba(255,255,255,.17)', tinta: '#EEF3FA' }
  ];
  var ETIQ = {
    plenaria: { n: 'A la plenaria', ic: 'plenaria' },
    escrita: { n: 'Respuesta escrita', ic: 'escrita' },
    equipo: { n: 'Para el equipo', ic: 'equipo', soloEquipo: true },
    sospechoso: { n: 'Apartada', nn: 'Apartadas', ic: 'apartada', soloEquipo: true }
  };
  var S = { vista: location.hash === '#equipo' ? 'equipo' : 'proyectar', etiqueta: 'todas', modulo: null, abiertas: {}, tablas: {} };
  var firma = '';
  var sinMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(s, r) { return (r || document).querySelector(s); }

  function h(tag, attrs) {
    var e = document.createElement(tag), k, i, c;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k) || attrs[k] == null || attrs[k] === false) continue;
        if (k === 'class') e.className = attrs[k];
        else if (k === 'text') e.textContent = attrs[k];
        else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
        else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
      }
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) e.appendChild(typeof x === 'object' ? x : document.createTextNode(String(x))); });
      else e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    }
    return e;
  }

  function ic(nombre) {
    var s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
    s.setAttribute('class', 'ic');
    s.setAttribute('aria-hidden', 'true');
    u.setAttribute('href', '#i-' + nombre);
    s.appendChild(u);
    return s;
  }

  function pers(n) { return n === 1 ? '1 persona' : n + ' personas'; }
  function pct(n, total) { return total ? Math.round(n / total * 100) : 0; }
  function modCorto(m) { return m ? 'Módulo ' + m : 'Curso en general'; }

  /* ---------- tooltip: el mismo dato que ya está escrito, a mano del cursor o del teclado ---------- */
  var tip = $('#tip');
  function mostrarTip(valor, etiqueta, x, y) {
    tip.textContent = '';
    tip.appendChild(h('b', { text: valor }));
    tip.appendChild(document.createTextNode(etiqueta));
    tip.hidden = false;
    var w = tip.offsetWidth, alto = tip.offsetHeight;
    var izq = Math.max(8, Math.min(x + 14, window.innerWidth - w - 8));
    var arr = y - alto - 14;
    if (arr < 8) arr = y + 20;
    tip.style.left = izq + 'px';
    tip.style.top = arr + 'px';
  }
  function ocultarTip() { tip.hidden = true; }
  function conTip(el, valor, etiqueta) {
    el.addEventListener('pointermove', function (e) { mostrarTip(valor, etiqueta, e.clientX, e.clientY); });
    el.addEventListener('pointerleave', ocultarTip);
    el.addEventListener('focus', function () { var r = el.getBoundingClientRect(); mostrarTip(valor, etiqueta, r.left + r.width / 2, r.top); });
    el.addEventListener('blur', ocultarTip);
    return el;
  }

  /* ---------- botón «Ver tabla»: cada gráfico tiene su tabla equivalente ---------- */
  function botonTabla(caja, clave) {
    var b = h('button', { class: 'btn-suave', type: 'button', 'aria-pressed': S.tablas[clave] ? 'true' : 'false' }, ic('tabla'), h('span', { text: S.tablas[clave] ? 'Ver gráfico' : 'Ver tabla' }));
    if (S.tablas[clave]) caja.classList.add('con-tabla');
    b.addEventListener('click', function () {
      S.tablas[clave] = !S.tablas[clave];
      caja.classList.toggle('con-tabla', S.tablas[clave]);
      b.setAttribute('aria-pressed', S.tablas[clave] ? 'true' : 'false');
      b.lastChild.textContent = S.tablas[clave] ? 'Ver gráfico' : 'Ver tabla';
    });
    return b;
  }
  function tabla(cabeceras, filas) {
    var t = h('table', { class: 'tabla-datos' }), tr = h('tr');
    cabeceras.forEach(function (c, i) { tr.appendChild(h('th', { text: c, class: i ? 'num' : null, scope: 'col' })); });
    t.appendChild(h('thead', null, tr));
    var tb = h('tbody');
    filas.forEach(function (f) {
      var r = h('tr');
      f.forEach(function (c, i) { r.appendChild(h('td', { text: String(c), class: i ? 'num' : null })); });
      tb.appendChild(r);
    });
    t.appendChild(tb);
    return t;
  }

  /* La cifra sube contando. Si la pestaña está en segundo plano la animación no corre: el valor final se fija igual. */
  function contar(el, hasta) {
    if (sinMovimiento || !document.body.classList.contains('inicio') || hasta < 2 || document.hidden) { el.textContent = hasta; return; }
    var t0 = null, dur = 800, listo = false;
    el.textContent = '0';
    function paso(t) {
      if (listo) return;
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(hasta * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(paso); else listo = true;
    }
    requestAnimationFrame(paso);
    setTimeout(function () { listo = true; el.textContent = hasta; }, dur + 200);
  }

  /* ---------- cabecera: estado de los datos ---------- */
  function estado(D) {
    var caja = $('#estado');
    caja.textContent = '';
    if (!D) return;
    if (D.modo === 'ensayo') caja.appendChild(h('span', { class: 'pastilla alerta' }, ic('alerta'), 'Ensayo · datos inventados'));
    if (D.revisado) caja.appendChild(h('span', { class: 'pastilla ok' }, ic('check'), 'Revisado por una persona'));
    else caja.appendChild(h('span', { class: 'pastilla alerta', title: 'Falta que una persona revise las respuestas antes de compartirlas' }, ic('reloj'), 'Falta la revisión humana'));
  }

  /* ---------- fila de cifras ---------- */
  function cifra(i, rotulo, valor, nota, extra) {
    var num = h('span');
    var v = h('p', { class: 'valor' }, num, extra && extra.de != null ? h('small', { text: 'de ' + extra.de }) : null);
    var caja = h('section', { class: 'vidrio cifra entra' + (extra && extra.hero ? ' hero' : ''), style: '--i:' + i },
      h('p', { class: 'rotulo', text: rotulo }), v);
    contar(num, valor);
    if (extra && extra.alerta) caja.appendChild(h('p', { class: 'estado-alerta' }, ic('alerta'), extra.alerta));
    caja.appendChild(h('p', { class: 'nota', text: nota }));
    return caja;
  }
  function cifras(D) {
    var van = D.como_van, total = D.respuestas;
    var piden = Math.max(0, total - (D.sin_peticion || 0));
    var apoyo = van.bastante_atrasado + van.no_empiezo;
    var au = D.auditoria || { revisadas: 0, devueltas: 0 };
    var fila = h('div', { class: 'cifras' });
    fila.appendChild(cifra(0, 'Respondieron', total, total === 1 ? 'persona, de forma anónima' : 'personas, de forma anónima', { hero: true }));
    fila.appendChild(cifra(1, 'Piden ayuda', piden, piden === 1 ? 'persona pide ayuda con algo del curso' : 'personas piden ayuda con algo del curso', { de: total }));
    fila.appendChild(cifra(2, 'Necesitan apoyo', apoyo, 'van bastante atrasadas o todavía no empiezan', { de: total, alerta: apoyo ? 'Conviene acompañarlas' : null }));
    fila.appendChild(cifra(3, 'Devolvió la segunda IA', au.devueltas, au.revisadas ? 'respuestas devueltas y corregidas antes de mostrarse' : 'sin respuestas que revisar', { de: au.revisadas }));
    fila.appendChild(h('section', { class: 'vidrio empo-caja entra', style: '--i:4' },
      h('img', { src: 'img/empo-cafe.webp', alt: 'EMPO, el robot del curso, con una taza de café', width: '150', height: '150' }),
      h('p', { class: 'globo' }, h('b', { text: 'EMPO dice' }), total === 1 ? 'Leí la única respuesta. De nada.' : 'Leí las ' + total + ' respuestas. Todas. De nada.')));
    return fila;
  }

  /* ---------- cómo va el grupo ---------- */
  function comoVan(D) {
    var total = D.respuestas, van = D.como_van;
    var panel = h('section', { class: 'vidrio panel entra', style: '--i:5' });
    var graf = h('div', { class: 'grafico' });
    var barra = h('div', { class: 'seg', role: 'group', 'aria-label': 'Cómo va el grupo con las tareas, de ' + pers(total) });
    var ley = h('div', { class: 'leyenda' });
    VAN.forEach(function (o, i) {
      var n = van[o.k] || 0, p = pct(n, total);
      if (n) {
        var b = h('span', { class: 'seg-b', tabindex: '0', role: 'img', 'aria-label': o.n + ': ' + pers(n) + ', ' + p + ' %',
          style: 'flex:' + n + ' 1 0%;background:' + o.color + ';color:' + o.tinta + ';--i:' + i }, h('span', { text: p + ' %' }));
        conTip(b, pers(n) + ' · ' + p + ' %', o.n);
        barra.appendChild(b);
      }
      ley.appendChild(h('div', { class: 'ley' }, h('i', { class: 'muestra', style: 'background:' + o.color }), h('b', { text: o.n }), h('span', { text: pers(n) })));
    });
    graf.appendChild(barra);
    graf.appendChild(ley);
    panel.appendChild(h('div', { class: 'panel-cab' },
      h('div', null, h('h2', { text: 'Cómo va el grupo con las tareas' }), h('p', { class: 'sub', text: 'Lo que marcó cada persona al comenzar la clase.' })),
      h('div', { class: 'acciones' }, botonTabla(panel, 'van'))));
    panel.appendChild(graf);
    panel.appendChild(tabla(['Cómo va', 'Personas', 'Porcentaje'], VAN.map(function (o) { return [o.n, van[o.k] || 0, pct(van[o.k] || 0, total) + ' %']; })));
    return panel;
  }
  /* El porcentaje se escribe dentro del bloque solo si cabe; si no, queda en la leyenda, el tooltip y la tabla. */
  function ajustarBloques() {
    Array.prototype.forEach.call(document.querySelectorAll('.seg-b'), function (b) {
      var t = b.firstElementChild;
      if (!t) return;
      t.hidden = false;
      if (t.offsetWidth + 20 > b.clientWidth) t.hidden = true;
    });
  }

  /* ---------- ayuda pedida ---------- */
  function visibles(D) {
    return (D.ayuda || []).map(function (a, i) { return { a: a, i: i }; }).filter(function (x) {
      return ETIQ[x.a.etiqueta] && (S.vista === 'equipo' || !ETIQ[x.a.etiqueta].soloEquipo);
    });
  }
  function ayuda(D) {
    var todas = visibles(D);
    if (S.etiqueta !== 'todas' && !todas.some(function (x) { return x.a.etiqueta === S.etiqueta; })) S.etiqueta = 'todas';
    var porEtiqueta = todas.filter(function (x) { return S.etiqueta === 'todas' || x.a.etiqueta === S.etiqueta; });
    if (S.modulo !== null && !porEtiqueta.some(function (x) { return x.a.modulo === S.modulo; })) S.modulo = null;
    var lista = porEtiqueta.filter(function (x) { return S.modulo === null || x.a.modulo === S.modulo; });

    var panel = h('section', { class: 'vidrio panel entra', id: 'ayuda', style: '--i:6' });
    var algunaAbierta = lista.some(function (x) { return S.abiertas[x.i]; });
    var abrir = h('button', { class: 'btn-suave', type: 'button' }, ic('flecha'), h('span', { text: algunaAbierta ? 'Cerrar todas' : 'Abrir todas' }));
    abrir.addEventListener('click', function () {
      lista.forEach(function (x) { S.abiertas[x.i] = !algunaAbierta; });
      refrescarAyuda();
    });
    panel.appendChild(h('div', { class: 'panel-cab' },
      h('div', null, h('h2', { text: 'En qué piden ayuda' }), h('p', { class: 'sub', text: 'Cada respuesta sale del contenido del curso y pasó por la revisión de una segunda IA.' })),
      h('div', { class: 'acciones' }, lista.length ? abrir : null)));

    /* una sola fila de filtros, arriba de todo lo que filtra */
    var filtros = h('div', { class: 'filtros', role: 'group', 'aria-label': 'Filtrar la ayuda pedida' });
    function filtro(clave, nombre, n, icono) {
      var b = h('button', { class: 'filtro', type: 'button', 'aria-pressed': S.etiqueta === clave ? 'true' : 'false' }, icono ? ic(icono) : null, nombre, h('i', { text: n }));
      b.addEventListener('click', function () { S.etiqueta = clave; refrescarAyuda(); });
      return b;
    }
    filtros.appendChild(filtro('todas', 'Todas', todas.length));
    Object.keys(ETIQ).forEach(function (k) {
      var n = todas.filter(function (x) { return x.a.etiqueta === k; }).length;
      if (n) filtros.appendChild(filtro(k, ETIQ[k].nn || ETIQ[k].n, n, ETIQ[k].ic));
    });
    if (S.modulo !== null) {
      var q = h('button', { class: 'filtro quitar', type: 'button', 'aria-label': 'Quitar el filtro de ' + modCorto(S.modulo) }, modCorto(S.modulo), ic('cerrar'));
      q.addEventListener('click', function () { S.modulo = null; refrescarAyuda(); });
      filtros.appendChild(q);
    }
    filtros.appendChild(h('span', { class: 'cuenta', role: 'status', text: lista.length === todas.length ? (todas.length === 1 ? '1 tema' : todas.length + ' temas') : lista.length + ' de ' + todas.length + ' temas' }));
    panel.appendChild(filtros);

    var grid = h('div', { class: 'ayuda-grid' });

    /* por módulo: barras de un solo color; tocar una filtra las tarjetas */
    var bloque = h('div', { class: 'bloque' });
    var mods = h('div', { class: 'mods grafico' + (S.modulo !== null ? ' eligiendo' : '') });
    var sumas = {}, maximo = 1;
    ORDEN_MOD.forEach(function (m) {
      sumas[m] = porEtiqueta.filter(function (x) { return x.a.modulo === m; }).reduce(function (s, x) { return s + (x.a.personas || 0); }, 0);
      if (sumas[m] > maximo) maximo = sumas[m];
    });
    ORDEN_MOD.forEach(function (m, i) {
      var n = sumas[m];
      var b = h('button', { class: 'mod', type: 'button', 'aria-pressed': S.modulo === m ? 'true' : 'false', disabled: n ? null : true,
        'aria-label': modCorto(m) + ', ' + MODULOS[m] + ': ' + pers(n) },
        h('span', { class: 'mod-n', text: modCorto(m) }),
        h('span', { class: 'pista' }, h('i', { class: 'relleno', style: '--v:' + (n / maximo) + ';--i:' + i })),
        h('span', { class: 'mod-v', text: n }));
      if (n) {
        conTip(b, pers(n), MODULOS[m]);
        b.addEventListener('click', function () { S.modulo = S.modulo === m ? null : m; ocultarTip(); refrescarAyuda(); });
      } else { b.style.opacity = '.45'; b.style.cursor = 'default'; }
      mods.appendChild(b);
    });
    bloque.appendChild(h('div', { class: 'bloque-cab' }, h('h3', { text: 'Personas que piden ayuda, por módulo' }), botonTabla(bloque, 'mods')));
    bloque.appendChild(h('p', { class: 'sub', text: 'Toca un módulo para ver solo sus temas.' }));
    bloque.appendChild(mods);
    bloque.appendChild(tabla(['Módulo', 'Personas'], ORDEN_MOD.map(function (m) { return [modCorto(m) + ' · ' + MODULOS[m], sumas[m]]; })));
    grid.appendChild(bloque);

    var tarjetas = h('div', { class: 'tarjetas' });
    if (!lista.length) tarjetas.appendChild(h('p', { class: 'sin-nada', text: 'Nadie pidió ayuda con esto. EMPO lo agradece.' }));
    lista.forEach(function (x) { tarjetas.appendChild(tarjeta(x.a, x.i)); });
    grid.appendChild(tarjetas);
    panel.appendChild(grid);
    return panel;
  }

  function tarjeta(a, i) {
    var e = ETIQ[a.etiqueta], abierta = !!S.abiertas[i], idc = 'cuerpo-' + i;
    var art = h('article', { class: 'tarjeta', 'data-etiqueta': a.etiqueta });
    var chips = h('div', { class: 'chips' },
      h('span', { class: 'chip ' + a.etiqueta }, ic(e.ic), e.n),
      h('span', { class: 'chip', text: modCorto(a.modulo) + (a.tema && a.modulo ? ' · ' + a.tema : '') }),
      h('span', { class: 'chip', text: pers(a.personas || 0) }));
    var cab = h('button', { class: 'tarjeta-cab', type: 'button', 'aria-expanded': abierta ? 'true' : 'false', 'aria-controls': idc },
      chips, h('h3', { text: a.grupo || '' }), h('span', { class: 'flecha' }, ic('flecha')));
    var cuerpo = h('div', { class: 'tarjeta-cuerpo' });
    var pliegue = h('div', { class: 'tarjeta-pliegue' + (abierta ? ' abierta' : ''), id: idc }, h('div', null, cuerpo));
    if (!abierta) pliegue.firstChild.setAttribute('inert', '');

    if (a.etiqueta === 'plenaria' || a.etiqueta === 'escrita') {
      if (a.empo) cuerpo.appendChild(h('div', { class: 'empo-dice' },
        h('img', { src: 'img/empo-cafe.webp', alt: '', width: '52', height: '52' }),
        h('p', null, h('b', { text: 'EMPO dice' }), a.empo)));
      if (a.respuesta) cuerpo.appendChild(h('p', { class: 'resp', text: a.respuesta }));
      if (a.pasos && a.pasos.length) cuerpo.appendChild(h('ol', { class: 'pasos' }, a.pasos.map(function (p) { return h('li', null, h('span', { text: String(p).replace(/^\s*\d+[.)]\s*/, '') })); })));
      if (a.cierre) cuerpo.appendChild(h('p', { class: 'cierre' }, ic('alerta'), h('span', { text: a.cierre })));
      if (a.prompt) {
        var copiar = h('button', { class: 'btn-suave', type: 'button' }, ic('copiar'), h('span', { text: 'Copiar' }));
        copiar.addEventListener('click', function () {
          copiarTexto(a.prompt, function (ok) {
            copiar.lastChild.textContent = ok ? 'Copiado' : 'No se pudo copiar';
            setTimeout(function () { copiar.lastChild.textContent = 'Copiar'; }, 1800);
          });
        });
        cuerpo.appendChild(h('div', { class: 'prompt' }, h('div', { class: 'prompt-cab' }, h('span', { class: 'rotulo', text: 'Prompt para probar' }), copiar), h('pre', { text: a.prompt })));
      }
      cuerpo.appendChild(h('div', { class: 'segun' },
        h('p', { class: 'rotulo' }, ic('libro'), 'Según el curso'),
        h('p', { class: 'base', text: a.base || '' }),
        a.cita ? h('blockquote', { text: '«' + String(a.cita).replace(/^[«"“]+|[»"”]+$/g, '') + '»' }) : null));
      if (a.auditoria === 'corregido') cuerpo.appendChild(h('p', { class: 'audit corregida' }, ic('corregida'), h('span', { text: 'La segunda IA la devolvió y se corrigió' + (a.motivo ? ': ' + a.motivo : '.') })));
      else cuerpo.appendChild(h('p', { class: 'audit' }, ic('check'), h('span', { text: 'La segunda IA la revisó contra el contenido del curso y la aprobó.' })));
    } else {
      cuerpo.appendChild(h('p', { class: 'nota-equipo', text: a.nota || '' }));
      cuerpo.appendChild(h('p', { class: 'audit' }, ic(e.ic), h('span', { text: a.etiqueta === 'equipo' ? 'El contenido del curso no lo resuelve: lo ve el equipo.' : 'No se respondió: quedó apartada para que la mire el equipo.' })));
    }

    cab.addEventListener('click', function () {
      var ab = !S.abiertas[i];
      S.abiertas[i] = ab;
      cab.setAttribute('aria-expanded', ab ? 'true' : 'false');
      pliegue.classList.toggle('abierta', ab);
      if (ab) pliegue.firstChild.removeAttribute('inert'); else pliegue.firstChild.setAttribute('inert', '');
      var btn = $('#ayuda .acciones .btn-suave span');
      if (btn) btn.textContent = document.querySelector('.tarjeta-cab[aria-expanded="true"]') ? 'Cerrar todas' : 'Abrir todas';
    });
    art.appendChild(cab);
    art.appendChild(pliegue);
    return art;
  }

  function copiarTexto(texto, listo) {
    function plan2() {
      var t = h('textarea', { style: 'position:fixed;left:-9999px;top:0' });
      t.value = texto;
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      t.remove();
      listo(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(function () { listo(true); }, plan2);
    else plan2();
  }

  /* ---------- vista del equipo: lo que gustó, lo que piden mejorar y lo que queda para el equipo ---------- */
  function opiniones(titulo, sub, lista, color, clave, i) {
    var panel = h('section', { class: 'vidrio panel entra', style: '--i:' + i });
    var ops = h('div', { class: 'ops grafico' });
    var maximo = Math.max.apply(null, [1].concat((lista || []).map(function (o) { return o.personas || 0; })));
    (lista || []).forEach(function (o, k) {
      var fila = h('div', { class: 'op', tabindex: '0', role: 'img', 'aria-label': o.tema + ': ' + pers(o.personas) },
        h('span', { class: 'op-n', text: o.tema }),
        h('span', { class: 'op-b' }, h('span', { class: 'pista' }, h('i', { class: 'relleno', style: '--v:' + ((o.personas || 0) / maximo) + ';--color:' + color + ';--i:' + k })), h('span', { class: 'mod-v', text: o.personas })));
      conTip(fila, pers(o.personas), o.tema);
      ops.appendChild(fila);
    });
    if (!lista || !lista.length) ops.appendChild(h('p', { class: 'sin-nada', text: 'Nadie escribió nada aquí.' }));
    panel.appendChild(h('div', { class: 'panel-cab' }, h('div', null, h('h2', { text: titulo }), h('p', { class: 'sub', text: sub })), h('div', { class: 'acciones' }, botonTabla(panel, clave))));
    panel.appendChild(ops);
    panel.appendChild(tabla(['Tema', 'Personas'], (lista || []).map(function (o) { return [o.tema, o.personas]; })));
    return panel;
  }
  function equipo(D) {
    var frag = document.createDocumentFragment();
    frag.appendChild(h('p', { class: 'rot-equipo' }, ic('equipo'), 'Solo para el equipo'));
    var grid = h('div', { class: 'equipo-grid' });
    grid.appendChild(opiniones('Lo que les ha gustado', 'Personas que lo mencionan.', D.gusto, '#3D9BE9', 'gusto', 7));
    grid.appendChild(opiniones('Lo que piden mejorar', 'Con sus palabras, sin suavizar.', D.mejorar, '#F2557A', 'mejorar', 8));
    var p = h('section', { class: 'vidrio panel entra', style: '--i:9' });
    p.appendChild(h('div', { class: 'panel-cab' }, h('div', null, h('h2', { text: 'Para resolver o confirmar' }), h('p', { class: 'sub', text: 'Lo que el curso no responde y decide una persona.' }))));
    var ul = h('ul', { class: 'lista-equipo' });
    (D.equipo || []).forEach(function (t) { ul.appendChild(h('li', null, ic('alerta'), h('span', { text: t }))); });
    if (!D.equipo || !D.equipo.length) ul.appendChild(h('li', null, ic('check'), h('span', { text: 'Nada pendiente.' })));
    p.appendChild(ul);
    grid.appendChild(p);
    frag.appendChild(grid);
    return frag;
  }

  function pie(D) {
    var p = $('#pie');
    p.textContent = '';
    if (!D) return;
    var t = 'Actualizado el ' + (D.actualizado || '') + '. Respuestas anónimas del formulario del taller' + (D.modo === 'ensayo' ? ' (ensayo con respuestas inventadas)' : '') +
      '. Las respuestas las escribió una IA usando solo el contenido del curso; una segunda IA las revisó. ' +
      (D.revisado ? 'Una persona las revisó y aprobó el ' + (D.aprobado_el || '') + '.' : 'Falta que una persona las revise antes de compartirlas.');
    p.appendChild(document.createTextNode(t));
  }

  function vacio() {
    return h('section', { class: 'vidrio vacio' },
      h('img', { src: 'img/empo-critico.webp', alt: 'EMPO mirando con ojo crítico', width: '220', height: '220' }),
      h('h2', { text: 'Todavía no hay respuestas procesadas' }),
      h('p', { text: 'Cuando la tarea de EMPO lea el formulario, esta página se actualiza sola. EMPO dice: «No me apuren».' }));
  }

  /* ---------- armado ---------- */
  function refrescarAyuda() {
    var viejo = $('#ayuda'), D = window.VENTANILLA;
    if (!viejo || !D) return;
    var nuevo = ayuda(D);
    nuevo.classList.remove('entra');
    viejo.parentNode.replaceChild(nuevo, viejo);
  }
  function botonesVista() {
    Array.prototype.forEach.call(document.querySelectorAll('#vista button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-vista') === S.vista ? 'true' : 'false');
    });
    document.body.setAttribute('data-vista', S.vista);
  }
  function render(primera) {
    var D = window.VENTANILLA, app = $('#app');
    document.body.classList.toggle('inicio', !!primera);
    app.textContent = '';
    botonesVista();
    if (!D || !D.respuestas) { estado(null); pie(null); app.appendChild(vacio()); return; }
    estado(D);
    app.appendChild(cifras(D));
    app.appendChild(comoVan(D));
    app.appendChild(ayuda(D));
    if (S.vista === 'equipo') app.appendChild(equipo(D));
    pie(D);
    requestAnimationFrame(ajustarBloques);
    if (primera) setTimeout(function () { document.body.classList.remove('inicio'); }, 2200);
  }
  function firmar() { var D = window.VENTANILLA; return D ? [D.generado, D.revisado, D.actualizado, D.respuestas].join('|') : ''; }

  Array.prototype.forEach.call(document.querySelectorAll('#vista button'), function (b) {
    b.addEventListener('click', function () {
      S.vista = b.getAttribute('data-vista');
      try { history.replaceState(null, '', S.vista === 'equipo' ? '#equipo' : location.pathname + location.search); } catch (err) { /* archivo local: no importa */ }
      render(false);
    });
  });
  window.addEventListener('resize', ajustarBloques);
  window.addEventListener('scroll', ocultarTip, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarBloques);

  firma = firmar();
  render(true);

  /* La página se actualiza sola cuando la tarea deja datos nuevos (cada 20 segundos mira datos.js). */
  var aviso = $('#aviso');
  setInterval(function () {
    var s = document.createElement('script');
    s.src = 'datos.js?t=' + Date.now();
    s.onload = function () {
      s.remove();
      var f = firmar();
      if (f === firma) return;
      firma = f;
      S.abiertas = {}; S.modulo = null; S.etiqueta = 'todas';
      render(true);
      aviso.classList.add('visible');
      setTimeout(function () { aviso.classList.remove('visible'); }, 3200);
    };
    s.onerror = function () { s.remove(); };
    document.head.appendChild(s);
  }, 20000);
})();
