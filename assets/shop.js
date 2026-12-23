(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Lieferdatum: Werktage ohne Wochenende und die Schweizer Feiertage, die fast überall gelten.
     shortcut: Ostern, Auffahrt und Pfingsten fehlen, nachtragen falls die Spanne je knapp wird */
  var FREI = ['1-1', '2-1', '1-8', '25-12', '26-12'];
  function werktagePlus(start, tage) {
    var d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    while (tage > 0) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() % 6 && FREI.indexOf(d.getDate() + '-' + (d.getMonth() + 1)) < 0) tage--;
    }
    return d;
  }
  function spanne(start, min, max) {
    var a = werktagePlus(start, min), b = werktagePlus(start, max);
    var lang = function (d) { return d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long' }); };
    return (a.getMonth() === b.getMonth() ? a.getDate() + '.' : lang(a)) + ' und ' + lang(b);
  }

  /* Grössenfinder. masse = "S:51:68.5,M:53.5:71" (Grösse:Breite:Länge), art = hoodie | oversized | normal.
     e.ueblich = übliche Grösse, oder e.breite = Breite des eigenen Teils in cm und e.mehr = gewünschte Zugabe */
  var REIHE = ['2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];
  function finde(masse, art, e) {
    var alle = masse.split(',').map(function (z) { var t = z.split(':'); return { g: t[0], b: +t[1], l: +t[2] }; });
    var kl = alle[0], gr = alle[alle.length - 1], ding = art === 'hoodie' ? 'Der Hoodie' : 'Das Shirt';
    var cm = function (n) { return String(n).replace('.', ',') + ' cm'; };
    var gross = function (x) { return ding + ' ist in ' + x.g + ' ' + cm(x.b) + ' breit und ' + cm(x.l) + ' lang'; };
    if (e.ueblich) {
      var soll = REIHE[REIHE.indexOf(e.ueblich) + (art === 'hoodie' ? 1 : 0)];
      var x = alle.filter(function (y) { return y.g === soll; })[0];
      if (!x) {
        var rand = REIHE.indexOf(soll) < REIHE.indexOf(kl.g) ? kl : gr;
        return { g: null, text: 'Du bräuchtest ' + soll + ', die gibt es hier nicht. ' + (rand === kl ? 'Die kleinste Grösse ist ' : 'Die grösste Grösse ist ') + rand.g + ' mit ' + cm(rand.b) + ' Breite.' };
      }
      return { g: x.g, text: 'Nimm ' + x.g + '. ' + { hoodie: 'Der Hoodie fällt klein aus, darum eine Nummer grösser als sonst. ', oversized: 'Das Shirt ist extra weit geschnitten, deine normale Grösse reicht. ', normal: 'Das Shirt ist normal geschnitten. ' }[art] + gross(x) + '.' };
    }
    if (!(e.breite >= 30)) return { g: null, text: 'Gib die Breite in Zentimetern ein, zum Beispiel 56.' };
    if (e.breite > 90) return { g: null, text: 'Das klingt nach dem Umfang. Miss nur die Breite von Achsel zu Achsel, flach auf dem Tisch.' };
    var ziel = e.breite + (e.mehr || 0);
    if (ziel < kl.b - 3) return { g: null, text: art === 'oversized' ? 'Dein Shirt ist schmaler als unsere kleinste Grösse. Vermutlich ist es normal geschnitten. Nimm hier einfach deine normale Grösse.' : 'Unsere kleinste Grösse ' + kl.g + ' ist ' + cm(kl.b) + ' breit. Das wird weiter, als du es möchtest.' };
    if (ziel > gr.b + 3) return { g: null, text: 'Unsere grösste Grösse ' + gr.g + ' ist ' + cm(gr.b) + ' breit. Das wird enger, als du es möchtest.' };
    /* bei Gleichstand die grössere */
    var n = alle.reduce(function (a, y) { return Math.abs(y.b - ziel) <= Math.abs(a.b - ziel) ? y : a; });
    return { g: n.g, text: 'Nimm ' + n.g + '. ' + gross(n) + ', deines ist ' + cm(e.breite) + ' breit.' };
  }
  if (typeof module !== 'undefined') { module.exports = { werktagePlus: werktagePlus, spanne: spanne, finde: finde }; return; }
  $$('[data-lieferung]').forEach(function (el) {
    var t = el.dataset.lieferung.split(',');
    el.textContent = 'zwischen dem ' + spanne(new Date(), +t[0], +t[1]);
  });

  /* Fenster (Warenkorb, Grössentabelle) */
  var korb = $('#korb');
  document.addEventListener('click', function (e) {
    var auf = e.target.closest('[data-oeffne]'), zu = e.target.closest('[data-zu]');
    if (auf) { var d = document.getElementById(auf.dataset.oeffne); if (d) { e.preventDefault(); d.showModal(); } }
    else if (zu) zu.closest('dialog').close();
    else if (e.target.nodeName === 'DIALOG') e.target.close();
    var m = $('.menue[open]'); if (m && !m.contains(e.target)) m.open = false;
  });
  document.addEventListener('keydown', function (e) { var m = $('.menue[open]'); if (e.key === 'Escape' && m) { m.open = false; $('summary', m).focus(); } });

  /* Warenkorb: Shopify liefert das fertige HTML des Bereichs mit */
  function zeigeKorb(html) {
    var neu = new DOMParser().parseFromString(html, 'text/html').querySelector('.korb__inhalt');
    if (!neu) return location.reload();
    $('.korb__inhalt', korb).replaceWith(neu);
    $$('[data-korbzahl]').forEach(function (n) { n.textContent = neu.dataset.anzahl; });
  }
  function sende(url, body) {
    return fetch(url, { method: 'POST', body: body, headers: { Accept: 'application/json' } }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) throw new Error(d.description || d.message); return d; });
    });
  }
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!/\/cart\/add$/.test(f.getAttribute('action') || '')) return;
    e.preventDefault();
    var meldung = $('#wahl-fehler');
    var offen = $('input[type=radio]:invalid', f);
    if (offen) {
      meldung.textContent = 'Wähle zuerst: ' + offen.closest('.wahl').dataset.name;
      meldung.hidden = false;
      offen.closest('.wahl').scrollIntoView({ block: 'center' });
      offen.focus({ preventScroll: true });
      return;
    }
    meldung.hidden = true;
    var knopf = $('[type=submit]', f), text = knopf.textContent, daten = new FormData(f);
    knopf.disabled = true; knopf.textContent = 'Einen Moment';
    daten.append('sections', 'cart-drawer');
    sende(f.action + '.js', daten)
      .then(function (d) { zeigeKorb(d.sections['cart-drawer']); if (!korb.open) korb.showModal(); })
      .catch(function (err) { meldung.textContent = err.message || 'Das hat nicht geklappt. Versuch es bitte nochmal.'; meldung.hidden = false; })
      .then(function () { knopf.disabled = false; knopf.textContent = text; });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-menge]'); if (!b) return;
    var seite = b.closest('[data-korbseite]'), daten = new FormData();
    daten.append('id', b.dataset.key); daten.append('quantity', b.dataset.menge); daten.append('sections', 'cart-drawer');
    var platz = $$('[data-art=' + b.dataset.art + ']', korb).indexOf(b); /* der Schlüssel der Zeile kann sich ändern, der Platz nicht */
    b.disabled = true;
    sende(korb.dataset.aendern, daten)
      .then(function (d) {
        if (seite) return location.reload();
        zeigeKorb(d.sections['cart-drawer']);
        var wieder = $$('[data-art=' + b.dataset.art + ']', korb)[platz];
        (wieder || $('[data-zu]', korb)).focus();
      })
      .catch(function (err) { b.disabled = false; alert(err.message); });
  });

  /* Produktseite */
  var form = $('#pdp-form');
  if (form) {
    var varianten = JSON.parse($('#varianten').textContent), rabatt = +form.dataset.rabatt, format = form.dataset.geld;
    var geld = function (rp) {
      var a = (rp / 100).toFixed(2);
      return format.replace(/\{\{\s*(\w+)\s*\}\}/, function (_, art) {
        return art === 'amount_with_comma_separator' ? a.replace('.', ',') : art === 'amount_no_decimals' ? String(Math.round(rp / 100)) : a;
      });
    };
    var bahn = $('.galerie__bahn'), klein = $$('.galerie__klein button');
    var zuBild = function (i, sofort) { bahn.scrollTo({ left: i * bahn.clientWidth, behavior: sofort ? 'auto' : 'smooth' }); };
    var gewaehlt = function () {
      return $$('.wahl', form).map(function (w) { var i = $('input:checked', w); return i && i.value; });
    };
    var pruefe = function (ersteRunde) {
      var g = gewaehlt(), express = $('.express', form);
      var v = varianten.filter(function (x) { return x.options.every(function (o, i) { return o === g[i]; }); })[0];
      if (express) express.hidden = !v || !v.available;
      if (!v) return;
      $('#variant-id').value = v.id;
      form.elements.id.dispatchEvent(new Event('change', { bubbles: true }));
      $('#wahl-fehler').hidden = true;
      var html = rabatt < 1 ? '<s>' + geld(v.price) + '</s> <span class="preis--neu">' + geld(Math.round(v.price * rabatt)) + '</span>' : geld(v.price);
      $$('[data-preis]').forEach(function (p) { p.innerHTML = html; });
      var k = $('#pdp-add'); k.disabled = !v.available; k.textContent = v.available ? 'In den Warenkorb' : 'Ausverkauft';
      if (!ersteRunde && v.featured_image) zuBild(v.featured_image.position - 1);
    };
    form.addEventListener('change', function (e) { if (e.target.type === 'radio') pruefe(); });
    pruefe(true);
    klein.forEach(function (b, i) { b.addEventListener('click', function () { zuBild(i); }); });
    if (bahn) bahn.addEventListener('scroll', function () {
      var i = Math.round(bahn.scrollLeft / bahn.clientWidth);
      klein.forEach(function (b, n) { b.setAttribute('aria-current', n === i); });
    }, { passive: true });
    var finder = $('#finder');
    if (finder) {
      var res = $('.finder__resultat', finder), nimm = $('button', res);
      var zeige = function (eingabe) {
        var r = finde(finder.dataset.masse, finder.dataset.art, eingabe);
        $('p', res).textContent = r.text; res.hidden = false;
        nimm.hidden = !r.g; nimm.dataset.g = r.g || ''; nimm.textContent = 'Grösse ' + r.g + ' wählen';
        res.scrollIntoView({ block: 'nearest' });
      };
      finder.addEventListener('change', function (e) { if (e.target.name === 'ueblich') zeige({ ueblich: e.target.value }); });
      $('form', finder).addEventListener('submit', function (e) {
        e.preventDefault();
        $$('[name=ueblich]', finder).forEach(function (i) { i.checked = false; });
        zeige({ breite: parseFloat($('#f-breite').value.replace(',', '.')), mehr: +$('[name=sitz]:checked', finder).value });
      });
      nimm.addEventListener('click', function () {
        var i = $$('.wahl input', form).filter(function (x) { return x.value === nimm.dataset.g; })[0];
        finder.close();
        if (i) { i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); i.focus(); }
      });
    }
    var sterne = $('[data-bewertungen]');
    if (sterne) sterne.addEventListener('click', function () { $('#bewertungen').open = true; });
    var leiste = $('#nn-sticky'), haupt = $('#pdp-add');
    if (leiste) {
      new IntersectionObserver(function (es) {
        var da = !es[0].isIntersecting && es[0].boundingClientRect.top < 0;
        leiste.classList.toggle('da', da); document.body.classList.toggle('hat-leiste', da);
      }).observe(haupt);
      $('button', leiste).addEventListener('click', function () { form.requestSubmit(haupt); });
    }
  }

  /* Shop-Filter, Links wie /pages/shop?filter=hoodies funktionieren weiter */
  var filter = $('.filter');
  if (filter) {
    var filtere = function (b) {
      var h = b.dataset.filter, n = 0;
      $$('button', filter).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      $$('.karte[data-collections]').forEach(function (k) {
        k.hidden = h !== 'all' && k.dataset.collections.split(' ').indexOf(h) < 0; if (!k.hidden) n++;
      });
      $('#product-count').textContent = n + (n === 1 ? ' Produkt' : ' Produkte');
    };
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; filtere(b);
      history.replaceState(null, '', b.dataset.filter === 'all' ? location.pathname : '?filter=' + b.dataset.filter);
    });
    var start = $$('button', filter).filter(function (b) { return b.dataset.filter === new URLSearchParams(location.search).get('filter'); })[0];
    if (start) { filtere(start); start.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  }

  var hoch = $('#scroll-top-btn');
  addEventListener('scroll', function () { hoch.classList.toggle('da', scrollY > 900); }, { passive: true });
  hoch.addEventListener('click', function () { scrollTo({ top: 0, behavior: 'smooth' }); });
})();
