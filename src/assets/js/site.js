/* hippocampus.be - vervangt core.min.js/script.js van de oude template (geen jQuery). */
(function () {
  'use strict';

  var LANG = document.documentElement.lang || 'nl';
  var T = {
    nl: { sending: 'Bezig met verzenden…', error: 'Er ging iets mis. Probeer het later opnieuw of mail naar chef@hippocampus.be.', invalid: 'Vul alle verplichte velden correct in.', captcha: 'Bevestig eerst dat u geen robot bent.' },
    en: { sending: 'Sending…', error: 'Something went wrong. Please try again later or email chef@hippocampus.be.', invalid: 'Please fill in all required fields correctly.', captcha: 'Please confirm that you are not a robot.' },
    de: { sending: 'Wird gesendet…', error: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es später erneut oder schreiben Sie an chef@hippocampus.be.', invalid: 'Bitte füllen Sie alle Pflichtfelder korrekt aus.', captcha: 'Bitte bestätigen Sie, dass Sie kein Roboter sind.' }
  }[LANG] || {};

  /* ---------- Navigatie ---------- */
  var nav = document.querySelector('.rd-navbar');
  var wrap = document.getElementById('rd-navbar-nav-wrap-1');
  var toggle = document.querySelector('.rd-navbar-toggle');
  var mq = window.matchMedia('(min-width: 1200px)');

  function layout() {
    if (!nav) return;
    nav.classList.toggle('rd-navbar-static', mq.matches);
    nav.classList.toggle('rd-navbar-fixed', !mq.matches);
    if (mq.matches && wrap) { wrap.classList.remove('active'); toggle && toggle.classList.remove('active'); }
  }
  layout();
  if (mq.addEventListener) mq.addEventListener('change', layout); else mq.addListener(layout);

  if (toggle && wrap) {
    toggle.setAttribute('aria-controls', wrap.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !wrap.classList.contains('active');
      wrap.classList.toggle('active', open);
      toggle.classList.toggle('active', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) {
      if (wrap.classList.contains('active') && !wrap.contains(e.target)) {
        wrap.classList.remove('active'); toggle.classList.remove('active'); toggle.setAttribute('aria-expanded', 'false');
      }
    });
    wrap.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a && !mq.matches) { wrap.classList.remove('active'); toggle.classList.remove('active'); }
    });
  }

  // Submenu: hover/focus op desktop, knop op mobiel
  document.querySelectorAll('.rd-navbar-submenu').forEach(function (li) {
    li.addEventListener('mouseenter', function () { if (mq.matches) li.classList.add('focus'); });
    li.addEventListener('mouseleave', function () { li.classList.remove('focus'); });
    li.addEventListener('focusin', function () { li.classList.add('focus'); });
    li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) li.classList.remove('focus'); });
    var t = li.querySelector('.rd-navbar-submenu-toggle');
    if (t) t.addEventListener('click', function (e) { e.stopPropagation(); li.classList.toggle('opened'); });
  });

  // Navigatiebalk vastzetten bij scrollen (desktop)
  function stick() {
    if (!nav) return;
    nav.classList.toggle('rd-navbar--is-stuck', mq.matches && window.pageYOffset > 46);
  }
  window.addEventListener('scroll', stick, { passive: true });
  stick();

  /* ---------- Galerij: filters ---------- */
  document.querySelectorAll('.isotope-filters-list').forEach(function (list) {
    list.addEventListener('click', function (e) {
      var a = e.target.closest('[data-isotope-filter]');
      if (!a) return;
      e.preventDefault();
      var f = a.getAttribute('data-isotope-filter');
      list.querySelectorAll('[data-isotope-filter]').forEach(function (x) { x.classList.toggle('active', x === a); });
      var section = list.closest('section');
      section.querySelectorAll('.isotope-item').forEach(function (it) {
        it.hidden = !(f === '*' || it.getAttribute('data-filter') === f);
        it.classList.remove('hp-reveal');
        if (!it.hidden) { void it.offsetWidth; it.classList.add('hp-reveal'); }  // animatie opnieuw starten
      });
      list.classList.remove('active');
      initLightboxes();
    });
  });
  document.querySelectorAll('[data-custom-toggle]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var t = document.querySelector(b.getAttribute('data-custom-toggle'));
      if (t) t.classList.toggle('active');
    });
  });

  /* ---------- Lightbox (GLightbox) ---------- */
  var boxes = [];
  function initLightboxes() {
    if (typeof GLightbox !== 'function') return;
    boxes.forEach(function (b) { b.destroy(); });
    boxes = [];
    document.querySelectorAll('[data-lightgallery="group"]').forEach(function (g, i) {
      var sel = 'hp-gallery-' + i;
      g.querySelectorAll('.isotope-item').forEach(function (it) {
        var a = it.querySelector('a[data-lightgallery="item"]');
        if (!a) return;
        if (it.hidden) a.classList.remove(sel); else a.classList.add(sel);
      });
      boxes.push(GLightbox({ selector: '.' + sel, loop: true, touchNavigation: true }));
    });
  }
  initLightboxes();

  /* ---------- Popups (menu's en kamers) ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-popup]');
    if (!a) return;
    var d = document.getElementById('popup-' + a.getAttribute('data-popup'));
    if (!d) return;
    e.preventDefault();
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  });
  document.querySelectorAll('dialog.hp-dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });

  /* ---------- Video: YouTube pas laden na klik ---------- */
  document.querySelectorAll('.js-video').forEach(function (v) {
    v.querySelector('button').addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + v.getAttribute('data-youtube') + '?autoplay=1';
      f.title = v.getAttribute('data-title') || 'Video';
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      v.innerHTML = '';
      v.appendChild(f);
    });
  });

  /* ---------- Pagina-effecten (vervangen de preloader, WOW.js, Winona en UItoTop van de oude template) ---------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // De oude template toonde de animaties alleen op desktop (WOW: mobile: false).
  var isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  // Preloader: gaat open zodra de pagina geladen is (met een vangnet voor trage afbeeldingen).
  var preloader = document.querySelector('.preloader');
  function preloaderDone() { if (preloader) preloader.classList.add('loaded'); }
  if (document.readyState === 'complete') preloaderDone();
  else window.addEventListener('load', preloaderDone);
  setTimeout(preloaderDone, 3000);
  // Terug naar een pagina via de knop "vorige" (bfcache): preloader niet opnieuw tonen.
  window.addEventListener('pageshow', function (e) { if (e.persisted) preloaderDone(); });

  // Elementen met class "wow" schuiven/faden in zodra ze in beeld komen.
  var wows = document.querySelectorAll('.wow');
  if (wows.length && document.documentElement.classList.contains('wow-animation') &&
      !isMobile && !reduceMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('hp-wow');
    function reveal(el) {
      if (el.classList.contains('animated')) return;
      var delay = el.getAttribute('data-wow-delay');
      if (delay) el.style.animationDelay = delay;
      el.classList.add('animated');
      io.unobserve(el);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) reveal(en.target); });
    });
    // Vangnet: elk element dat (deels) in beeld staat, wordt getoond, ook als de observer een melding mist
    // (bv. wanneer afbeeldingen boven het element pas later laden en de pagina verschuift).
    var pending = false;
    function sweep() {
      pending = false;
      var vh = window.innerHeight;
      wows.forEach(function (el) {
        if (el.classList.contains('animated')) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) reveal(el);
      });
    }
    function schedule() { if (!pending) { pending = true; requestAnimationFrame(sweep); } }
    // Zoals de oude template: pas starten nadat de preloader open is.
    setTimeout(function () {
      wows.forEach(function (el) { io.observe(el); });
      sweep();
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
      window.addEventListener('load', schedule);
      document.addEventListener('load', schedule, true);   // elke afbeelding die laadt
    }, 500);
  }

  // Winona-knoppen: tekst schuift bij hover omhoog en een kopie schuift in.
  document.querySelectorAll('.button-winona').forEach(function (btn) {
    if (btn.querySelector('.content-original')) return;
    var inner = btn.innerHTML;
    btn.innerHTML = '<span class="content-original">' + inner + '</span><span class="content-dubbed" aria-hidden="true">' + inner + '</span>';
  });

  // Knop "naar boven" (alleen desktop, zoals voorheen).
  if (!isMobile) {
    var toTop = document.createElement('a');
    toTop.className = 'ui-to-top';
    toTop.href = '#';
    toTop.setAttribute('aria-label', { nl: 'Naar boven', en: 'Back to top', de: 'Nach oben' }[LANG] || 'Naar boven');
    toTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(toTop);
    var onScroll = function () { toTop.classList.toggle('active', window.pageYOffset > 300); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Jaartal in de footer ---------- */
  document.querySelectorAll('.copyright-year').forEach(function (s) { s.textContent = new Date().getFullYear(); });

  /* ---------- Formulieren (contact en reservatie) ---------- */
  var endpointMeta = document.querySelector('meta[name="contactform-endpoint"]');
  var siteName = (document.querySelector('meta[name="contactform-site"]') || {}).content || location.hostname.replace(/^www\./, '');

  // Verstuurt een formulier naar de Function. collect() geeft { fields, subject } terug,
  // of gooit een fout met een melding voor de bezoeker.
  function bindForm(form, collect) {
    var status = form.querySelector('.js-form-status');
    var button = form.querySelector('button[type="submit"]');
    function say(msg, ok) { if (status) { status.textContent = msg; status.className = 'js-form-status hp-form-status ' + (ok ? 'is-ok' : 'is-error'); } }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var extra;
      try { extra = collect(); } catch (err) { say(err.message); return; }
      if (!form.checkValidity()) { say(T.invalid); if (form.reportValidity) form.reportValidity(); return; }
      var data = new FormData(form);
      if (!data.get('cf-turnstile-response')) { say(T.captcha); return; }
      var payload = {
        site: siteName,
        lang: LANG,
        page: location.pathname,
        turnstileToken: data.get('cf-turnstile-response'),
        website: data.get('website') || '',
        fields: extra.fields
      };
      if (extra.subject) payload.subject = extra.subject;
      button.disabled = true;
      say(T.sending, true);
      fetch(endpointMeta.content, {
        method: 'POST',
        // text/plain = 'simple request': geen CORS-preflight (OPTIONS) nodig. De Function leest de body als JSON.
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        location.href = form.getAttribute('data-success');
      }).catch(function () {
        say(T.error);
        button.disabled = false;
        if (window.turnstile) window.turnstile.reset();
      });
    });
  }

  // Contactformulier: alle velden met hun label.
  document.querySelectorAll('form.js-contactform').forEach(function (form) {
    bindForm(form, function () {
      var fields = {};
      form.querySelectorAll('input[name], textarea[name], select[name]').forEach(function (el) {
        if (el.name === 'website' || el.name.indexOf('cf-') === 0 || el.type === 'hidden') return;
        var label = form.querySelector('label[for="' + el.id + '"]');
        fields[el.name] = { label: label ? label.textContent.trim() : el.name, value: el.value };
      });
      return { fields: fields };
    });
  });

  /* ---------- Reservatieformulier ---------- */
  var R = {
    nl: { day: 'Het restaurant is open op donderdag, vrijdag en zaterdag. Kies een van die dagen, of reserveer als groep (vanaf 10 personen).',
          closed: 'Hippocampus is gesloten op deze dag. Kies een andere datum.',
          range: 'Kies een datum vanaf morgen en ten hoogste 3 maanden vooruit.', pers: 'personen' },
    en: { day: 'The restaurant is open on Thursday, Friday and Saturday. Please choose one of those days, or book as a group (10 people or more).',
          closed: 'Hippocampus is closed on this day. Please choose another date.',
          range: 'Please choose a date from tomorrow up to 3 months ahead.', pers: 'people' },
    de: { day: 'Das Restaurant ist donnerstags, freitags und samstags geöffnet. Bitte wählen Sie einen dieser Tage oder reservieren Sie als Gruppe (ab 10 Personen).',
          closed: 'Hippocampus ist an diesem Tag geschlossen. Bitte wählen Sie ein anderes Datum.',
          range: 'Bitte wählen Sie ein Datum ab morgen und höchstens 3 Monate im Voraus.', pers: 'Personen' }
  }[LANG] || {};
  var NL_DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var NL_DAYS_SHORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var NL_MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var LANG_NL = { nl: 'Nederlands', en: 'Engels', de: 'Duits' };

  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function parseIso(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function slots(from, to) {
    var out = [], t = from.split(':'), e = to.split(':'), m = +t[0] * 60 + +t[1], end = +e[0] * 60 + +e[1];
    for (; m <= end; m += 30) out.push(('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2));
    return out;
  }
  function fill(select, values, labelFn) {
    var keep = select.value;
    select.innerHTML = '';
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v; o.textContent = labelFn ? labelFn(v) : v;
      select.appendChild(o);
    });
    if (values.indexOf(keep) >= 0) select.value = keep;
  }

  document.querySelectorAll('form.js-reservationform').forEach(function (form) {
    var rules = JSON.parse(form.getAttribute('data-rules'));
    var date = form.querySelector('[name="Datum"]');
    var time = form.querySelector('[name="Uur"]');
    var persons = form.querySelector('[name="Personen"]');
    var moment = form.querySelector('[name="Moment"]');
    var groupOnly = form.querySelectorAll('.js-group-only');

    var today = new Date(); today.setHours(0, 0, 0, 0);
    var min = new Date(today); min.setDate(min.getDate() + 1);                       // niet op de dag zelf
    var max = new Date(today); max.setMonth(max.getMonth() + rules.maxMonthsAhead);
    date.min = iso(min); date.max = iso(max);

    function type() { return (form.querySelector('[name="Type"]:checked') || {}).value || 'restaurant'; }
    function rule() { return type() === 'groep' ? rules.group : rules.restaurant; }

    var lastType = null;
    function update() {
      var g = type() === 'groep', r = rule();
      var typeChanged = lastType !== type(); lastType = type();
      groupOnly.forEach(function (el) { el.hidden = !g; });
      var t = g ? (moment.value === 'lunch' ? r.lunch : r.dinner) : r.times;
      fill(time, slots(t.from, t.to));
      var n = [];
      for (var i = r.persons.min; i <= r.persons.max; i++) n.push(String(i));
      fill(persons, n, function (v) { return v + ' ' + R.pers; });
      if (typeChanged) persons.value = n[0];                                         // nieuwe soort: begin bij het minimum
      checkDate();
    }

    function checkDate() {
      var d = parseIso(date.value), msg = '';
      if (d) {
        var v = iso(d);
        if (d < min || d > max) msg = R.range;
        else if ((rules.closed || []).indexOf(v) >= 0) msg = R.closed;
        else if (rule().days.indexOf(d.getDay()) < 0 && (rules.extraOpen || []).indexOf(v) < 0) msg = R.day;
      }
      date.setCustomValidity(msg);
      return msg;
    }

    form.querySelectorAll('[name="Type"]').forEach(function (el) { el.addEventListener('change', update); });
    moment.addEventListener('change', update);
    // Tijdens het typen alleen controleren; de melding pas tonen als het veld verlaten wordt.
    date.addEventListener('input', checkDate);
    date.addEventListener('change', checkDate);
    date.addEventListener('blur', function () { if (date.value && !date.checkValidity()) date.reportValidity(); });
    update();

    bindForm(form, function () {
      var msg = checkDate();
      if (msg) throw new Error(msg);
      var g = type() === 'groep', d = parseIso(date.value);
      var dateNl = d ? NL_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + NL_MONTHS[d.getMonth()] + ' ' + d.getFullYear() : '';
      var val = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      // De mail gaat naar Hippocampus, dus labels en waarden in het Nederlands, ongeacht de taal van de pagina.
      var fields = {
        Type: { label: 'Soort', value: g ? 'Groep (vanaf 10 personen)' : 'Restaurant' },
        Datum: { label: 'Datum', value: dateNl },
        Uur: { label: 'Uur', value: (g ? (moment.value === 'lunch' ? 'Lunch, ' : 'Diner, ') : '') + val('Uur') },
        Personen: { label: 'Aantal personen', value: val('Personen') },
        Voornaam: { label: 'Voornaam', value: val('Voornaam') },
        Naam: { label: 'Naam', value: val('Naam') },
        Email: { label: 'E-mail', value: val('Email') },
        Telefoon: { label: 'Telefoon', value: val('Telefoon') },
        Opmerkingen: { label: 'Opmerkingen', value: val('Opmerkingen') },
        Taal: { label: 'Taal van de klant', value: LANG_NL[LANG] || LANG }
      };
      var subject = 'Reservatieaanvraag: ' + (d ? NL_DAYS_SHORT[d.getDay()] + ' ' + d.getDate() + ' ' + NL_MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear() : '') +
        ', ' + (g ? moment.value + ' ' : '') + val('Uur') + ', ' + val('Personen') + ' pers.' + (g ? ' (groep)' : '') +
        ' – ' + val('Voornaam') + ' ' + val('Naam');
      return { fields: fields, subject: subject };
    });
  });
})();
