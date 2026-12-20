/* =========================================================
   ExcelPensa - lógica de la página
   Contenido: 1) Configuración  2) Tema  3) Navegación
   4) Fondo animado  5) Cartas  6) Ejercicios  7) Evaluación
   8) Certificado PDF  9) Envío por correo
   ========================================================= */

/* ---------- 1) CONFIGURACIÓN (edita aquí) ---------- */
const CONFIG = {
  // Rutas de las 6 imágenes de las cartas. Ejemplo: 'assets/img/que_es_excel.jpeg'. Vacío = espacio libre.
  imagenes: ['', '', '', '', '', ''],
  // Rutas o enlaces de los 3 videos. Archivo local ('assets/videos/formulas.mp4') o enlace de YouTube con /embed/ ('https://www.youtube.com/embed/ID').
  videos: ['', '', ''],
  // Credenciales PÚBLICAS de EmailJS (https://www.emailjs.com). Nunca pongas aquí la clave privada.
  emailjs: { publicKey: '', serviceId: '', templateId: '' },
  // Nombre de la variable de adjunto configurada en tu plantilla de EmailJS (Attachments > Variable Attachment).
  adjuntoVariable: 'certificado_pdf'
};

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/* ---------- 2) MODO OSCURO (se recuerda entre visitas) ---------- */
const themeBtn = $('#theme-btn');
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  themeBtn.textContent = t === 'dark' ? 'Modo claro' : 'Modo oscuro';
  try { localStorage.setItem('excelpensa-tema', t); } catch (e) {}
}
let savedTheme = 'light';
try { savedTheme = localStorage.getItem('excelpensa-tema') || 'light'; } catch (e) {}
setTheme(savedTheme);
themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

/* ---------- 3) NAVEGACIÓN ENTRE VISTAS ---------- */
function showView(id) {
  if (!document.getElementById(id)) id = 'inicio';
  $$('.view').forEach(v => v.classList.toggle('active', v.id === id));
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === id));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  history.replaceState(null, '', '#' + id);
  setTimeout(observeReveal, 60);
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-view]');
  if (t) { e.preventDefault(); showView(t.dataset.view); }
});

/* Elementos que aparecen al desplazarse */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
}), { threshold: .12 }) : null;
function observeReveal() { $$('.view.active .reveal:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in')); }

/* ---------- 4) FONDO ANIMADO ---------- */
(function background() {
  const cv = $('#bg'), ctx = cv.getContext('2d');
  const symbols = ['+', '-', '×', '÷', '=', '%', '123', '456', '789', 'Σ', 'fx', '^', '0', '7', '25'];
  let w, h, items = [];
  function resize() {
    w = cv.width = innerWidth; h = cv.height = innerHeight;
    const n = Math.min(60, Math.round(w * h / 24000));
    items = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      t: symbols[Math.floor(Math.random() * symbols.length)],
      s: 16 + Math.random() * 40,
      vy: -(.08 + Math.random() * .3), vx: (Math.random() - .5) * .2,
      a: .05 + Math.random() * .13
    }));
  }
  function frame() {
    ctx.clearRect(0, 0, w, h);
    const rgb = getComputedStyle(document.documentElement).getPropertyValue('--symbol').trim();
    for (const i of items) {
      i.x += i.vx; i.y += i.vy;
      if (i.y < -60) { i.y = h + 40; i.x = Math.random() * w; }
      if (i.x < -80) i.x = w + 40; if (i.x > w + 80) i.x = -40;
      ctx.font = '700 ' + i.s + 'px Sora, sans-serif';
      ctx.fillStyle = 'rgba(' + rgb + ',' + i.a + ')';
      ctx.fillText(i.t, i.x, i.y);
    }
    if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(frame);
  }
  resize(); addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) frame(); });
  frame();
})();

