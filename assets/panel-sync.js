/* RM Digitals · aplica los cambios que el cliente hizo en su panel (Supabase) */
(function () {
  var C = window.RM_PANEL; if (!C || !C.url || !C.key) return;
  var CLAVE = "rm-panel-" + C.slug;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pedir(p) {
    var t = p.p != null && p.p !== "" ? "Hola " + C.nombre + ", quiero pedir: " + p.n + " ($" + p.p + "). ¿Me dan información?" : "Hola " + C.nombre + ", quiero cotizar: " + p.n + ". ¿Me pueden dar precio?";
    return "https://wa.me/" + C.wa + "?text=" + encodeURIComponent(t);
  }
  function precio(p) { return p.p != null && p.p !== "" ? "$" + Number(p.p).toLocaleString("es-MX") : ""; }
  function seccion(el, hay) { var s = el && el.closest("section"); if (s) s.hidden = !hay; }

  function aplicar(d) {
    if (!d) return;
    var f = document.querySelector(".t-frente");
    if (d.tarjetaFrente && f && f.getAttribute("src") !== d.tarjetaFrente) f.src = d.tarjetaFrente;

    var g = document.querySelector("[data-p=productos]");
    if (g && Array.isArray(d.productos)) {
      g.innerHTML = d.productos.map(function (p) {
        return '<a class="servicio con-foto" href="' + esc(pedir(p)) + '" target="_blank" rel="noopener">' +
          (p.foto ? '<span class="foto"><img src="' + esc(p.foto) + '" alt="' + esc(p.n) + '" loading="lazy"></span>' : '<span class="foto sin-foto"><i>' + esc((p.n || "?").trim().charAt(0).toUpperCase()) + "</i></span>") +
          '<span class="n">' + esc(p.n) + "</span>" + (p.d ? '<span class="d">' + esc(p.d) + "</span>" : "") +
          '<span class="p">' + precio(p) + "<small>" + (p.p != null && p.p !== "" ? "Pedir" : "Cotizar") + "</small></span></a>";
      }).join("");
      seccion(g, d.productos.length);
    }

    var gal = document.getElementById("p-galeria");
    if (gal && Array.isArray(d.galeria)) {
      gal.innerHTML = d.galeria.map(function (u, i) {
        return '<button aria-label="Ver foto ' + (i + 1) + '"><img src="' + esc(u) + '" alt="Foto ' + (i + 1) + " de " + esc(C.nombre) + '" loading="lazy"></button>';
      }).join("");
      seccion(gal, d.galeria.length);
    }

    var v = document.getElementById("p-videos");
    if (v && Array.isArray(d.videos)) {
      v.className = "videos" + (d.videos.length > 1 ? " varios" : "");
      v.innerHTML = d.videos.map(function (x) {
        return '<figure><video src="' + esc(x.src) + '"' + (x.poster ? ' poster="' + esc(x.poster) + '"' : "") + ' controls playsinline preload="none"></video>' +
          (x.titulo ? "<figcaption>" + esc(x.titulo) + "</figcaption>" : "") + "</figure>";
      }).join("");
      seccion(v, d.videos.length);
    }
  }

  try { var guardado = JSON.parse(localStorage.getItem(CLAVE) || "null"); if (guardado) aplicar(guardado); } catch (e) {}
  fetch(C.url + "/rest/v1/tarjetas?slug=eq." + encodeURIComponent(C.slug) + "&select=datos", { headers: { apikey: C.key } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (filas) {
      if (!filas[0] || !filas[0].datos) return;
      aplicar(filas[0].datos);
      try { localStorage.setItem(CLAVE, JSON.stringify(filas[0].datos)); } catch (e) {}
    }).catch(function () {});
})();
