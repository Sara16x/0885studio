// 0885studio: home. The wheel moves the projects, the page stays still.
(function () {
    'use strict';
    var root = document.documentElement;
    var track = document.getElementById('track');
    var call = document.getElementById('call');
    var stops = Array.from(document.querySelectorAll('.project'));
    var names = Array.from(document.querySelectorAll('.index li a'));
    var still = matchMedia('(prefers-reduced-motion: reduce)');
    var centre = false, driving = false, running = false;
    var pos = 0, target = 0, last = 0, tilt = 0, active = -1;

    function get() { return centre ? track.scrollTop : track.scrollLeft; }
    function set(v) { track[centre ? 'scrollTop' : 'scrollLeft'] = v; }
    function view() { return centre ? track.clientHeight : track.clientWidth; }
    function max() { return centre ? track.scrollHeight - track.clientHeight : track.scrollWidth - track.clientWidth; }
    function clamp(v) { return Math.max(0, Math.min(max(), v)); }
    function middle(el) {
        var a = el.getBoundingClientRect(), b = track.getBoundingClientRect();
        return get() + (centre ? a.top - b.top + a.height / 2 : a.left - b.left + a.width / 2);
    }

    // Going right, the focus slides from the left edge to the right edge,
    // so the first and the last project both get their turn.
    function focus() { return get() + view() * (centre ? .5 : get() / (max() || 1)); }

    function mark() {
        var f = focus(), best = 0, dist = Infinity;
        stops.concat(call).forEach(function (el, i) {
            var d = Math.abs(middle(el) - f);
            if (d < dist) { dist = d; best = i; }
        });
        if (best === active) return;
        active = best;
        names.forEach(function (a, i) { a.classList.toggle('on', i === best); });
    }

    function tick() {
        if (driving) {
            pos += (target - pos) * .12;
            if (Math.abs(target - pos) < .5) { pos = target; driving = false; }
            set(pos);
        }
        var now = get(), speed = now - last;
        last = now;
        tilt += (Math.max(-3, Math.min(3, speed * .06)) - tilt) * .15;
        if (still.matches || Math.abs(tilt) < .01) tilt = 0;
        stops.forEach(function (el, i) { el.style.setProperty('--tilt', (i % 2 ? -tilt : tilt).toFixed(2) + 'deg'); });
        mark();
        running = driving || tilt !== 0 || speed !== 0;
        if (running) requestAnimationFrame(tick);
    }
    function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

    function goTo(v) {
        if (!driving) pos = get();
        target = clamp(v);
        if (still.matches) { set(target); mark(); return; }
        driving = true;
        wake();
    }
    function goToStop(el) {
        var m = middle(el);
        goTo(centre ? m - view() / 2 : m / (1 + view() / (max() || 1)));
    }

    // Anywhere on the screen, the wheel drives the projects
    addEventListener('wheel', function (e) {
        if (e.ctrlKey) return;
        e.preventDefault();
        var d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        if (e.deltaMode === 1) d *= 32;
        if (e.deltaMode === 2) d *= view();
        goTo((driving ? target : get()) + d * 1.2);
    }, { passive: false });

    track.addEventListener('scroll', wake, { passive: true });
    track.addEventListener('pointerdown', function () { driving = false; });
    addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        var step = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
        if (e.key === 'Home') { e.preventDefault(); goTo(0); return; }
        if (e.key === 'End') { e.preventDefault(); goTo(max()); return; }
        if (!step) return;
        e.preventDefault();
        var all = stops.concat(call);
        goToStop(all[Math.max(0, Math.min(all.length - 1, active + step))]);
    });

    // A name in the index calls its project; a project makes 0885 ring
    names.forEach(function (a, i) {
        function ringUp() { goToStop(stops[i]); stops[i].classList.add('rung'); }
        a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') ringUp(); });
        a.addEventListener('focus', function () { if (a.matches(':focus-visible')) ringUp(); });
        ['pointerleave', 'blur'].forEach(function (t) { a.addEventListener(t, function () { stops[i].classList.remove('rung'); }); });
    });
    stops.forEach(function (el) {
        el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') root.classList.add('ringing'); });
        el.addEventListener('pointerleave', function () { root.classList.remove('ringing'); });
    });

    // Ring and play only what is on screen
    var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (e.target === call) { call.classList.toggle('live', e.isIntersecting); return; }
            if (e.isIntersecting && !still.matches) e.target.play().catch(function () {});
            else e.target.pause();
        });
    }, { threshold: .2 });
    seen.observe(call);
    document.querySelectorAll('video').forEach(function (v) { seen.observe(v); });

    // Trial switch
    var right = document.getElementById('to-right'), mid = document.getElementById('to-centre');
    function mode(c) {
        var keep = Math.max(0, active);
        driving = false; centre = c;
        root.classList.toggle('centre', c);
        right.setAttribute('aria-pressed', !c);
        mid.setAttribute('aria-pressed', c);
        track.scrollLeft = track.scrollTop = 0;
        last = 0; active = -1;
        goToStop(stops.concat(call)[keep]);
        mark();
    }
    right.addEventListener('click', function () { mode(false); });
    mid.addEventListener('click', function () { mode(true); });

    addEventListener('resize', wake);
    mark();
}());