/* ---------- 5) CARTAS Y MEDIOS ---------- */
$$('.flip').forEach(c => {
  c.addEventListener('click', () => c.classList.toggle('flipped'));
  c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.classList.toggle('flipped'); } });
});
$$('.img-slot').forEach(s => {
  const src = CONFIG.imagenes[+s.dataset.img];
  if (src) s.innerHTML = '<img src="' + src + '" alt="" loading="lazy">';
});
$$('.video-slot').forEach(s => {
  const src = CONFIG.videos[+s.dataset.video];
  if (!src) return;
  s.innerHTML = /^https?:\/\//.test(src) && /embed|player/.test(src)
    ? '<iframe src="' + src + '" allowfullscreen loading="lazy" title="Video tutorial"></iframe>'
    : '<video src="' + src + '" controls preload="metadata"></video>';
});

/* ---------- 6) EJERCICIOS INTERACTIVOS ---------- */
/* Normaliza lo que escribe el estudiante: mayúsculas, sin espacios ni $, comas como punto y coma. */
const norm = v => v.toUpperCase().replace(/\s+/g, '').replace(/\$/g, '').replace(/[“”]/g, '"').replace(/,/g, ';');

const EXERCISES = {
  ex1: {
    rows: [['Concepto', 'Cantidad'], ['Lunes', '12'], ['Martes', '8'], ['Miércoles', '15'], ['Jueves', '5'], ['Total', null]],
    ans: [5, 1], numCols: [1],
    check(v) {
      const f = norm(v);
      if (/^=SUMA\(B2:B5\)$/.test(f)) return ok('Correcto. =SUMA(B2:B5) da 40, que es 12 + 8 + 15 + 5.');
      if (/^=[A-Z]\d(\+[A-Z]\d)+$/.test(f) && f.slice(1).split('+').sort().join() === 'B2,B3,B4,B5')
        return ok('Correcto. Sumaste celda por celda y funciona. La forma corta es =SUMA(B2:B5), que sirve igual con 4 o con 400 celdas.');
      if (!f) return bad('La celda está vacía. Escribe una fórmula en B6.');
      if (f[0] !== '=') return bad(/^\d+$/.test(f) ? 'Ese número sería el resultado (40), pero el ejercicio pide la fórmula. Escríbela empezando con =.' : 'Toda fórmula empieza con el signo =. Prueba con =SUMA( y luego el rango.');
      if (/^=SUMA\(/.test(f)) return bad('Vas bien con SUMA, pero revisa el rango. Los números están desde B2 hasta B5, y se escribe B2:B5.');
      return bad('Esa fórmula no suma la columna. Pista: usa SUMA con el rango de los números, entre paréntesis.');
    }
  },
  ex2: {
    rows: [['Estudiante', 'Nota', 'Resultado'], ['Ana', '8', null], ['Luis', '5', ''], ['Marta', '7', ''], ['Pedro', '9', '']],
    ans: [1, 2], numCols: [1],
    check(v) {
      const f = norm(v);
      if (/^=SI\(B2>=7;"APROBADO";"REPROBADO"\)$/.test(f)) return ok('Correcto. Ana tiene 8, la condición B2>=7 se cumple y Excel muestra Aprobado. Si la copias hacia abajo, funciona con los demás.');
      if (/^=SI\(B2<7;"REPROBADO";"APROBADO"\)$/.test(f)) return ok('Correcto. Invertiste la condición, pero el resultado es el mismo. Está bien resuelto.');
      if (!f) return bad('La celda está vacía. Escribe la fórmula en C2.');
      if (f[0] !== '=') return bad('Toda fórmula empieza con =. La estructura es =SI(condición; si_verdadero; si_falso).');
      if (!/^=SI\(/.test(f)) return bad('Aquí necesitas la función SI para tomar la decisión.');
      if (!/"/.test(f)) return bad('Los textos como Aprobado y Reprobado van entre comillas.');
      if (!/B2/.test(f)) return bad('La condición debe revisar la nota de Ana, que está en la celda B2.');
      if (/B2>7/.test(f)) return bad('Con B2>7 una nota de 7 reprobaría, pero con 7 ya se aprueba. Usa >= (mayor o igual).');
      return bad('Casi. Revisa la estructura: =SI(B2>=7;"Aprobado";"Reprobado"). Cuida los punto y coma y las comillas.');
    }
  },
  ex3: {
    rows: [['Código', 'Producto', 'Precio'], ['A101', 'Cuaderno', '2,50'], ['A102', 'Lápiz', '0,50'], ['A103', 'Borrador', '0,75'], ['A104', 'Regla', '1,20'], ['', '', ''], ['Código buscado', 'A103', ''], ['Precio', null, '']],
    ans: [7, 1], numCols: [2],
    check(v) {
      const f = norm(v);
      if (/^=BUSCARV\((B7|"A103");A2:C5;3;(FALSO|0)\)$/.test(f)) return ok('Correcto. Excel busca A103 en la primera columna y devuelve lo que hay en la columna 3 de esa fila: 0,75.');
      if (!f) return bad('La celda está vacía. Escribe la fórmula en B8.');
      if (f[0] !== '=') return bad('Toda fórmula empieza con =. La estructura es =BUSCARV(valor; tabla; columna; FALSO).');
      if (!/^=BUSCARV\(/.test(f)) return bad('Aquí necesitas la función BUSCARV para buscar en la tabla.');
      if (!/\((B7|"A103");/.test(f)) return bad('El primer dato es el valor que buscas. Aquí es el código que está en B7.');
      if (!/;A2:C5;/.test(f)) return bad('El segundo dato es la tabla completa donde se busca: A2:C5.');
      if (!/;3;/.test(f)) return bad('El precio está en la tercera columna de la tabla (Código, Producto, Precio), así que el número de columna es 3.');
      return bad('Casi. Termina con FALSO para pedir una coincidencia exacta: =BUSCARV(B7;A2:C5;3;FALSO).');
    }
  }
};
const ok = m => ({ good: true, msg: m });
const bad = m => ({ good: false, msg: m });

function buildSheet(cfg) {
  const cols = cfg.rows[0].length, L = 'ABCDEFG';
  let h = '<table class="sheet"><thead><tr><th class="rn"></th>' + [...Array(cols)].map((_, i) => '<th>' + L[i] + '</th>').join('') + '</tr></thead><tbody>';
  cfg.rows.forEach((r, ri) => {
    h += '<tr><th class="rn">' + (ri + 1) + '</th>';
    r.forEach((c, ci) => {
      if (c === null) h += '<td class="ans"><input type="text" spellcheck="false" autocomplete="off" aria-label="Celda ' + L[ci] + (ri + 1) + '"></td>';
      else h += '<td' + (ri > 0 && cfg.numCols.includes(ci) ? ' class="num"' : '') + '>' + c + '</td>';
    });
    h += '</tr>';
  });
  return h + '</tbody></table>';
}
Object.entries(EXERCISES).forEach(([id, cfg]) => {
  const box = document.getElementById(id), fb = $('.fb', box), input = () => $('input', box);
  $('[data-sheet]', box).innerHTML = buildSheet(cfg);
  const run = () => {
    const r = cfg.check(input().value);
    fb.className = 'fb'; void fb.offsetWidth;            // reinicia la animación
    fb.className = 'fb ' + (r.good ? 'ok' : 'bad'); fb.textContent = r.msg;
  };
  $('[data-check]', box).addEventListener('click', run);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') run(); });
  $('[data-reset]', box).addEventListener('click', () => { input().value = ''; fb.className = 'fb'; fb.textContent = ''; input().focus(); });
});

/* ---------- 7) EVALUACIÓN FINAL ---------- */
/* c = índice (0 a 3) de la opción correcta */
const QUESTIONS = [
  { q: '¿Qué barra muestra el contenido de la celda activa y permite editar fórmulas?', o: ['Barra de título', 'Barra de fórmulas', 'Barra de estado', 'Cinta de opciones'], c: 1 },
  { q: 'El cruce entre una fila y una columna se llama:', o: ['Rango', 'Hoja', 'Libro', 'Celda'], c: 3 },
  { q: '¿Qué símbolo se usa en Excel para multiplicar?', o: ['x', '*', '÷', '^'], c: 1 },
  { q: '¿Cuál es el resultado de escribir =2^3?', o: ['6', '5', '8', '9'], c: 2 },
  { q: '¿Con qué carácter debe empezar toda fórmula?', o: ['=', '#', '@', '/'], c: 0 },
  { q: '¿Qué función devuelve el valor más alto de un rango de celdas?', o: ['MIN', 'PROMEDIO', 'CONTAR', 'MAX'], c: 3 },
  { q: 'Si B2 vale 6, ¿qué devuelve =SI(B2>=7;"Aprobado";"Reprobado")?', o: ['Aprobado', 'Reprobado', 'Error', 'VERDADERO'], c: 1 },
  { q: 'En BUSCARV, ¿qué indica el tercer argumento?', o: ['El valor que se busca', 'La tabla donde se busca', 'La columna de la que se devuelve el dato', 'Si la coincidencia es exacta'], c: 2 },
  { q: 'VERDADERO y FALSO son datos de tipo:', o: ['Texto', 'Lógico', 'Fecha', 'Número'], c: 1 },
  { q: '¿Qué opción se usa para guardar un archivo con otro nombre o en otro formato?', o: ['Guardar como', 'Cerrar', 'Imprimir', 'Nuevo'], c: 0 }
];
const quiz = { i: 0, ans: [], student: null, score: 0, pdf: null };
const stage = id => $$('.stage').forEach(s => s.classList.toggle('active', s.id === id));

$('#data-form').addEventListener('submit', e => {
  e.preventDefault();
  const nombre = $('#f-nombre').value.trim(), apellido = $('#f-apellido').value.trim(), correo = $('#f-correo').value.trim();
  const err = $('#form-error');
  if (!nombre || !apellido) return err.textContent = 'Escribe tu nombre y tu apellido para continuar.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return err.textContent = 'El correo no parece válido. Revisa que tenga el formato nombre@dominio.com.';
  err.textContent = '';
  quiz.student = { nombre, apellido, correo }; quiz.i = 0; quiz.ans = Array(QUESTIONS.length).fill(null);
  stage('quiz'); renderQ();
});
function renderQ() {
  const q = QUESTIONS[quiz.i], n = QUESTIONS.length;
  $('#q-count').textContent = 'Pregunta ' + (quiz.i + 1) + ' de ' + n;
  $('#q-bar').style.width = (quiz.i / n * 100) + '%';
  $('#q-text').textContent = q.q;
  $('#q-options').innerHTML = '';
  q.o.forEach((t, k) => {
    const b = document.createElement('button');
    b.className = 'opt' + (quiz.ans[quiz.i] === k ? ' sel' : ''); b.textContent = t;
    b.onclick = () => { quiz.ans[quiz.i] = k; $$('.opt').forEach((x, j) => x.classList.toggle('sel', j === k)); $('#q-next').disabled = false; };
    $('#q-options').appendChild(b);
  });
  $('#q-prev').disabled = quiz.i === 0;
  $('#q-next').disabled = quiz.ans[quiz.i] === null;
  $('#q-next').textContent = quiz.i === n - 1 ? 'Finalizar' : 'Siguiente';
}
$('#q-prev').onclick = () => { if (quiz.i > 0) { quiz.i--; renderQ(); } };
$('#q-next').onclick = () => {
  if (quiz.i < QUESTIONS.length - 1) { quiz.i++; renderQ(); } else finish();
};
function finish() {
  $('#q-bar').style.width = '100%';
  const n = QUESTIONS.length;
  const good = quiz.ans.filter((a, i) => a === QUESTIONS[i].c).length;
  quiz.score = good;
  const s = quiz.student, full = s.nombre + ' ' + s.apellido, pct = Math.round(good / n * 100);
  $('#r-title').textContent = 'Resultado de ' + full;
  $('#r-score').textContent = good; $('#r-ok').textContent = good; $('#r-bad').textContent = n - good; $('#r-pct').textContent = pct + '%';
  $('#r-msg').textContent = good === 10 ? 'Perfecto, ' + s.nombre + '. No fallaste ninguna. Ya puedes presumir tu dominio de Excel.'
    : good >= 8 ? 'Muy buen trabajo, ' + s.nombre + '. Dominas lo esencial; repasa lo que fallaste y quedarás impecable.'
    : good >= 7 ? 'Aprobaste, ' + s.nombre + '. La base está sólida; vuelve a las tarjetas para reforzar los detalles.'
    : 'Todavía no llegas, ' + s.nombre + ', pero vas por buen camino. Repasa las tarjetas y los tutoriales, y vuelve a intentarlo.';
  $('#c-name').textContent = full; $('#c-score').textContent = good;
  $('#c-date').textContent = dateText(); $('#mail-fb').className = 'fb';
  quiz.pdf = null;
  stage('result');
  const ring = $('.score-ring'); ring.style.animation = 'none'; void ring.offsetWidth; ring.style.animation = '';
  const cert = $('#cert'); cert.style.animation = 'none'; void cert.offsetWidth; cert.style.animation = '';
  if (good >= 7) confetti();
}
$('#btn-retry').onclick = () => { $('#data-form').reset(); stage('data-form'); };
const dateText = () => new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#217346', '#2e9a5f', '#8fd3ae', '#f2c94c', '#ffffff'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i'); p.className = 'confetti';
    p.style.cssText = 'left:' + Math.random() * 100 + 'vw;background:' + colors[i % 5] + ';animation-duration:' + (2 + Math.random() * 2.5) + 's;animation-delay:' + Math.random() * .8 + 's';
    document.body.appendChild(p); setTimeout(() => p.remove(), 5500);
  }
}

/* ---------- 8) CERTIFICADO EN PDF ---------- */
function buildPDF() {
  if (!window.jspdf) throw new Error('No se pudo cargar la librería de PDF. Revisa tu conexión a internet.');
  const { jsPDF } = window.jspdf, d = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = 297, H = 210, G = [33, 115, 70], full = quiz.student.nombre + ' ' + quiz.student.apellido;
  d.setFillColor(...G); d.rect(0, 0, W, H, 'F');
  d.setFillColor(255, 253, 248); d.rect(8, 8, W - 16, H - 16, 'F');
  d.setDrawColor(...G); d.setLineWidth(1.2); d.rect(13, 13, W - 26, H - 26);
  d.setLineWidth(.3); d.rect(16, 16, W - 32, H - 32);
  d.setTextColor(...G); d.setFont('helvetica', 'bold'); d.setFontSize(22); d.text('ExcelPensa', W / 2, 36, { align: 'center' });
  d.setTextColor(20, 35, 27); d.setFontSize(32); d.text('CERTIFICADO DE FINALIZACIÓN', W / 2, 62, { align: 'center' });
  d.setFont('helvetica', 'normal'); d.setFontSize(14); d.text('Se otorga a', W / 2, 80, { align: 'center' });
  d.setFont('helvetica', 'bold'); d.setFontSize(30); d.setTextColor(...G); d.text(full, W / 2, 98, { align: 'center' });
  const nw = Math.min(d.getTextWidth(full) + 20, W - 60);
  d.setLineWidth(.6); d.line(W / 2 - nw / 2, 102, W / 2 + nw / 2, 102);
  d.setFont('helvetica', 'normal'); d.setFontSize(14); d.setTextColor(20, 35, 27);
  d.text(d.splitTextToSize('por haber completado el curso educativo de ExcelPensa sobre el manejo de Microsoft Excel y el desarrollo del pensamiento computacional.', 200), W / 2, 116, { align: 'center' });
  d.setFont('helvetica', 'bold'); d.text('Calificación obtenida: ' + quiz.score + ' sobre 10', W / 2, 138, { align: 'center' });
  d.setFont('helvetica', 'normal'); d.text('Fecha de realización: ' + dateText(), W / 2, 148, { align: 'center' });
  d.setLineWidth(.4); d.setDrawColor(20, 35, 27);
  d.line(45, 178, 115, 178); d.line(W - 115, 178, W - 45, 178);
  d.setFontSize(11); d.text('Firma del docente', 80, 184, { align: 'center' }); d.text('Institución educativa', W - 80, 184, { align: 'center' });
  d.setFontSize(9); d.setTextColor(110); d.text('Proyecto: ExcelPensa', W / 2, 196, { align: 'center' });
  return d;
}
const pdfName = () => 'Certificado_ExcelPensa_' + (quiz.student.nombre + '_' + quiz.student.apellido).replace(/\s+/g, '_') + '.pdf';
$('#btn-pdf').onclick = () => {
  const fb = $('#mail-fb');
  try { buildPDF().save(pdfName()); } catch (e) { setFb(fb, false, e.message); }
};

/* ---------- 9) ENVÍO POR CORREO (EmailJS) ----------
   Pasos para activarlo:
   1. Crea una cuenta en emailjs.com y conecta un servicio de correo (Gmail, Outlook...).
   2. Crea una plantilla con las variables: {{to_name}}, {{to_email}}, {{score}}, {{message}}.
      En el campo "To email" de la plantilla escribe {{to_email}}.
   3. En la pestaña Attachments de la plantilla agrega un "Variable Attachment" con el nombre
      indicado en CONFIG.adjuntoVariable (los adjuntos requieren un plan de EmailJS que los incluya).
   4. Copia tu Public Key, Service ID y Template ID en CONFIG (arriba).
   Importante: solo se usa la clave PÚBLICA. La clave privada nunca debe estar en este archivo.
   En el panel de EmailJS limita los dominios permitidos para que nadie más use tu cuenta. */
function setFb(el, good, msg) { el.className = 'fb'; void el.offsetWidth; el.className = 'fb ' + (good ? 'ok' : 'bad'); el.textContent = msg; }
$('#btn-mail').onclick = async () => {
  const fb = $('#mail-fb'), btn = $('#btn-mail'), c = CONFIG.emailjs;
  if (!c.publicKey || !c.serviceId || !c.templateId) return setFb(fb, false, 'El envío por correo aún no está configurado. Falta agregar las credenciales de EmailJS en CONFIG, dentro de script.js.');
  if (!window.emailjs) return setFb(fb, false, 'No se pudo cargar el servicio de correo. Revisa tu conexión a internet.');
  btn.disabled = true; btn.textContent = 'Enviando...';
  try {
    const s = quiz.student, dataUri = buildPDF().output('datauristring', { filename: pdfName() });
    await emailjs.send(c.serviceId, c.templateId, {
      to_name: s.nombre + ' ' + s.apellido, to_email: s.correo, score: quiz.score,
      message: 'Felicitaciones, ' + s.nombre + '. Completaste el curso ExcelPensa con una calificación de ' + quiz.score + ' sobre 10. Tu certificado va adjunto a este correo.',
      [CONFIG.adjuntoVariable]: dataUri
    }, { publicKey: c.publicKey });
    setFb(fb, true, 'Listo. El certificado fue enviado a ' + s.correo + '. Si no lo ves, revisa la carpeta de spam.');
  } catch (e) {
    setFb(fb, false, 'No se pudo enviar el correo' + (e && e.text ? ': ' + e.text : '.') + ' Descarga el PDF e inténtalo de nuevo más tarde.');
  }
  btn.disabled = false; btn.textContent = 'Enviar al correo';
};

/* ---------- Inicio ---------- */
showView((location.hash || '#inicio').slice(1));
observeReveal();
