// 0885studio: project page. The phone menu, and the opening once the first photograph is ready.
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

    function show() { root.classList.remove('wait'); }
    document.querySelector('.photos img').decode().then(show, show);
    setTimeout(show, 3000);
}());
