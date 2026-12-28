// 0885studio: home. An endless archive of projects, moved by wheel, finger or arrows.
// <html data-home> chooses how they are laid out: nothing = filed on a diagonal,
// "dial" = in the holes of a telephone dial, "ring" = round, on a circle, growing towards the front.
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

    // The telephone: plate, finger stop, and in the middle the project that was dialled
    var plate = document.createElement('li'), core = document.createElement('li'), stop = document.createElement('li');
    plate.className = 'plate'; core.className = 'core'; stop.className = 'stop';
    [plate, core, stop].forEach(function (e) { e.setAttribute('aria-hidden', 'true'); });
    core.innerHTML = '<a tabindex="-1"></a>';
    stop.innerHTML = '<svg viewBox="0 0 100 24"><path d="M100 1H70C48 1 24 6 4 11a4 4 0 0 0 0 7C22 17 46 16 64 23h36z"/></svg>';
    var faces = originals.map(function (c) { return core.firstChild.appendChild(c.querySelector('img').cloneNode()); });
    faces.forEach(function (f) { f.alt = ''; });
    deck.append(plate, core, stop);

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
    var layout = root.dataset.home || '', round = !!layout, loop = round ? count : total;
    var R, cx, dialled = null;
    var SMALL = .42;                // ring: the farthest circle, against the front one
    var STEP = 2 * Math.PI / count, REST = Math.PI / 4;     // the chosen hole rests at half past four, by the stop

    function measure() {
        W = innerWidth; H = innerHeight;
        var tall = H > W, bar = document.querySelector('.top').offsetHeight, room = H - bar, size = 0;
        cx = W / 2;
        if (layout === 'dial') {
            var D = Math.min(W * .94, room * .94);
            R = D * .405; size = D * .178;
            root.style.setProperty('--d', D + 'px');
        }
        if (layout === 'ring') {
            size = Math.min(W * .4, room * .36);
            R = Math.min(W * .33, room * .385);       // as wide as fits without touching the bar
            cx = W / 2 - size * (1 - SMALL) / 4;
        }
        if (size) root.style.setProperty('--s', size + 'px'); else root.style.removeProperty('--s');
        side = cards[0].offsetWidth;
        dx = W * (tall ? .13 : .108);
        dy = H * (tall ? .098 : .145);
        midY = (H + bar) / 2;
        root.style.setProperty('--bar', bar + 'px');
    }

    function depth(n) { return ((n - pos + loop / 2) % loop + loop) % loop - loop / 2; }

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
            if (t > .92) root.classList.remove('bare');     // the projects have all but landed
        }

        if (layout === 'dial') {
            plate.style.transform = core.style.transform = 'translate(-50%,-50%) scale(' + spread.toFixed(4) + ')';
            stop.style.transform = 'rotate(' + (REST + STEP / 2) + 'rad) translateX(' + (100 * (1 - spread)).toFixed(2) + 'vmax)';
        }
        var front = 0, near = Infinity;
        cards.forEach(function (c, n) {
            if (n >= loop) { if (!c.hiddenNow) { c.hiddenNow = true; c.style.visibility = 'hidden'; } return; }
            var d = depth(n), up = n === raised ? 1 : 0;
            lift[n] += (up - lift[n]) * (still.matches ? 1 : 1 - Math.exp(-dt * 9));
            if (Math.abs(up - lift[n]) < .002) lift[n] = up; else busy = true;
            if (Math.abs(d) < near) { near = Math.abs(d); front = n; }
            if (round) {
                if (c.hiddenNow) { c.hiddenNow = false; c.style.visibility = ''; }
                // Clockwise, as a dial turns; while opening it also unwinds into place
                var angle = (layout === 'dial' ? REST : 0) - d * STEP - (1 - spread) * 3;
                var close = layout === 'dial' ? 1 + lift[n] * .1 : SMALL + (1 - SMALL) * Math.pow((1 + Math.cos(d * STEP)) / 2, 1.7);
                var far = R * spread * (layout === 'dial' ? 1 : 1 + lift[n] * .12);
                var top = Math.round(1000 - Math.abs(d) * 20);
                if (c.order !== top) { c.order = top; c.style.zIndex = top; }
                c.style.transform = 'translate3d(' + (W / 2 + (cx - W / 2) * spread + far * Math.cos(angle) - side / 2).toFixed(2) + 'px,' +
                    (midY + far * Math.sin(angle) - side / 2).toFixed(2) + 'px,0) scale(' + (close * (.3 + .7 * spread)).toFixed(4) + ')';
                return;
            }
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
            if (shown >= 0) faces[shown].classList.remove('on');
            faces[name].classList.add('on');
            core.firstChild.href = cards[name].querySelector('a').href;
            shown = name;
            labels.children[0].textContent = cards[name].querySelector('h2').textContent;
            labels.children[1].textContent = cards[name].querySelector('p').textContent;
        }
        if (dialled && Math.abs(target - pos) < .03) { location.href = dialled; dialled = null; }
        running = busy;
        if (busy) requestAnimationFrame(draw);
    }
    function wake() { if (!running) { running = true; before = 0; requestAnimationFrame(draw); } }

    // Every movement goes through here; when it ends, the nearest project settles in the middle
    function travel(by) {
        target += by;
        raised = -1;
        dialled = null;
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
        travel(d / (H * (round ? .25 : SCROLL)));
    }, { passive: false });

    // Finger: swipe up for the next project, like scrolling a page. Round layouts turn with the
    // finger, or the mouse, around their centre.
    deck.addEventListener('pointerdown', function (e) {
        moved = false;
        if (e.button || e.pointerType === 'mouse' && !round) return;
        hold = { y: e.clientY, x: e.clientX, t: e.timeStamp, v: 0 };
        if (dialled === null) target = pos;
    });
    addEventListener('pointermove', function (e) {
        if (!hold) return;
        var mx = e.clientX - hold.x, my = e.clientY - hold.y, dt = Math.max(1, e.timeStamp - hold.t);
        if (!moved && (round ? Math.hypot(mx, my) : Math.abs(my)) < 6) return;
        moved = true;
        var px = hold.x - cx, py = hold.y - midY, reach = Math.max(Math.hypot(px, py), R * .6);
        var by = round ? (px * my - py * mx) / (reach * reach) / STEP : -my / (H * SCROLL);
        travel(by);
        hold.v = .7 * by / dt + .3 * hold.v;
        hold.y = e.clientY; hold.x = e.clientX; hold.t = e.timeStamp;
    });
    function release(e) {
        var was = hold && moved, flick = was && e.timeStamp - hold.t < 80 ? hold.v * 450 : 0, held = !!hold;
        hold = null;
        if (was) travel(flick);
        else if (held && !dialled) { target = Math.round(target); wake(); }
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
            if (round && e.detail && !(e.ctrlKey || e.metaKey || e.shiftKey)) {
                // Dial it: the project runs clockwise to its resting place, then opens
                var by = Math.round(((depth(n) - (target - pos)) % count + count) % count) % count;
                if (!by) return;
                e.preventDefault();
                target = Math.round(target);
                travel(by);
                if (!touch) dialled = a.href;
                return;
            }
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

    core.firstChild.addEventListener('click', function (e) { if (moved) e.preventDefault(); });
    core.firstChild.addEventListener('dragstart', function (e) { e.preventDefault(); });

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
    function start() {
        Promise.all([Promise.race([covers, wait(8000)]), wait(seen || still.matches ? 0 : 1700)]).then(frames).then(silence).then(function () {
            root.classList.add('leaving');
            return wait(still.matches ? 0 : 340);
        }).then(function () {
            root.classList.remove('loading', 'leaving');
            measure();
            opened = true;
            wake();
        });
    }
    start();

    // Change of layout without leaving the page
    addEventListener('home', function (e) {
        if (!opened || opening < 1) return;
        layout = e.detail; round = !!layout; loop = round ? count : total;
        root.dataset.home = layout;
        opened = false; opening = spread = pos = target = speed = 0; raised = -1; seen = true; dialled = null;
        root.classList.add('loading', 'bare');
        measure();
        wake();
        start();
    });
}());
