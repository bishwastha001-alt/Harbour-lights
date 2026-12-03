/* Harbour Lights Hotel - client-side JavaScript (no libraries, no server code)
   1. Mobile navigation toggle
   2. Gallery lightbox (uses the native <dialog> element)
   3. Reviews filter and room picker
   4. Reservation form validation and feedback                       */
(function () {
  'use strict';

  /* 1. Mobile navigation ------------------------------------------ */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('open');
        toggle.focus();
      }
    });
  }

  /* 2. Lightbox ---------------------------------------------------- */
  var dlg = document.getElementById('lightbox');
  var links = Array.prototype.slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (dlg && links.length && typeof dlg.showModal === 'function') {
    var bigImg = dlg.querySelector('img');
    var caption = dlg.querySelector('figcaption');
    var count = dlg.querySelector('.lb-count');
    var index = 0;
    var opener = null;

    var show = function (i) {
      index = (i + links.length) % links.length;
      var link = links[index];
      bigImg.src = link.getAttribute('href');
      bigImg.alt = link.querySelector('img').alt;
      caption.textContent = link.getAttribute('data-caption');
      count.textContent = (index + 1) + ' of ' + links.length;
    };

    links.forEach(function (link, i) {
      link.addEventListener('click', function (e) {
        e.preventDefault();          /* without JavaScript the link simply opens the large image */
        opener = link;
        show(i);
        dlg.showModal();
      });
    });
    document.getElementById('lb-prev').addEventListener('click', function () { show(index - 1); });
    document.getElementById('lb-next').addEventListener('click', function () { show(index + 1); });
    document.getElementById('lb-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) { dlg.close(); } });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(index + 1); }
      if (e.key === 'ArrowLeft') { show(index - 1); }
    });
    dlg.addEventListener('close', function () { if (opener) { opener.focus(); } });
  }

  /* 3. Reviews filter ---------------------------------------------- */
  var chips = document.querySelectorAll('.chip[data-filter]');
  var reviews = document.querySelectorAll('.review');
  var status = document.getElementById('review-status');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var wanted = chip.getAttribute('data-filter');
      var shown = 0;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      reviews.forEach(function (r) {
        var match = wanted === 'all' || r.getAttribute('data-rating') === wanted;
        r.hidden = !match;
        if (match) { shown++; }
      });
      if (status) { status.textContent = 'Showing ' + shown + ' review' + (shown === 1 ? '' : 's') + '.'; }
    });
  });

  /* 3b. Room picker (rooms page) ----------------------------------- */
  var roomChips = document.querySelectorAll('.chip[data-room-filter]');
  var roomCards = document.querySelectorAll('.room[data-room]');
  var roomStatus = document.getElementById('room-status');
  roomChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var wanted = chip.getAttribute('data-room-filter');
      var shown = 0;
      roomChips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      roomCards.forEach(function (card) {
        var match = wanted === 'all' || card.getAttribute('data-room') === wanted;
        card.hidden = !match;
        if (match) { shown++; }
      });
      if (roomStatus) { roomStatus.textContent = 'Showing ' + shown + ' room type' + (shown === 1 ? '' : 's') + '.'; }
    });
  });

  /* 4. Reservation form -------------------------------------------- */
  var form = document.getElementById('reservation-form');
  if (!form) { return; }

  var summary = document.getElementById('error-summary');
  var success = document.getElementById('form-success');
  var checkIn = document.getElementById('checkIn');
  var checkOut = document.getElementById('checkOut');
  var requests = document.getElementById('requests');
  var counter = document.getElementById('requests-count');
  var fieldIds = ['fullName', 'email', 'phone', 'checkIn', 'checkOut', 'guests', 'roomType', 'requests', 'consent'];

  var messages = {
    fullName: { valueMissing: 'Please enter your full name.', tooShort: 'Your name must be at least 2 characters long.', patternMismatch: 'Use letters, spaces, hyphens or apostrophes only.' },
    email: { valueMissing: 'Please enter your email address.', typeMismatch: 'Enter a valid email address, for example name@example.com.' },
    phone: { patternMismatch: 'Enter 8 to 15 digits. You may use +, spaces, brackets or hyphens.' },
    checkIn: { valueMissing: 'Please choose your check-in date.', rangeUnderflow: 'Check-in cannot be in the past.', badInput: 'Enter a valid date.' },
    checkOut: { valueMissing: 'Please choose your check-out date.', rangeUnderflow: 'Check-out must be after your check-in date.', badInput: 'Enter a valid date.' },
    guests: { valueMissing: 'Please select the number of guests.' },
    roomType: { valueMissing: 'Please choose a room type, or "No preference".' },
    consent: { valueMissing: 'Please tick the box to confirm you have read how your details are used.' }
  };

  function isoDate(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function parseDate(s) { var p = s.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function nightsBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }

  var today = new Date();
  checkIn.min = isoDate(today);
  checkOut.min = isoDate(new Date(today.getTime() + 86400000));

  checkIn.addEventListener('change', function () {
    if (checkIn.value) {
      var next = parseDate(checkIn.value);
      next.setDate(next.getDate() + 1);
      checkOut.min = isoDate(next);
      if (checkOut.value) { validateField(checkOut); }
    }
  });

  function showError(field, text) {
    var wrap = field.closest('.field');
    var out = document.getElementById(field.id + '-error');
    if (text) {
      wrap.classList.add('invalid');
      field.setAttribute('aria-invalid', 'true');
      if (out) { out.textContent = text; }
    } else {
      wrap.classList.remove('invalid');
      field.removeAttribute('aria-invalid');
      if (out) { out.textContent = ''; }
    }
  }

  function validateField(field) {
    field.setCustomValidity('');
    if (field.id === 'checkOut' && field.value && checkIn.value && nightsBetween(checkIn.value, field.value) > 28) {
      field.setCustomValidity('Online enquiries are limited to 28 nights. Please contact us for longer stays.');
    }
    if (field.checkValidity()) { showError(field, ''); return ''; }
    var set = messages[field.id] || {};
    var text = field.validationMessage;
    ['valueMissing', 'typeMismatch', 'tooShort', 'patternMismatch', 'rangeUnderflow', 'badInput'].some(function (key) {
      if (field.validity[key] && set[key]) { text = set[key]; return true; }
      return false;
    });
    showError(field, text);
    return text;
  }

  fieldIds.forEach(function (id) {
    var f = document.getElementById(id);
    f.addEventListener('blur', function () { if (f.value !== '' || f.closest('.field').classList.contains('invalid')) { validateField(f); } });
    f.addEventListener('input', function () { if (f.closest('.field').classList.contains('invalid')) { validateField(f); } });
    f.addEventListener('change', function () { if (f.closest('.field').classList.contains('invalid')) { validateField(f); } });
  });

  requests.addEventListener('input', function () { counter.textContent = requests.value.length + ' / 500 characters'; });

  /* choose the room from a link such as contact.html?room=suite */
  var wantedRoom = new URLSearchParams(window.location.search).get('room');
  if (wantedRoom) { document.getElementById('roomType').value = wantedRoom; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    success.hidden = true;
    var problems = [];
    fieldIds.forEach(function (id) {
      var f = document.getElementById(id);
      var text = validateField(f);
      if (text) { problems.push({ id: id, text: text }); }
    });

    if (problems.length) {
      var list = summary.querySelector('ul');
      list.innerHTML = '';
      problems.forEach(function (p) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + p.id;
        a.textContent = p.text;
        a.addEventListener('click', function (ev) { ev.preventDefault(); document.getElementById(p.id).focus(); });
        li.appendChild(a);
        list.appendChild(li);
      });
      summary.querySelector('.count').textContent = problems.length + (problems.length === 1 ? ' problem needs' : ' problems need') + ' fixing before we can send your enquiry:';
      summary.hidden = false;
      summary.focus();
      return;
    }

    summary.hidden = true;
    var nights = nightsBetween(checkIn.value, checkOut.value);
    var select = document.getElementById('roomType');
    var rate = Number(select.options[select.selectedIndex].getAttribute('data-rate')) || 189;
    var firstName = document.getElementById('fullName').value.trim().split(/\s+/)[0];
    var fmt = { day: 'numeric', month: 'short', year: 'numeric' };
    document.getElementById('success-text').textContent =
      'Thank you, ' + firstName + '. Your enquiry for ' + nights + ' night' + (nights === 1 ? '' : 's') +
      ' (' + parseDate(checkIn.value).toLocaleDateString('en-AU', fmt) + ' to ' + parseDate(checkOut.value).toLocaleDateString('en-AU', fmt) +
      ') looks good. The estimated room cost is $' + (nights * rate) + ' AUD' + (select.value === 'any' ? ' (based on our lowest rate)' : '') +
      '. This is a prototype website, so nothing was sent or stored.';
    success.hidden = false;
    form.reset();
    counter.textContent = '0 / 500 characters';
    fieldIds.forEach(function (id) { showError(document.getElementById(id), ''); });
    success.setAttribute('tabindex', '-1');
    success.focus();
  });
})();
