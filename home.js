// 0885studio: home. An endless drawer of projects, moved by wheel, finger or arrows.
(function () {
    'use strict';
    var root = document.documentElement;
    var deck = document.querySelector('.deck');
    var originals = Array.from(deck.children);
    var count = originals.length;
    var still = matchMedia('(prefers-reduced-motion: reduce)');

    // A second set of cards fills the back of the drawer, so the loop has no seam
    originals.forEach(function (c) {
        var copy = c.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelector('a').tabIndex = -1;
        deck.append(copy);
    });
    var cards = Array.from(deck.children);
    var total = cards.length;
    var lift = cards.map(function () { return 0; });

    var labels = document.createElement('div');
    labels.className = 'labels';
    labels.setAttribute('aria-hidden', 'true');
    labels.innerHTML = '<p></p><p></p>';
    document.body.append(labels);
    root.classList.add('js');

    var pos = 0, target = 0, raised = -1, shown = -1, before = 0, running = false;
    var H, cardH;

    function measure() { H = innerHeight; cardH = cards[0].offsetWidth / 2; }

    // Each step back is a little shorter and the card a little smaller
    var SHRINK = .965, PITCH = .098, FRONT = .84;
    var SCROLL = .55;   // screens of scrolling for each project
    function top(d) { return H * (FRONT - PITCH * (1 - Math.pow(SHRINK, d)) / (1 - SHRINK)); }

    // Every project rests in place for a while, then gives way to the next
    function rest(v) {
        var i = Math.floor(v), t = Math.max(0, Math.min(1, (v - i - .25) / .5));
        return i + t * t * (3 - 2 * t);
    }
    function depth(n) { return ((n - rest(pos) + 2) % total + total) % total - 2; }

    function draw(now) {
        var dt = Math.min(.05, (now - before) / 1000 || .016), busy = false;
        before = now;
        var ease = still.matches ? 1 : 1 - Math.exp(-dt * 14);
        pos += (target - pos) * ease;
        if (Math.abs(target - pos) < .0005) pos = target; else busy = true;

        var front = 0, near = Infinity;
        cards.forEach(function (c, n) {
            var d = depth(n), up = n === raised ? 1 : 0;
            lift[n] += (up - lift[n]) * (still.matches ? 1 : 1 - Math.exp(-dt * 9));
            if (Math.abs(up - lift[n]) < .002) lift[n] = up; else busy = true;
            if (Math.abs(d) < near) { near = Math.abs(d); front = n; }
            var hide = d > 14;
            c.style.visibility = hide ? 'hidden' : '';
            if (hide) return;
            var s = Math.pow(SHRINK, d);
            c.style.zIndex = Math.round(100 - d * 4);
            c.style.transform = 'translate3d(0,' + (top(d) - lift[n] * cardH * s * .34).toFixed(2) + 'px,0) scale(' + s.toFixed(4) +
                ') perspective(' + H * 1.5 + 'px) rotateX(-26deg)';
        });

        var name = (raised < 0 ? front : raised) % count;
        if (name !== shown) {
            shown = name;
            labels.children[0].textContent = cards[name].querySelector('h2').textContent;
            labels.children[1].textContent = cards[name].querySelector('p').textContent;
        }
        running = busy;
        if (busy) requestAnimationFrame(draw);
    }
    function wake() { if (!running) { running = true; before = 0; requestAnimationFrame(draw); } }

    // Phone menu
    var burger = document.querySelector('.burger'), menu = document.getElementById('menu');
    function toggle(open) {
        root.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', open);
        deck.inert = open;
    }
    burger.addEventListener('click', function () { toggle(!root.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
    addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && root.classList.contains('open')) { toggle(false); burger.focus(); }
    });
    matchMedia('(max-width: 700px)').addEventListener('change', function () { toggle(false); });

    addEventListener('wheel', function (e) {
        if (e.ctrlKey || root.classList.contains('open')) return;
        e.preventDefault();
        var d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        if (e.deltaMode === 1) d *= 32;
        if (e.deltaMode === 2) d *= H;
        target += d / (H * SCROLL);
        wake();
    }, { passive: false });

    // Finger: swipe up for the next project, like scrolling a page
    var hold = null, moved = false;
    deck.addEventListener('pointerdown', function (e) {
        moved = false;
        if (e.pointerType === 'mouse') return;
        hold = { y: e.clientY, x: e.clientX, t: e.timeStamp, v: 0 };
        target = pos;
    });
    addEventListener('pointermove', function (e) {
        if (!hold) return;
        var dy = e.clientY - hold.y, dt = Math.max(1, e.timeStamp - hold.t);
        if (!moved && Math.abs(dy) < 6) return;
        if (!moved) { moved = true; raised = -1; }
        target -= dy / (H * SCROLL);
        hold.v = .7 * dy / dt + .3 * hold.v;
        hold.y = e.clientY; hold.t = e.timeStamp;
        wake();
    });
    function release(e) {
        if (hold && moved && e.timeStamp - hold.t < 80) { target -= hold.v * 450 / (H * SCROLL); wake(); }
        hold = null;
    }
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);

    addEventListener('keydown', function (e) {
        var step = { ArrowDown: 1, ArrowRight: 1, PageDown: 4, ArrowUp: -1, ArrowLeft: -1, PageUp: -4 }[e.key];
        if (!step || root.classList.contains('open') || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        target = Math.round(target) + step;
        wake();
    });

    // Pointing at a card raises it and names it. On touch: first tap raises, second opens.
    deck.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var c = e.target.closest('.card'), n = c ? cards.indexOf(c) : -1;
        if (n !== raised) { raised = n; wake(); }
    });
    root.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { raised = -1; wake(); } });
    cards.forEach(function (c, n) {
        var a = c.querySelector('a'), touch = false;
        a.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; });
        a.addEventListener('click', function (e) {
            if (moved) { e.preventDefault(); return; }
            if (touch && raised !== n) { e.preventDefault(); raised = n; wake(); }
        });
        a.addEventListener('dragstart', function (e) { e.preventDefault(); });
        a.addEventListener('focus', function () {
            if (!a.matches(':focus-visible')) return;
            raised = n;
            target = Math.round(rest(pos) + depth(n)) - 1;
            wake();
        });
        a.addEventListener('blur', function () { if (raised === n) { raised = -1; wake(); } });
    });

    addEventListener('resize', function () { measure(); wake(); });
    measure();
    wake();
}());
