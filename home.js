// 0885studio: home. An endless archive of projects, moved by wheel, finger or arrows.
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

    var pos = 0, target = 0, speed = 0, idle = 0, hold = null, moved = false, raised = -1, shown = -1, before = 0, running = false;
    var W, H, side, dx, dy, midY;
    var spread = 0, opening = 0, opened = false;     // 0: closed behind the logo, 1: filed
    var SCROLL = .55;               // screens of scrolling for each project

    function measure() {
        W = innerWidth; H = innerHeight;
        side = cards[0].offsetWidth;
        var tall = H > W, bar = document.querySelector('.top').offsetHeight;
        dx = W * (tall ? .13 : .108);
        dy = H * (tall ? .098 : .145);
        midY = (H + bar) / 2;
    }

    function depth(n) { return ((n - pos + total / 2) % total + total) % total - total / 2; }

    function draw(now) {
        var dt = Math.min(.05, (now - before) / 1000 || .016), busy = false;
        before = now;
        // A damped spring: it gathers speed and slows down without steps, and never overshoots
        if (still.matches) { pos = target; speed = 0; }
        else {
            var w = hold ? 28 : 8, gap = pos - target, e = Math.exp(-w * dt), q = (speed + w * gap) * dt;
            speed = (speed - w * q) * e;
            pos = target + (gap + q) * e;
        }
        if (Math.abs(target - pos) < .0005 && Math.abs(speed) < .002) { pos = target; speed = 0; } else busy = true;

        if (opened && opening < 1) {
            // Counted in frames actually shown: a slow frame delays the movement, never skips it
            opening = still.matches ? 1 : Math.min(1, opening + Math.min(dt, 1 / 30) / 1.7);
            var t = opening;
            spread = t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
            if (t < 1) busy = true;
            else root.classList.remove('bare');
        }

        var front = 0, near = Infinity;
        cards.forEach(function (c, n) {
            var d = depth(n), up = n === raised ? 1 : 0;
            lift[n] += (up - lift[n]) * (still.matches ? 1 : 1 - Math.exp(-dt * 9));
            if (Math.abs(up - lift[n]) < .002) lift[n] = up; else busy = true;
            if (Math.abs(d) < near) { near = Math.abs(d); front = n; }
            var x = W / 2 + d * dx * spread, y = midY - d * dy * spread - lift[n] * side * .2;
            var fx = W / 2 + d * dx, fy = midY - d * dy;    // where it will rest
            var hide = fx < -side || fx > W + side || fy < -side || fy > H + side;
            if (c.hiddenNow !== hide) { c.hiddenNow = hide; c.style.visibility = hide ? 'hidden' : ''; }
            if (hide) return;
            // The order changes only when a card goes round the loop, not at every frame
            var z = 100000 - Math.round(pos + d);
            if (c.order !== z) { c.order = z; c.style.zIndex = z; }
            c.style.transform = 'translate3d(' + (x - side / 2).toFixed(2) + 'px,' + (y - side / 2).toFixed(2) + 'px,0) scale(' +
                (.5 + spread / 2).toFixed(4) + ') skewY(12deg)';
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

    // Every movement goes through here; when it ends, the nearest project settles in the middle
    function travel(by) {
        target += by;
        raised = -1;
        clearTimeout(idle);
        idle = setTimeout(function () { if (!hold) { target = Math.round(target); wake(); } }, 180);
        wake();
    }

    // The bar in negative
    (function () {
        var bar = document.querySelector('.top'), nav = bar.querySelector('nav');
        var links = Array.from(nav.querySelectorAll('a'));
        var neg = document.createElement('div');
        neg.className = 'neg';
        neg.inert = true;
        neg.setAttribute('aria-hidden', 'true');
        neg.append(bar.querySelector('.logo').cloneNode(true), nav.cloneNode(true));
        neg.lastChild.removeAttribute('id');
        bar.append(neg);
        var words = Array.from(neg.querySelectorAll('nav a'));

        function open(n) {
            var r = links[n].getBoundingClientRect(), from = r.left + r.width / 2 + 'px';
            if (!neg.classList.contains('on') && neg.style.getPropertyValue('--from') !== from) {
                neg.style.transition = 'none';
                neg.style.setProperty('--from', from);
                neg.offsetWidth;
                neg.style.transition = '';
            }
            neg.style.setProperty('--from', from);      // it will close on the last word touched
            neg.classList.add('on');
            words.forEach(function (w, i) { w.classList.toggle('hit', i === n); });
        }
        function close() {
            neg.classList.remove('on');
            words.forEach(function (w) { w.classList.remove('hit'); });
        }
        links.forEach(function (a, n) {
            a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') open(n); });
            a.addEventListener('focus', function () { if (a.matches(':focus-visible')) open(n); });
            a.addEventListener('blur', close);
        });
        nav.addEventListener('pointerleave', close);
    }());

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
        travel(d / (H * SCROLL));
    }, { passive: false });

    // Finger: swipe up for the next project, like scrolling a page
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
        travel(-dy / (H * SCROLL));
        hold.v = .7 * dy / dt + .3 * hold.v;
        hold.y = e.clientY; hold.t = e.timeStamp;
        wake();
    });
    function release(e) {
        var flick = hold && moved && e.timeStamp - hold.t < 80 ? -hold.v * 450 / (H * SCROLL) : 0, was = hold && moved;
        hold = null;
        if (was) travel(flick);
    }
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);

    addEventListener('keydown', function (e) {
        var step = { ArrowDown: 1, ArrowRight: 1, PageDown: 4, ArrowUp: -1, ArrowLeft: -1, PageUp: -4 }[e.key];
        if (!step || root.classList.contains('open') || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        target = Math.round(target);
        travel(step);
    });

    // Pointing at a card raises it and names it. On touch: first tap raises, second opens.
    deck.addEventListener('pointermove', function (e) {
        // Not while things move: cards passing under a resting pointer must not jump
        if (e.pointerType !== 'mouse' || opening < 1 || Math.abs(target - pos) > .02 || !(e.movementX || e.movementY)) return;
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
            target = Math.round(pos + depth(n));
            wake();
        });
        a.addEventListener('blur', function () { if (raised === n) { raised = -1; wake(); } });
    });

    addEventListener('resize', function () { measure(); wake(); });
    measure();

    // Opening. The logo rings in the middle until the covers are ready.
    var logo = document.querySelector('.logo');
    var seen = false;
    try {
        // Coming back from a project is quick; a reload rings in full
        var entry = performance.getEntriesByType('navigation')[0];
        seen = sessionStorage.getItem('0885-rang') && !(entry && entry.type === 'reload');
        sessionStorage.setItem('0885-rang', '1');
    } catch (e) { /* private mode */ }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    wake();                                     // first paint, unseen
    var covers = Promise.all(cards.map(function (c) {
        return c.querySelector('img').decode().catch(function () {});
    }));
    // Let the ring finish: the logo leaves while it is still
    function silence() {
        var ring = logo.firstElementChild.getAnimations()[0];
        var at = ring ? ring.currentTime % 1600 : 800;
        return at < 780 ? wait(790 - at) : null;
    }
    function frames() { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); }
    Promise.all([Promise.race([covers, wait(8000)]), wait(seen || still.matches ? 0 : 1700)]).then(frames).then(silence).then(function () {
        root.classList.add('leaving');
        return wait(still.matches ? 0 : 340);
    }).then(function () {
        root.classList.add('unsigned');
        root.classList.remove('loading', 'leaving');
        measure();
        opened = true;
        wake();
        return wait(still.matches ? 0 : 500);
    }).then(function () {
        root.classList.remove('unsigned');
    });
}());
