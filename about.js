// 0885studio: About. The projects at the foot of the page, filed on a diagonal as in the home archive,
// in a frame. They advance while the frame goes by, and can be dragged sideways; the page is never held.
// Over a project, the mouse becomes its name.
(function () {
    'use strict';
    var root = document.documentElement, stage = document.querySelector('.stage'), list = stage.querySelector('ul');
    var still = matchMedia('(prefers-reduced-motion: reduce)');
    var count = list.children.length;

    // A second set fills the back of the drawer, so that there is no seam
    Array.from(list.children).forEach(function (c) {
        var copy = c.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelector('a').tabIndex = -1;
        list.append(copy);
    });
    var cards = Array.from(list.children), total = cards.length;
    var facts = cards.map(function (c) {
        var m = c.querySelector('p').textContent.match(/^(.*), (\d{4})$/);
        return { name: c.querySelector('h3').textContent, about: m[1], year: m[2], href: c.querySelector('a').href };
    });
    var lift = cards.map(function () { return 0; });

    function add(parent, name, html) {
        var e = document.createElement('div');
        e.className = name;
        e.setAttribute('aria-hidden', 'true');
        e.innerHTML = html;
        parent.append(e);
        return e;
    }
    var entry = '<div class="row"><span></span><span></span></div><small></small>';
    var mouse = add(document.body, 'mouse entry', entry), label = add(stage, 'entry', entry);
    function write(e, n) {
        if (e.shown === n) return;
        e.shown = n;
        var words = e.querySelectorAll('span');
        words[0].textContent = facts[n].name;
        words[1].textContent = facts[n].year;
        e.lastChild.textContent = facts[n].about;
    }

    var W, H, side, dx, dy, midY;
    var pos = 0, target = 0, speed = 0, opening = 0, opened = false, running = false, before = 0;
    var point = null, tapped = -1, focused = -1, over = -1;
    var PASS = 6;                   // projects that go by while the frame crosses the screen
    var pulled = 0, hold = null, moved = false;

    function measure() {
        W = stage.clientWidth; H = stage.clientHeight;
        var tall = H > W;
        side = cards[0].offsetWidth;
        dx = W * (tall ? .13 : .078);
        dy = H * (tall ? .098 : .105);
        midY = H / 2;
        scrolled();
    }
    function scrolled() {
        var gone = (innerHeight - stage.getBoundingClientRect().top) / (innerHeight + H);
        target = (Math.max(0, Math.min(1, gone)) - .5) * PASS + pulled;
        wake();
    }
    function depth(n) { return ((n - pos + total / 2) % total + total) % total - total / 2; }

    function draw(now) {
        var dt = Math.min(.05, (now - before) / 1000 || .016), busy = false;
        before = now;
        if (still.matches) { pos = target; speed = 0; }
        else {
            var w = 14, gap = pos - target, e = Math.exp(-w * dt), q = (speed + w * gap) * dt;
            speed = (speed - w * q) * e;
            pos = target + (gap + q) * e;
        }
        if (Math.abs(target - pos) < .0005 && Math.abs(speed) < .002) { pos = target; speed = 0; } else busy = true;
        if (opened && opening < 1) {
            opening = still.matches ? 1 : Math.min(1, opening + Math.min(dt, 1 / 24) / 1.3);
            busy = true;
        }
        var t = opening, spread = t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;

        // What is under the mouse, also when it is the cards that move
        var hit = point && opening === 1 && document.elementFromPoint(point.x, point.y);
        over = hit && !root.classList.contains('open') ? cards.indexOf(hit.closest('.card')) : -1;
        var calm = Math.abs(target - pos) < .02, raised = over >= 0 ? (calm ? over : -1) : focused >= 0 ? focused : tapped;

        var front = 0, near = Infinity;
        cards.forEach(function (c, n) {
            var d = depth(n), up = n === raised ? 1 : 0;
            lift[n] += (up - lift[n]) * (still.matches ? 1 : 1 - Math.exp(-dt * 9));
            if (Math.abs(up - lift[n]) < .002) lift[n] = up; else busy = true;
            c.classList.toggle('up', !!up);
            if (Math.abs(d) < near) { near = Math.abs(d); front = n; }
            var fx = W / 2 + d * dx, fy = midY - d * dy;
            var hide = fx < -side || fx > W + side || fy < -side || fy > H + side;
            c.style.visibility = hide ? 'hidden' : '';
            if (hide) return;
            c.style.zIndex = 1000 - Math.round(pos + d);
            c.style.transform = 'translate3d(' + (W / 2 + d * dx * spread - side / 2).toFixed(2) + 'px,' +
                (midY - d * dy * spread - lift[n] * side * .2 - side / 2).toFixed(2) + 'px,0) scale(' + (.5 + spread / 2).toFixed(4) + ') skewY(12deg)';
        });

        mouse.classList.toggle('on', over >= 0);
        if (over >= 0) {
            write(mouse, over);
            var half = mouse.offsetWidth / 2;
            mouse.style.transform = 'translate(' + (Math.max(half, Math.min(root.clientWidth - half, point.x)) - half) + 'px,' + (point.y - mouse.offsetHeight / 2) + 'px)';
        }
        write(label, raised < 0 ? front : raised);
        running = busy;
        if (busy) requestAnimationFrame(draw);
    }
    function wake() { if (!running) { running = true; before = 0; requestAnimationFrame(draw); } }

    addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        point = { x: e.clientX, y: e.clientY };
        if (over >= 0 || stage.contains(e.target)) wake();
    });
    root.addEventListener('pointerleave', function () { point = null; wake(); });
    addEventListener('scroll', function () { tapped = -1; scrolled(); }, { passive: true });
    addEventListener('resize', measure);
    addEventListener('pageshow', function () { tapped = -1; wake(); });

    // Dragged sideways, with the mouse or a finger. Up and down always belongs to the page
    function pull(px) { pulled -= px / dx; tapped = -1; scrolled(); }
    stage.addEventListener('pointerdown', function (e) { moved = false; if (!e.button) hold = { x: e.clientX, t: e.timeStamp, v: 0 }; });
    addEventListener('pointermove', function (e) {
        if (!hold) return;
        var by = e.clientX - hold.x, dt = Math.max(1, e.timeStamp - hold.t);
        if (!moved && Math.abs(by) < 6) return;
        moved = true;
        hold = { x: e.clientX, t: e.timeStamp, v: .7 * by / dt + .3 * hold.v };
        pull(by);
    });
    addEventListener('pointerup', function (e) {
        if (hold && moved && e.timeStamp - hold.t < 80) pull(hold.v * 250);
        hold = null;
    });
    addEventListener('pointercancel', function () { hold = null; });
    stage.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();         // a sideways swipe on a trackpad
        pull(-e.deltaX * .6);
    }, { passive: false });

    cards.forEach(function (c, n) {
        var a = c.querySelector('a'), touch = false;
        // On touch the first tap raises and names a project, the second opens it
        a.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; if (touch) point = null; });
        a.addEventListener('click', function (e) {
            if (moved) { e.preventDefault(); return; }
            if (touch && tapped !== n) { e.preventDefault(); tapped = n; wake(); }
        });
        a.addEventListener('focus', function () {
            if (!a.matches(':focus-visible')) return;
            focused = n;
            stage.scrollIntoView({ block: 'center' });
            scrolled();
            pulled += ((n - target + total / 2) % total + total) % total - total / 2;
            scrolled();
        });
        a.addEventListener('blur', function () { focused = -1; wake(); });
        a.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });

    // Covers are fetched on the way down; the drawer opens once, when it comes into view
    new IntersectionObserver(function (seen, o) {
        if (!seen[0].isIntersecting) return;
        o.disconnect();
        cards.forEach(function (c) { c.querySelector('img').loading = 'eager'; });
    }, { rootMargin: '150% 0px' }).observe(stage);
    new IntersectionObserver(function (seen, o) {
        if (!seen[0].isIntersecting) return;
        o.disconnect();
        var covers = cards.map(function (c) { return c.querySelector('img').decode().catch(function () {}); });
        Promise.race([Promise.all(covers), new Promise(function (r) { setTimeout(r, 3000); })]).then(function () { opened = true; stage.classList.add('filed'); wake(); });
    }, { threshold: .45 }).observe(stage);

    measure();
}());
