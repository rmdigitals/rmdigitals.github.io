/* Citalink · tarjeta digital · logica compartida por todas las tarjetas */
(function () {
  "use strict";
  var D = JSON.parse(document.getElementById("datos").textContent);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var CLAVES = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];
  var NOMBRES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  /* ---------- fecha y hora en la zona del negocio ---------- */
  function ahoraNegocio() {
    var p = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: D.zonaHoraria, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var fecha = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
    return { fecha: fecha, min: (+p.hour % 24) * 60 + (+p.minute) };
  }
  function aMin(h) { var a = h.split(":"); return +a[0] * 60 + +a[1]; }
  function hora12(m) {
    var h = Math.floor(m / 60), mm = m % 60, s = h >= 12 ? "pm" : "am";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ":" + (mm < 10 ? "0" : "") + mm + " " + s;
  }
  function iso(f) { return f.toISOString().slice(0, 10); }
  function sumarDias(f, n) { var x = new Date(f); x.setUTCDate(x.getUTCDate() + n); return x; }
  /* devuelve la lista de turnos del dia en minutos: [[600,840],[900,1110]] o null si cierra */
  function rango(f) {
    if (D.diasCerrados.indexOf(iso(f)) >= 0) return null;
    var rs = D.horario[CLAVES[f.getUTCDay()]] || [];
    if (!rs.length) return null;
    return rs.map(function (r) { return [aMin(r[0]), aMin(r[1])]; });
  }

  /* ---------- estado abierto / cerrado ---------- */
  (function estado() {
    var el = $(".estado"); if (!el) return;
    var a = ahoraNegocio(), rs = rango(a.fecha) || [], txt = null;
    rs.forEach(function (r) { if (!txt && a.min >= r[0] && a.min < r[1]) { el.classList.add("abierto"); txt = "Abierto · cierra " + hora12(r[1]); } });
    if (!txt) {
      var luego = rs.filter(function (r) { return r[0] > a.min; })[0];
      if (luego) txt = (rs[0][0] < a.min ? "Cerrado · regresa " : "Cerrado · abre hoy ") + hora12(luego[0]);
    }
    if (!txt) {
      txt = "Cerrado";
      for (var i = 1; i <= 7; i++) {
        var f = sumarDias(a.fecha, i), rr = rango(f);
        if (rr) { txt = "Cerrado · abre " + (i === 1 ? "mañana" : NOMBRES[f.getUTCDay()]) + " " + hora12(rr[0][0]); break; }
      }
    }
    $("span", el).textContent = txt;
    var hoy = $('.dia[data-d~="' + CLAVES[a.fecha.getUTCDay()] + '"]'); if (hoy) hoy.classList.add("hoy");
  })();

  /* ---------- pestanas de servicios ---------- */
  $$(".pestana").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".pestana").forEach(function (x) { x.setAttribute("aria-selected", x === b); });
      $$(".grupo").forEach(function (g) { g.classList.toggle("activo", g.id === b.getAttribute("aria-controls")); });
    });
  });

  /* ---------- aviso corto ---------- */
  var tAviso;
  function aviso(t) {
    var a = $(".aviso"); a.textContent = t; a.classList.add("ver");
    clearTimeout(tAviso); tAviso = setTimeout(function () { a.classList.remove("ver"); }, 2200);
  }

  /* ---------- hojas ---------- */
  var velo = $(".velo"), abierta = null;
  function abrir(id) {
    cerrar(); abierta = document.getElementById(id);
    abierta.classList.add("abierta"); velo.classList.add("abierto");
    document.body.style.overflow = "hidden";
  }
  function cerrar() {
    if (abierta) abierta.classList.remove("abierta");
    velo.classList.remove("abierto"); abierta = null;
    document.body.style.overflow = "";
  }
  velo.addEventListener("click", cerrar);
  $$(".cerrar").forEach(function (b) { b.addEventListener("click", cerrar); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { cerrar(); cerrarFoto(); } });

  /* ---------- compartir y QR ---------- */
  $$("[data-compartir]").forEach(function (b) {
    b.addEventListener("click", function () {
      var url = location.href.split("#")[0];
      if (navigator.share) {
        navigator.share({ title: D.nombre, text: D.nombre + " · " + D.giro, url: url }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { aviso("Link copiado"); });
      }
    });
  });
  $$("[data-qr]").forEach(function (b) { b.addEventListener("click", function () { abrir("hoja-qr"); }); });
  /* agenda externa (Google Calendar u otra) */
  $$("[data-agenda-ext]").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = $("#hoja-ext iframe"); if (f && !f.getAttribute("src")) f.setAttribute("src", f.dataset.src);
      abrir("hoja-ext");
    });
  });

  /* ---------- fotos ---------- */
  var visor = $(".foto-grande");
  function cerrarFoto() { if (visor) visor.classList.remove("abierta"); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".galeria button");
    if (b && visor) { $("img", visor).src = $("img", b).src; visor.classList.add("abierta"); }
  });
  if (visor) visor.addEventListener("click", cerrarFoto);

  /* ---------- agenda (solo plan completa) ---------- */
  var hojaCita = document.getElementById("hoja-cita");
  if (hojaCita) {
    var sel = { servicio: null, dia: null, hora: null };
    var listaServ = $("#op-servicios"), listaDias = $("#op-dias"), listaHoras = $("#op-horas");
    var nombre = $("#cita-nombre"), btnEnviar = $("#cita-enviar"), resumen = $("#cita-resumen");

    D.servicios.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "op"; b.setAttribute("aria-pressed", "false"); b.dataset.i = i;
      b.innerHTML = "<span>" + s.n + (s.min ? "<br><small>" + s.min + " min</small>" : "") + "</span>" + (s.p != null ? "<b>$" + s.p + "</b>" : "");
      b.addEventListener("click", function () { elegirServicio(i); });
      listaServ.appendChild(b);
    });

    function elegirServicio(i) {
      sel.servicio = D.servicios[i];
      $$(".op", listaServ).forEach(function (x) { x.setAttribute("aria-pressed", +x.dataset.i === i); });
      $("#paso-dia").classList.remove("bloqueado");
      pintarDias(); pintarHoras(); actualizar();
    }

    function pintarDias() {
      listaDias.innerHTML = "";
      var a = ahoraNegocio();
      for (var i = 0; i < D.agenda.diasAdelante; i++) {
        var f = sumarDias(a.fecha, i), r = rango(f);
        var b = document.createElement("button");
        b.type = "button"; b.className = "dia-op"; b.dataset.f = iso(f);
        b.setAttribute("aria-pressed", sel.dia === iso(f));
        b.innerHTML = "<small>" + (i === 0 ? "Hoy" : i === 1 ? "Mañ" : CORTOS[f.getUTCDay()]) + "</small><b>" + f.getUTCDate() + "</b>";
        if (!r || !horasDe(f).length) b.disabled = true;
        b.addEventListener("click", (function (ff) { return function () { elegirDia(ff); }; })(f));
        listaDias.appendChild(b);
      }
    }

    function horasDe(f) {
      var rs = rango(f); if (!rs) return [];
      var a = ahoraNegocio(), dur = sel.servicio && sel.servicio.min ? sel.servicio.min : D.agenda.intervalo, out = [];
      var minimo = iso(f) === iso(a.fecha) ? a.min + D.agenda.anticipacionMin : -1;
      rs.forEach(function (r) {
        for (var m = r[0]; m + dur <= r[1]; m += D.agenda.intervalo) if (m >= minimo) out.push(m);
      });
      return out;
    }

    function elegirDia(f) {
      sel.dia = iso(f); sel.fechaObj = f; sel.hora = null;
      $$(".dia-op", listaDias).forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.f === sel.dia); });
      $("#paso-hora").classList.remove("bloqueado");
      pintarHoras(); actualizar();
    }

    function pintarHoras() {
      listaHoras.innerHTML = "";
      if (!sel.dia) { listaHoras.innerHTML = '<p class="sin-horas">Primero elige el día.</p>'; return; }
      var hs = horasDe(sel.fechaObj);
      if (!hs.length) { listaHoras.innerHTML = '<p class="sin-horas">Ya no hay horas este día.</p>'; return; }
      hs.forEach(function (m) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "hora"; b.textContent = hora12(m).replace(" ", "");
        b.setAttribute("aria-pressed", sel.hora === m);
        b.addEventListener("click", function () {
          sel.hora = m;
          $$(".hora", listaHoras).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
          $("#paso-nombre").classList.remove("bloqueado");
          actualizar();
        });
        listaHoras.appendChild(b);
      });
    }

    function fechaLarga(f) { return NOMBRES[f.getUTCDay()] + " " + f.getUTCDate() + " de " + MESES[f.getUTCMonth()]; }

    function mensaje() {
      return "Hola " + D.nombre + ", " + D.fraseCita + ":\n\n" +
        "• " + D.etiqueta + ": " + sel.servicio.n + (sel.servicio.p != null ? " ($" + sel.servicio.p + ")" : "") + "\n" +
        "• Día: " + fechaLarga(sel.fechaObj) + "\n" +
        "• Hora: " + hora12(sel.hora) + "\n" +
        "• Nombre: " + nombre.value.trim() + "\n\n" +
        "¿Me la confirman?";
    }

    function actualizar() {
      var listo = sel.servicio && sel.dia && sel.hora !== null && nombre.value.trim().length > 1;
      btnEnviar.setAttribute("aria-disabled", !listo);
      btnEnviar.href = listo ? "https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(mensaje()) : "#";
      var partes = [];
      if (sel.servicio) partes.push("<b>" + sel.servicio.n + "</b>");
      if (sel.dia) partes.push(fechaLarga(sel.fechaObj));
      if (sel.hora !== null) partes.push(hora12(sel.hora));
      resumen.innerHTML = partes.length ? partes.join(" · ") : "Elige servicio, día y hora.";
    }
    nombre.addEventListener("input", actualizar);
    btnEnviar.addEventListener("click", function (e) {
      if (btnEnviar.getAttribute("aria-disabled") === "true") { e.preventDefault(); aviso("Te falta elegir algo"); }
    });

    $$("[data-cita]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = b.getAttribute("data-cita");
        if (i !== "") elegirServicio(+i);
        abrir("hoja-cita");
      });
    });
    pintarDias(); pintarHoras(); actualizar();
  }

  /* ---------- tarjeta: voltear para ver el QR y moverse con el dedo o el mouse ---------- */
  var t3d = $(".tarjeta-3d");
  if (t3d) {
    var girada = false, rx = 0, ry = 0;
    function pintar() { t3d.style.transform = "rotateX(" + rx + "deg) rotateY(" + ((girada ? 180 : 0) + ry) + "deg)"; }
    function voltear() { girada = !girada; t3d.classList.toggle("volteada", girada); pintar(); var h = $(".voltear-hint"); if (h) h.textContent = girada ? "Que lo escaneen con la cámara · toca para regresar" : "Toca la tarjeta para ver su QR y compartirla en persona"; }
    t3d.addEventListener("click", voltear);
    t3d.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); voltear(); } });
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      t3d.addEventListener("pointermove", function (e) {
        var b = t3d.getBoundingClientRect();
        ry = ((e.clientX - b.left) / b.width - .5) * 14 * (girada ? -1 : 1);
        rx = -((e.clientY - b.top) / b.height - .5) * 12;
        t3d.style.setProperty("--bx", ((e.clientX - b.left) / b.width * 100) + "%");
        t3d.style.setProperty("--by", ((e.clientY - b.top) / b.height * 100) + "%");
        pintar();
      });
      t3d.addEventListener("pointerleave", function () { rx = 0; ry = 0; pintar(); });
    }
  }

  /* ---------- revelado al hacer scroll ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".revela").forEach(function (el) { io.observe(el); });
  } else {
    $$(".revela").forEach(function (el) { el.classList.add("visto"); });
  }

  /* ---------- cursor propio en computadora ---------- */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var c = $(".cursor"), aro = $(".cursor-aro"), x = -100, y = -100, ax = -100, ay = -100;
    document.addEventListener("mousemove", function (e) { x = e.clientX; y = e.clientY; c.style.transform = "translate(" + x + "px," + y + "px)"; });
    (function seguir() {
      ax += (x - ax) * .18; ay += (y - ay) * .18;
      aro.style.transform = "translate(" + ax + "px," + ay + "px)";
      requestAnimationFrame(seguir);
    })();
    document.addEventListener("mouseover", function (e) { aro.classList.toggle("sobre", !!e.target.closest("a,button")); });
  }
})();
