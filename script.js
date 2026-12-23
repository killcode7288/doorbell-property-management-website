// Doorbell PM: menu, front-door bell, clocks and enquiry form.
(function () {
  var $ = function (s) { return document.querySelector(s); };

  // Phone menu
  var menu = $('.menu'), nav = $('.nav');
  if (menu) menu.addEventListener('click', function () { show(!nav.classList.contains('show')); });
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) show(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('show')) { show(false); menu.focus(); } });
  function show(open) {
    nav.classList.toggle('show', open);
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
  }

  // Ring the bell: it swings, chimes and the door opens
  var stage = $('.stage'), bell = $('.bell');
  function chime() {
    try {
      var C = window.AudioContext || window.webkitAudioContext, c = new C(), t = c.currentTime;
      [[880, .16, 1.8], [1760, .07, 1.2], [2430, .045, .8], [3560, .02, .5]].forEach(function (p) {
        var o = c.createOscillator(), g = c.createGain();
        o.frequency.value = p[0]; g.gain.setValueAtTime(p[1], t);
        g.gain.exponentialRampToValueAtTime(.0001, t + p[2]);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + p[2]);
      });
      setTimeout(function () { c.close(); }, 2200);
    } catch (e) {}
  }
  if (stage) {
    stage.classList.add('settle');
    bell.addEventListener('click', function () {
      var open = !stage.classList.contains('open');
      stage.classList.remove('settle', 'ringing'); void stage.offsetWidth;
      stage.classList.add('ringing'); stage.classList.toggle('open', open);
      bell.setAttribute('aria-expanded', open);
      $('.bell-note').textContent = open ? 'Come in' : 'Ring the bell';
      chime();
    });
  }

  // The front of the house follows the time in Accra. The porch light switches it by hand.
  var hero = $('.hero'), porch = $('.porch'), line = $('.accra'), byHand = false;
  function accra() {
    var p = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Accra' }).format(new Date());
    var h = parseInt(p, 10);
    if (!byHand) night(h >= 18 || h < 6);
    line.hidden = false;
    line.textContent = 'It\u2019s ' + p + ' in Accra' + (porch.getAttribute('aria-pressed') === 'true' ? ', and the porch light is on.' : '.');
  }
  function night(on) { hero.classList.toggle('night', on); porch.setAttribute('aria-pressed', on); }
  if (porch) {
    accra(); setInterval(accra, 15000);
    porch.addEventListener('click', function () { byHand = true; night(porch.getAttribute('aria-pressed') !== 'true'); accra(); });
  }

  // Phones: once the first screen has scrolled away, keep WhatsApp and the form within reach
  var quick = $('.quick'), first = $('.hero, .phead'), last = $('footer');
  if (quick && 'IntersectionObserver' in window) {
    var seen = new Map(), io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
      quick.classList.toggle('up', !seen.get(first) && !seen.get(last));
    });
    io.observe(first); io.observe(last);
  }

  // Pull the wire: it runs through each step and rings the bell in Ghana
  var run = $('.run'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (run) {
    var steps = run.querySelectorAll('.steps li'), far = $('.far'), busy = false;
    $('.pull').addEventListener('click', function () {
      if (busy) return; busy = true;
      steps.forEach(function (s) { s.classList.remove('lit'); });
      far.classList.remove('ringing'); run.classList.add('sent');
      steps.forEach(function (s, i) { setTimeout(function () { s.classList.add('lit'); }, calm ? 0 : 300 + i * 390); });
      setTimeout(function () { far.classList.add('ringing'); chime(); run.classList.remove('sent'); busy = false; }, calm ? 0 : 1800);
    });
  }

  // Current time in both offices
  function clocks() {
    document.querySelectorAll('[data-tz]').forEach(function (el) {
      el.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', weekday: 'long', timeZone: el.dataset.tz }).format(new Date());
    });
  }
  if ($('[data-tz]')) { clocks(); setInterval(clocks, 15000); }

  // Enquiry form: opens WhatsApp or the visitor's email app with the message written out
  var form = $('#enquiry');
  if (!form) return;
  var EMAIL = 'askus@doorbellpm.com';
  var want = new URLSearchParams(location.search).get('need');
  if (want) Array.prototype.forEach.call(form.need.options, function (o) { if (o.dataset.k === want) o.selected = true; });

  function check(el, msg) {
    var e = document.getElementById(el.id + '-err'), bad = !el.value.trim();
    el.setAttribute('aria-invalid', bad); e.textContent = bad ? msg : ''; e.hidden = !bad;
    return !bad;
  }
  // An error clears as soon as the visitor starts fixing it
  [form.who, form.message].forEach(function (el) {
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(el, ''); });
  });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var a = check(form.who, 'Enter your name so we know who to reply to.');
    var b = check(form.message, 'Tell us a little about the property or project.');
    if (!a) return form.who.focus();
    if (!b) return form.message.focus();
    var lines = ['Hello Doorbell PM,', '', form.message.value.trim(), '', 'Name: ' + form.who.value.trim(), 'I need help with: ' + form.need.value];
    if (form.live.value.trim()) lines.push('I live in: ' + form.live.value.trim());
    if (form.place.value.trim()) lines.push('Property location: ' + form.place.value.trim());
    var text = encodeURIComponent(lines.join('\n')), how = ev.submitter ? ev.submitter.value : 'whatsapp';
    var go = function () {
      if (how === 'email') location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Enquiry: ' + form.need.value) + '&body=' + text;
      else { var u = 'https://wa.me/233244316193?text=' + text, w = window.open(u, '_blank'); if (w) w.opener = null; else location.href = u; }
    };
    // Post it through the door, then open the app
    var post = $('.post');
    if (calm) go();
    else { post.hidden = false; setTimeout(function () { go(); post.hidden = true; }, 1000); }
    $('#sent').textContent = how === 'email' ? 'Your email app should now be open. Press send there to reach us.' : 'WhatsApp should now be open. Press send there to reach us.';
  });
})();
