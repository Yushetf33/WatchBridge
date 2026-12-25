// Muy simple a propósito: la página ya está en inglés por defecto, así que
// solo hace falta un diccionario español — si el navegador no pide "es",
// no se toca nada. Cada página (index.html, install.html) pasa su propio
// diccionario de claves -> texto en español (puede incluir HTML, se aplica
// con innerHTML). Los videos con rotulos en español (data-es-src) tambien se cambian.
function tvrbApplyI18n(es) {
  var lang = ((navigator.language || "en") + "").toLowerCase();
  // Eleccion del selector de idioma de la barra (EN / ES): manda sobre el idioma del navegador.
  var pref = null;
  try { pref = localStorage.getItem("wbLang"); } catch (e) {}
  if (pref === "en") return;
  if (pref !== "es" && lang.indexOf("es") !== 0) return;
  document.documentElement.lang = "es";
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    var key = el.getAttribute("data-i18n");
    if (es[key] !== undefined) el.innerHTML = es[key];
  });
  document.querySelectorAll("video[data-es-src]").forEach(function (v) {
    var src = v.getAttribute("data-es-src"), poster = v.getAttribute("data-es-poster");
    var source = v.querySelector("source");
    if (poster) v.setAttribute("poster", poster);
    if (source && src) { source.setAttribute("src", src); v.load(); }
  });
  document.querySelectorAll("source[data-es-srcset]").forEach(function (el) { el.setAttribute("srcset", el.getAttribute("data-es-srcset")); });
  document.querySelectorAll("img[data-es-src]").forEach(function (i) { i.setAttribute("src", i.getAttribute("data-es-src")); });
  var pre = document.querySelector('link[rel="preload"][as="image"]');
  document.querySelectorAll('link[rel="preload"][data-es-href]').forEach(function (l) { l.setAttribute("href", l.getAttribute("data-es-href")); });
  var hero = document.querySelector(".hero-video video");
  if (pre && hero && hero.getAttribute("poster")) pre.setAttribute("href", hero.getAttribute("poster"));
}
