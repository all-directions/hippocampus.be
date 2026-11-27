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

  /* ---------- Jaartal in de footer ---------- */
  document.querySelectorAll('.copyright-year').forEach(function (s) { s.textContent = new Date().getFullYear(); });

  /* ---------- Contactformulier ---------- */
  var endpointMeta = document.querySelector('meta[name="contactform-endpoint"]');
  document.querySelectorAll('form.js-contactform').forEach(function (form) {
    var status = form.querySelector('.js-form-status');
    var button = form.querySelector('button[type="submit"]');
    function say(msg, ok) { if (status) { status.textContent = msg; status.className = 'js-form-status hp-form-status ' + (ok ? 'is-ok' : 'is-error'); } }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { say(T.invalid); form.reportValidity && form.reportValidity(); return; }
      var data = new FormData(form);
      if (!data.get('cf-turnstile-response')) { say(T.captcha); return; }
      var payload = {
        site: (document.querySelector('meta[name="contactform-site"]') || {}).content || location.hostname.replace(/^www\./, ''),
        lang: LANG,
        page: location.pathname,
        turnstileToken: data.get('cf-turnstile-response'),
        website: data.get('website') || '',
        fields: {}
      };
      form.querySelectorAll('input[name], textarea[name], select[name]').forEach(function (el) {
        if (el.name === 'website' || el.name.indexOf('cf-') === 0 || el.type === 'hidden') return;
        var label = form.querySelector('label[for="' + el.id + '"]');
        payload.fields[el.name] = { label: label ? label.textContent.trim() : el.name, value: el.value };
      });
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
  });
})();
