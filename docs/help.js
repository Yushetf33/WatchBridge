// Asistente de ayuda de la web: una burbuja fija en la esquina (como los chats de soporte) que abre un chat y busca la respuesta en /help-kb.json (preguntas frecuentes en ES y EN).
// No usa ninguna IA ni servicio externo: todo se calcula en el navegador y lo que se escribe no sale de el. Cuando no tiene una respuesta
// segura, enlaza a la pagina de contacto. Las preguntas se editan en site-tools/tools/help-kb.json (privado) y se publican con npm run build.
(function () {
  "use strict";
  if (window.__wbHelp) return;
  window.__wbHelp = true;

  // Misma version que este script (la pone el generador): asi las preguntas nuevas no se quedan en la cache del navegador
  var VERSION = ((document.currentScript && document.currentScript.src) || "").split("?")[1];
  var KB_URL = "/help-kb.json" + (VERSION ? "?" + VERSION : "");
  var STORE = "wbHelpLog";
  var OPEN = "wbHelpOpen"; // el chat sigue abierto al cambiar de pagina (solo en pantallas grandes)
  var TEASER = "wbHelpSeen"; // el globo de invitacion no vuelve a salir una vez cerrado o usado el chat
  var T = {
    es: {
      button: "Abrir el chat de ayuda", teaser: "¿Tienes alguna duda? Pregúntame aquí.", title: "Ayuda de WatchBridge", close: "Cerrar", send: "Enviar", placeholder: "Escribe tu pregunta…",
      hello: "¡Hola! Pregúntame sobre instalación, precio, Fire TV, IPTV, la app del móvil… o elige una:",
      privacy: "Respuestas automáticas. Lo que escribes no sale de tu navegador.",
      unsure: "No estoy seguro de haberte entendido. ¿Es alguna de estas?",
      choose: "¿Te refieres a alguna de estas?",
      none: "No tengo respuesta para eso. Escríbeme desde la página de contacto y te contesto yo.",
      also: "También puede interesarte:", contact: "Ir a contacto", missing: "¿No era esto?",
      hi: "¡Hola! ¿En qué puedo ayudarte?", thanks: "¡De nada! Si te queda alguna duda, aquí estoy.",
      loadError: "No he podido cargar las respuestas. Prueba de nuevo o usa la página de contacto.",
      restart: "Empezar de nuevo", contactUrl: "/es/contacto.html"
    },
    en: {
      button: "Open the help chat", teaser: "Got a question? Ask me here.", title: "WatchBridge help", close: "Close", send: "Send", placeholder: "Type your question…",
      hello: "Hi! Ask me about installing, pricing, Fire TV, IPTV, the mobile app… or pick one:",
      privacy: "Automatic answers. What you type never leaves your browser.",
      unsure: "I am not sure I understood. Is it one of these?",
      choose: "Do you mean one of these?",
      none: "I do not have an answer for that. Write to me from the contact page and I will reply myself.",
      also: "You may also want:", contact: "Go to contact", missing: "Not what you needed?",
      hi: "Hi! How can I help?", thanks: "You are welcome! I am here if you have more questions.",
      loadError: "I could not load the answers. Try again or use the contact page.",
      restart: "Start over", contactUrl: "/contact.html"
    }
  };
  var FIRST = ["price", "trial", "install_apk", "accessibility", "verify", "iptv_add"];

  // ---------- buscador ----------
  var STOP_ES = "a al algo como con cual cuando de del donde el ella en es esta este esto hay la las le lo los me mi mis muy no o para pero por porque que se si sin sobre su sus te tengo tiene tu tus un una uno unos y ya yo puedo puede pueden sirve quiero hola favor gracias hacer hago saber necesito app aplicacion watchbridge".split(" ");
  var STOP_EN = "a an and any are as at be can could do does for from have how i in is it its me my no not of on or please so that the then there this to was what when where which who why will with would you your want need know app application watchbridge".split(" ");
  // Palabras que significan lo mismo para el buscador: [raiz comun, expresion]
  var SAME = [
    ["instal", /^(instal|install)/], ["precio", /^(precio|cuesta|cuestan|vale|valen|coste|costo|price|pricing|cost|costs)$/],
    ["pagado", /^(pagado|pague|paid)$/], ["pagar", /^(pago|pagos|pagar|pay|payment|payments)$/], ["compra", /^(compr|buy|bought|purchas|adquir)/],
    ["prueba", /^(prueba|probar|pruebo|trial|try)$/], ["gratis", /^(gratis|gratuit|free)/], ["tele", /^(tele|teles|televisor|television|tv|tvs|televisores)$/],
    ["movil", /^(movil|moviles|telefono|celular|phone|phones|mobile|smartphone)$/], ["reembolso", /^(reembols|devol|refund)/],
    ["error", /^(error|fallo|falla|fallan|failed|fails|bug|broken|problema|problem)/], ["abrir", /^(abr|abier|open)/],
    ["activar", /^(activ|enable|enabled)/], ["desactivar", /^(desactiv|apaga|apagar|disable|disabled|quitar|quito|remove)/],
    ["grabar", /^(grab|record)/], ["lista", /^(lista|listas|playlist|playlists|list|lists)$/], ["canal", /^(canal|canales|channel|channels)$/],
    ["actualizar", /^(actualiz|updat|upgrad)/], ["vincular", /^(vincul|sincroniz|enlaz|empareja|link|sync|pair|connect)/],
    ["dispositivo", /^(dispositiv|aparato|equipo|device)/], ["pelicula", /^(pelicula|peli|pelis|movie|movies|film)/],
    ["serie", /^(serie|series|show|shows)$/], ["perfil", /^(perfil|profile)/], ["voz", /^(voz|voice)$/], ["guia", /^(guia|guide)/]
  ];
  var PHRASES = [[/(grabacion|captura) de pantalla|screen (recording|capture)/g, "capturapantalla"], [/fire ?tv ?stick|fire ?stick/g, "firetv"], [/fire ?tv/g, "firetv"], [/google ?tv/g, "googletv"], [/android ?tv/g, "androidtv"],
    [/play ?protect/g, "playprotect"], [/google ?play|play ?store/g, "googleplay"], [/xtream ?codes?/g, "xtream"], [/multi ?view/g, "multiview"],
    [/smart ?tube/g, "smarttube"], [/tizen ?tube/g, "tizentube"], [/tivi ?mate/g, "tivimate"], [/wu ?play/g, "wuplay"]];

  function norm(s) {
    s = String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ");
    PHRASES.forEach(function (p) { s = s.replace(p[0], p[1]); });
    return s.trim();
  }
  function stem(w) {
    for (var i = 0; i < SAME.length; i++) if (SAME[i][1].test(w)) return SAME[i][0];
    if (w.length > 4 && /s$/.test(w)) w = w.slice(0, -1);
    return w;
  }
  function words(s) { var n = norm(s); return n ? n.split(" ") : []; }
  function terms(s) {
    var seen = {}, out = [];
    words(s).forEach(function (w) {
      if (STOP_ES.indexOf(w) >= 0 || STOP_EN.indexOf(w) >= 0) return;
      var t = stem(w);
      if (!seen[t]) { seen[t] = 1; out.push(t); }
    });
    return out;
  }
  // Una errata: una letra cambiada, de mas, de menos o dos intercambiadas
  function near(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0;
    while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  }

  function makeIndex(items) {
    var df = {}, docs = items.map(function (it) {
      var strong = {}, weak = {};
      terms(it.es.q + " " + it.en.q).forEach(function (t) { strong[t] = 3; });
      terms(it.es.k + " " + it.en.k).forEach(function (t) { strong[t] = Math.max(strong[t] || 0, 2.4); });
      terms((it.es.a + " " + it.en.a).replace(/<[^>]+>/g, " ")).forEach(function (t) { if (!strong[t]) weak[t] = 0.7; });
      Object.keys(strong).concat(Object.keys(weak)).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
      return { it: it, strong: strong, weak: weak, titles: [terms(it.es.q), terms(it.en.q)] };
    });
    var n = docs.length;
    return {
      docs: docs, vocab: Object.keys(df),
      idf: function (t) { return Math.log(1 + n / (df[t] || 2)); }
    };
  }

  // Devuelve las preguntas ordenadas con una nota de 0 a ~1: cuanto de lo preguntado cubre cada una
  function search(index, query) {
    var q = terms(query).map(function (t) {
      if (index.vocab.indexOf(t) >= 0 || t.length < 5) return t;
      for (var i = 0; i < index.vocab.length; i++) if (index.vocab[i].length >= 4 && near(t, index.vocab[i])) return index.vocab[i];
      return t;
    });
    if (!q.length) return [];
    var total = q.reduce(function (s, t) { return s + index.idf(t); }, 0);
    return index.docs.map(function (d) {
      var s = 0, hits = 0;
      q.forEach(function (t) {
        var w = d.strong[t] || d.weak[t] || 0;
        if (d.strong[t]) hits++;
        s += w * index.idf(t);
      });
      // A igualdad, gana la pregunta cuyo titulo queda mas cubierto por lo preguntado
      var title = Math.max.apply(null, d.titles.map(function (tt) { return tt.length ? tt.filter(function (t) { return q.indexOf(t) >= 0; }).length / tt.length : 0; }));
      return { it: d.it, score: s / (total * 3) + (hits ? 0.12 * title : 0), hits: hits };
    }).filter(function (r) { return r.score > 0.08; }).sort(function (a, b) { return b.score - a.score || b.hits - a.hits; });
  }

  function decide(index, query) {
    var raw = norm(query);
    if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hello|hi|hey)$/.test(raw)) return { kind: "hi" };
    if (/^(muchas )?gracias$|^(thanks|thank you)( so much| very much)?$|^(vale|ok) gracias$/.test(raw)) return { kind: "thanks" };
    var r = search(index, query);
    if (!r.length || r[0].score < 0.22 || !r[0].hits) return { kind: "none", list: r.filter(function (x) { return x.hits; }).slice(0, 3) };
    if (r[0].score < 0.42) return { kind: "unsure", list: r.slice(0, 3) };
    var close = r.filter(function (x) { return x.score >= r[0].score * 0.93; });
    if (close.length > 2) return { kind: "choose", list: close.slice(0, 4) };
    return { kind: "answer", best: r[0].it, list: r.slice(1, 3).filter(function (x) { return x.hits && x.score >= 0.25; }) };
  }

  // Idioma en el que esta escrita la pregunta, si esta claro; si no, el de la pagina
  function queryLang(query, page) {
    var es = 0, en = 0;
    words(query).forEach(function (w) {
      if (/^(que|como|cuanto|cuesta|donde|puedo|funciona|quiero|tengo|la|el|los|para|con|mi|no|se|una|hay)$/.test(w) && w !== "no") es++;
      if (/^(the|how|what|where|can|does|is|my|with|for|do|much|why|it|i)$/.test(w)) en++;
    });
    return es > en ? "es" : en > es ? "en" : page;
  }

  // ---------- interfaz ----------
  var kb = null, index = null, panel = null, log = null, input = null, button = null, teaser = null, history = [];
  function pageLang() { return (document.documentElement.lang || "en").toLowerCase().indexOf("es") === 0 ? "es" : "en"; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function save() { try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-20))); } catch (e) {} }
  function byId(id) { for (var i = 0; i < kb.length; i++) if (kb[i].id === id) return kb[i]; return null; }

  function chips(ids, lang) {
    var box = el("div", "wbchat-chips");
    ids.forEach(function (id) {
      var it = byId(id);
      if (!it) return;
      var b = el("button", "wbchat-chip", it[lang].q);
      b.type = "button";
      b.addEventListener("click", function () { push({ me: it[lang].q }); push({ bot: "answer", id: id, lang: lang, more: [] }); });
      box.appendChild(b);
    });
    return box;
  }
  function contactLink(lang) {
    var a = el("a", "wbchat-link", T[lang].contact);
    a.href = T[lang].contactUrl;
    return a;
  }

  function draw(m) {
    if (m.me !== undefined) { log.appendChild(el("div", "wbchat-msg wbchat-me", m.me)); return log.lastChild; }
    var lang = m.lang || pageLang(), t = T[lang], bubble = el("div", "wbchat-msg wbchat-bot");
    var it = m.id && byId(m.id);
    if (m.bot === "answer" && it) {
      var d = it[lang];
      bubble.appendChild(el("div", "wbchat-q", d.q));
      var body = el("div", "wbchat-a");
      body.innerHTML = d.a; // texto propio (help-kb.json), nunca lo que escribe quien visita la web
      bubble.appendChild(body);
      var links = el("div", "wbchat-links");
      (d.l || []).forEach(function (l) {
        var a = el("a", "wbchat-link", l[0]);
        a.href = l[1];
        if (/^https?:/.test(l[1])) { a.target = "_blank"; a.rel = "noopener"; }
        links.appendChild(a);
      });
      if (/^(verify|refund|trial_used|privacy|iptv_error)$/.test(it.id)) links.appendChild(contactLink(lang));
      if (links.firstChild) bubble.appendChild(links);
      if (m.more && m.more.length) { bubble.appendChild(el("div", "wbchat-note", t.also)); bubble.appendChild(chips(m.more, lang)); }
      var foot = el("div", "wbchat-note", t.missing + " ");
      var c = el("a", "", t.contact);
      c.href = t.contactUrl;
      foot.appendChild(c);
      if (it.id !== "human") bubble.appendChild(foot);
    } else {
      var kind = m.bot === "answer" ? "none" : m.bot;
      bubble.appendChild(el("div", "", t[kind]));
      if (m.more && m.more.length) bubble.appendChild(chips(m.more, lang));
      if (kind === "none" || kind === "unsure" || kind === "loadError") {
        var row = el("div", "wbchat-links");
        row.appendChild(contactLink(lang));
        bubble.appendChild(row);
      }
    }
    log.appendChild(bubble);
    return bubble;
  }

  function push(m) {
    history.push(m);
    save();
    var node = draw(m);
    // La pregunta se ve arriba y su respuesta debajo, sin saltar al final de una respuesta larga
    if (m.me === undefined && node.previousSibling) node.previousSibling.scrollIntoView({ block: "start" });
    else log.scrollTop = log.scrollHeight;
  }

  function ask(text) {
    var lang = queryLang(text, pageLang());
    push({ me: text });
    var r = decide(index, text);
    var ids = (r.list || []).map(function (x) { return x.it.id; });
    if (r.kind === "answer") push({ bot: "answer", id: r.best.id, lang: lang, more: ids });
    else push({ bot: r.kind, lang: lang, more: ids });
  }

  function render() {
    log.textContent = "";
    var lang = pageLang();
    var hello = el("div", "wbchat-msg wbchat-bot");
    hello.appendChild(el("div", "", T[lang].hello));
    hello.appendChild(chips(FIRST, lang));
    log.appendChild(hello);
    history.forEach(draw);
    log.scrollTop = history.length ? log.scrollHeight : 0;
  }

  function load() {
    if (kb) return Promise.resolve();
    return fetch(KB_URL).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (data) { kb = data.items; index = makeIndex(kb); });
  }

  function build() {
    var t = T[pageLang()];
    panel = el("div", "wbchat-panel");
    panel.id = "wbchat-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", t.title);
    panel.hidden = true;

    var head = el("div", "wbchat-head");
    head.appendChild(el("strong", "", t.title));
    var again = el("button", "wbchat-icon", "↺");
    again.type = "button";
    again.title = t.restart;
    again.setAttribute("aria-label", t.restart);
    again.addEventListener("click", function () { history = []; save(); if (kb) render(); });
    var close = el("button", "wbchat-icon", "✕");
    close.type = "button";
    close.title = t.close;
    close.setAttribute("aria-label", t.close);
    close.addEventListener("click", function () { toggle(false); });
    head.appendChild(again);
    head.appendChild(close);

    log = el("div", "wbchat-log");
    log.setAttribute("aria-live", "polite");

    var form = el("form", "wbchat-form");
    input = el("input", "wbchat-input");
    input.type = "text";
    input.maxLength = 200;
    input.placeholder = t.placeholder;
    input.setAttribute("aria-label", t.placeholder);
    input.autocomplete = "off";
    var send = el("button", "wbchat-send", t.send);
    send.type = "submit";
    form.appendChild(input);
    form.appendChild(send);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v || !kb) return;
      input.value = "";
      ask(v);
    });

    panel.appendChild(head);
    panel.appendChild(log);
    panel.appendChild(form);
    panel.appendChild(el("div", "wbchat-privacy", t.privacy));
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") toggle(false); });
    document.body.appendChild(panel);
  }

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20l1.4-4.6A8.4 8.4 0 1 1 21 11.5z"/><path d="M8.5 11.6h.01M12.5 11.6h.01M16.5 11.6h.01" stroke-width="2.8"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  function remember(store, key, value) { try { window[store].setItem(key, value); } catch (e) {} }
  function recall(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function wide() { return window.matchMedia("(min-width: 561px)").matches; }
  function dismissTeaser() {
    remember("localStorage", TEASER, "1");
    if (teaser) { teaser.remove(); teaser = null; }
  }
  function showTeaser() {
    if (teaser || recall("localStorage", TEASER) || (panel && !panel.hidden)) return;
    var t = T[pageLang()];
    teaser = el("div", "wbchat-teaser");
    var text = el("button", "wbchat-teaser-text", t.teaser);
    text.type = "button";
    text.addEventListener("click", function () { toggle(true); });
    var x = el("button", "wbchat-teaser-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", t.close);
    x.addEventListener("click", dismissTeaser);
    teaser.appendChild(text);
    teaser.appendChild(x);
    document.body.appendChild(teaser);
  }

  function toggle(open, restoring) {
    if (!panel) build();
    var t = T[pageLang()];
    panel.hidden = !open;
    button.classList.toggle("wbchat-open", open);
    button.innerHTML = open ? ICON_CLOSE : ICON_CHAT;
    button.setAttribute("aria-label", open ? t.close : t.button);
    button.setAttribute("aria-expanded", String(open));
    remember("sessionStorage", OPEN, open ? "1" : "");
    if (!open) { button.focus(); return; }
    dismissTeaser();
    load().then(render).catch(function () { log.textContent = ""; draw({ bot: "loadError" }); });
    // Al reabrirse solo en otra pagina no se roba el foco; en pantallas tactiles tampoco: el teclado taparia las preguntas sugeridas
    if (!restoring && window.matchMedia("(pointer: fine)").matches) input.focus();
  }

  var CSS = [
    ".wbchat-btn{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:902;display:flex;align-items:center;justify-content:center;width:60px;height:60px;padding:0;border:0;border-radius:50%;background:var(--accent,#FFD84D);color:var(--ink,#16120A);cursor:pointer;box-shadow:0 8px 28px rgba(0,0,0,.5);transition:transform .15s ease,background .15s ease}",
    ".wbchat-btn:hover{background:var(--accent-hi,#FFE48A);transform:scale(1.06)}",
    ".wbchat-btn svg{width:30px;height:30px;display:block}",
    ".wbchat-panel[hidden]{display:none}",
    ".wbchat-teaser{position:fixed;right:18px;bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:900;display:flex;align-items:flex-start;max-width:min(280px,calc(100vw - 36px));background:var(--text,#F2EDE0);color:var(--ink,#16120A);border-radius:16px 16px 4px 16px;box-shadow:0 8px 28px rgba(0,0,0,.45);animation:wbchat-in .3s ease both}",
    ".wbchat-teaser button{border:0;background:transparent;color:inherit;cursor:pointer;font-family:var(--f-sans,system-ui,sans-serif)}",
    ".wbchat-teaser-text{padding:12px 4px 12px 15px;font-size:14.5px;font-weight:600;line-height:1.4;text-align:left}",
    ".wbchat-teaser-x{padding:9px 11px;font-size:12px;opacity:.6}.wbchat-teaser-x:hover{opacity:1}",
    "@keyframes wbchat-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
    "@media (prefers-reduced-motion:reduce){.wbchat-teaser{animation:none}.wbchat-btn{transition:none}}",
    ".wbchat-panel{position:fixed;right:18px;bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:901;display:flex;flex-direction:column;width:390px;max-width:calc(100vw - 32px);height:min(600px,calc(100vh - 110px));height:min(600px,calc(100dvh - 110px));background:var(--bg2,#1B1913);color:var(--text,#F2EDE0);border:1px solid var(--line2,#433D2D);border-radius:16px;overflow:hidden;box-shadow:0 18px 60px rgba(0,0,0,.6);font:400 14.5px/1.5 var(--f-sans,system-ui,sans-serif);text-align:left}",
    ".wbchat-head{display:flex;align-items:center;gap:4px;padding:10px 10px 10px 16px;border-bottom:1px solid var(--line,#2E2A20)}",
    ".wbchat-head strong{flex:1;font-size:15px}",
    ".wbchat-icon{border:0;background:transparent;color:var(--muted,#B5AE9C);font-size:17px;width:34px;height:34px;border-radius:8px;cursor:pointer}",
    ".wbchat-icon:hover{background:var(--bg3,#232018);color:var(--text,#F2EDE0)}",
    ".wbchat-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}",
    ".wbchat-msg{border-radius:14px;padding:10px 13px;max-width:92%;overflow-wrap:anywhere;flex:none}",
    ".wbchat-me{align-self:flex-end;background:var(--accent,#FFD84D);color:var(--ink,#16120A);border-bottom-right-radius:4px}",
    ".wbchat-bot{align-self:flex-start;background:var(--bg3,#232018);border-bottom-left-radius:4px}",
    ".wbchat-q{font-weight:700;margin-bottom:6px}",
    ".wbchat-a p{margin:0 0 8px}.wbchat-a p:last-child{margin-bottom:0}",
    ".wbchat-a ul,.wbchat-a ol{margin:0 0 8px;padding-left:20px;list-style:revert}.wbchat-a li{margin-bottom:4px}",
    ".wbchat-a pre{margin:0 0 8px;padding:8px 10px;background:var(--bg,#14120D);border-radius:8px;font:12px/1.5 var(--f-mono,monospace);white-space:pre-wrap;word-break:break-all;user-select:all}",
    ".wbchat-links{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}",
    ".wbchat-panel a.wbchat-link{display:inline-block;padding:6px 11px;border:1px solid var(--accent,#FFD84D);border-radius:999px;color:var(--accent,#FFD84D);text-decoration:none;font-weight:600;font-size:13px}",
    ".wbchat-panel a.wbchat-link:hover{background:var(--accent,#FFD84D);color:var(--ink,#16120A)}",
    ".wbchat-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}",
    ".wbchat-chip{border:1px solid var(--line2,#433D2D);background:transparent;color:var(--text,#F2EDE0);border-radius:12px;padding:7px 11px;font:inherit;font-size:13px;line-height:1.35;text-align:left;cursor:pointer}",
    ".wbchat-chip:hover{border-color:var(--accent,#FFD84D);color:var(--accent,#FFD84D)}",
    ".wbchat-note{margin-top:10px;font-size:12.5px;color:var(--muted,#B5AE9C)}",
    ".wbchat-form{display:flex;gap:8px;padding:10px 12px 6px;border-top:1px solid var(--line,#2E2A20)}",
    ".wbchat-input{flex:1;min-width:0;background:var(--bg,#14120D);color:var(--text,#F2EDE0);border:1px solid var(--line2,#433D2D);border-radius:10px;padding:10px 12px;font:inherit;font-size:16px}",
    ".wbchat-send{border:0;border-radius:10px;padding:0 14px;background:var(--accent,#FFD84D);color:var(--ink,#16120A);font:700 14px var(--f-sans,system-ui,sans-serif);cursor:pointer}",
    ".wbchat-privacy{padding:0 14px calc(9px + env(safe-area-inset-bottom,0px));font-size:11.5px;color:var(--faint,#8C8573)}",
    "@media (max-width:560px){.wbchat-panel{z-index:903;right:0;left:0;bottom:0;width:auto;max-width:none;height:86vh;height:86dvh;border-radius:16px 16px 0 0;border-width:1px 0 0}.wbchat-btn{right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:54px;height:54px}.wbchat-btn svg{width:27px;height:27px}.wbchat-btn.wbchat-open{display:none}.wbchat-teaser{right:14px;bottom:calc(78px + env(safe-area-inset-bottom,0px))}}",
    "@media print{.wbchat-btn,.wbchat-panel,.wbchat-teaser{display:none}}"
  ].join("");

  function start() {
    try { history = JSON.parse(sessionStorage.getItem(STORE)) || []; } catch (e) { history = []; }
    var style = el("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    button = el("button", "wbchat-btn");
    button.type = "button";
    button.innerHTML = ICON_CHAT;
    button.setAttribute("aria-label", T[pageLang()].button);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", function () { toggle(!panel || panel.hidden); });
    document.body.appendChild(button);
    if (recall("sessionStorage", OPEN) && wide()) toggle(true, true);
    else setTimeout(showTeaser, 2500);
  }

  // Para probar el buscador sin navegador (tools/check-help.mjs)
  window.__wbHelpSearch = function (items, query) { return decide(makeIndex(items), query); };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
