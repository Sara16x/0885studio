// 0885studio: project page. The phone menu, the squares on prev and next, and the opening once the first photograph is ready.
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
    document.querySelectorAll('.turn a').forEach(function (a) {
        var img = a.querySelector('img');
        function place(x, y) {
            img.classList.add('on');
            var s = img.offsetWidth, edge = 8, w = root.clientWidth;
            img.style.left = Math.max(edge, Math.min(w - s - edge, x - s / 2)) + 'px';
            img.style.top = Math.max(edge, y - s - 14) + 'px';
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

    function show() { root.classList.remove('wait'); }
    document.querySelector('.photos img').decode().then(show, show);
    setTimeout(show, 3000);
}());
