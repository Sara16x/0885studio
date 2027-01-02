// 0885studio: project page. The phone menu, the squares on prev and next, the texts
// that follow the photographs, the silent videos, and the opening once the first photograph is ready.
(function () {
    'use strict';
    var root = document.documentElement, burger = document.querySelector('.burger');
    function toggle(open) {
        root.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', open);
        document.getElementById('main').inert = open;
        document.querySelector('.foot').inert = open;
    }
    burger.addEventListener('click', function () { toggle(!root.classList.contains('open')); });
    document.getElementById('menu').addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
    addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && root.classList.contains('open')) { toggle(false); burger.focus(); }
    });
    matchMedia('(max-width: 700px)').addEventListener('change', function () { toggle(false); });

    // The square of the previous and next project opens where the mouse points, and stays with it
    document.querySelectorAll('.turn a, .peek a').forEach(function (a) {
        var img = a.querySelector('img');
        function place(x, y) {
            img.classList.add('on');
            var s = img.offsetWidth, edge = 8, w = root.clientWidth;
            // In a list it opens beside the pointer, so that the names stay readable
            if (a.closest('.peek')) { x += s / 2 + 24; y += s / 2 + 14; }
            img.style.left = Math.max(edge, Math.min(w - s - edge, x - s / 2)) + 'px';
            img.style.top = Math.max(edge, Math.min(innerHeight - s - edge, y - s - 14)) + 'px';
        }
        function away() { img.classList.remove('on'); }
        function point(e) { if (e.pointerType === 'mouse') place(e.clientX, e.clientY); }
        a.addEventListener('pointerenter', point);
        a.addEventListener('pointermove', point);
        a.addEventListener('pointerleave', away);
        a.addEventListener('focus', function () {
            if (!a.matches(':focus-visible')) return;
            var r = a.getBoundingClientRect();
            place(r.left + r.width / 2, r.top);
        });
        a.addEventListener('blur', away);
        addEventListener('pageshow', away);
        img.decode().catch(function () {});         // ready before it is asked for
    });

    // Each text with a data-at belongs to the photograph of that id. On a phone it is read right before it;
    // beside the photographs, if all the texts do not fit, only the one of the passing photographs is open.
    var about = document.querySelector('.about'), turn = document.querySelector('.turn'), steps = false;
    var texts = Array.from(document.querySelectorAll('.about section[data-at]')).map(function (s) {
        var home = document.createComment('');
        s.before(home);
        return { text: s, home: home, at: document.getElementById(s.dataset.at) };
    });
    function open(n) { texts.forEach(function (t, i) { t.text.classList.toggle('now', i === n); }); }
    function follow() {
        if (!steps) return;
        var n = 0;
        texts.forEach(function (t, i) { if (t.at.getBoundingClientRect().top <= innerHeight / 2) n = i; });
        if (innerHeight + scrollY >= root.scrollHeight - 2) n = texts.length - 1;
        open(n);
    }
    function arrange() {
        var phone = innerWidth <= 700, room = innerHeight - turn.offsetHeight, most = 0;
        texts.forEach(function (t) { if (phone) t.at.before(t.text); else t.home.after(t.text); });
        about.classList.remove('steps', 'tall');
        steps = !phone && texts.length > 1 && about.offsetHeight > room;
        about.classList.toggle('steps', steps);
        texts.forEach(function (t, i) { if (steps) { open(i); most = Math.max(most, about.offsetHeight); } });
        about.classList.toggle('tall', !phone && Math.max(most, about.offsetHeight) > room);
        follow();
    }
    if (turn) {
        arrange();
        addEventListener('resize', arrange);
        addEventListener('scroll', follow, { passive: true });
        document.fonts.ready.then(arrange);
    }

    // Silent videos are fetched when they come near, and play only while in view
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var watch = new IntersectionObserver(function (list) {
        list.forEach(function (e) { if (e.isIntersecting) e.target.play().catch(function () {}); else e.target.pause(); });
    }, { rootMargin: '25% 0px' });
    document.querySelectorAll('video[loop]').forEach(function (v) { if (calm) v.controls = true; else watch.observe(v); });

    function show() { root.classList.remove('wait'); }
    var first = document.querySelector('.photos > :not(section), .portrait img'), cover = first;
    if (first.poster) { cover = new Image(); cover.src = first.poster; }
    cover.decode().then(show, show);
    setTimeout(show, 3000);
}());
