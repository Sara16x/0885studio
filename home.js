// 0885studio: home. Scrolling pulls the cards out of the drawer, one by one.
(function () {
    'use strict';
    var root = document.documentElement;
    var main = document.getElementById('main');
    var stage = document.querySelector('.stage');
    var cards = Array.from(document.querySelectorAll('.card'));
    var labels = document.createElement('div');
    var front = -1, queued = false;

    root.classList.add('js');
    main.style.setProperty('--n', cards.length - 1);
    labels.className = 'labels';
    labels.setAttribute('aria-hidden', 'true');
    labels.innerHTML = '<p></p><p></p>';
    stage.append(labels);

    function step() { return (main.offsetHeight - innerHeight) / (cards.length - 1); }

    function draw() {
        queued = false;
        // White logo once the violet 0885 is underneath it
        root.classList.toggle('closing', scrollY > main.offsetHeight - 40);
        var raw = Math.max(0, Math.min(cards.length - 1, scrollY / step()));
        // Each card rests in place for a while before leaving
        var i = Math.floor(raw), t = Math.max(0, Math.min(1, (raw - i - .25) / .5));
        var p = i + t * t * (3 - 2 * t);
        var h = innerHeight;
        cards.forEach(function (c, n) {
            var d = n - p, hide = d <= -1 || d > 6.5;
            c.style.visibility = hide ? 'hidden' : '';
            c.style.zIndex = 100 - n;
            if (hide) return;
            c.style.transform = d < 0
                ? 'translateY(' + -d * h * .75 + 'px)'
                : 'perspective(' + h * 1.6 + 'px) translateY(' + -d * h * .053 + 'px) scale(' + (1 - d * .035) + ') rotateX(' + Math.min(d, 1) * 9 + 'deg)';
        });
        var now = Math.round(p);
        if (now === front) return;
        front = now;
        labels.children[0].textContent = cards[now].querySelector('h2').textContent;
        labels.children[1].textContent = cards[now].querySelector('p').textContent;
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

    cards.forEach(function (c, n) {
        var a = c.querySelector('a');
        if (!a) return;
        // A card at the back comes to the front first, then opens
        a.addEventListener('click', function (e) {
            if (n !== front && !e.metaKey && !e.ctrlKey) { e.preventDefault(); scrollTo(0, n * step()); }
        });
        a.addEventListener('focus', function () {
            if (a.matches(':focus-visible')) scrollTo(0, n * step());
        });
    });

    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    draw();
}());
