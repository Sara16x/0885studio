// 0885studio: About. Every part of the page moves at its own speed. On the red screen the words lie
// scattered; when it comes into view they connect into the sentence, once, and the invitation rings.
(function () {
    'use strict';
    var bye = document.querySelector('.bye');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // The opening screen leaves in layers: each part is held back by a share of the scroll. Further down,
    // a part is early or late according to how far it is from the middle of the screen, where it is in place.
    var hello = [], parts = [], pics = [], list = document.querySelector('.archive'), rows = Array.from(list.querySelectorAll('li'));
    function each(what, f) { Array.from(document.querySelectorAll(what)).forEach(f); }
    each('.hello > *', function (e, i) { hello.push({ e: e, by: [.32, .23, .13][i] || .08 }); });
    each('.me section:not(.archive) > *', function (e, i) { parts.push({ e: e, by: i ? .13 : .11 }); });
    each('.pillars figure', function (e, i) { parts.push({ e: e, by: [-.07, .1, .27][i], wide: true }); });
    each('.pic', function (e) { pics.push({ e: e, img: e.firstElementChild }); });
    var seen = scrollY, before = 0, running = false, H, settle, end;

    function measure() {
        H = innerHeight;
        var all = hello.concat(parts, pics);
        all.forEach(function (p) { p.e.style.transform = ''; });
        rows.forEach(function (r) { r.style.top = ''; });
        all.forEach(function (p) {
            var r = p.e.getBoundingClientRect();
            p.mid = r.top + scrollY + r.height / 2;
            p.h = r.height;
        });
        end = list.getBoundingClientRect().top + scrollY;
        // By the foot of the page the list must have closed up
        settle = Math.max(H * .35, end - (document.documentElement.scrollHeight - H) + 20);
        move();
    }
    function put(e, y) { e.style.transform = Math.abs(y) < .05 ? '' : 'translate3d(0,' + y.toFixed(2) + 'px,0)'; }
    function move() {
        // Narrow or tall screens leave less room between one part and the next
        var phone = innerWidth <= 700, much = phone ? .5 : Math.min(1, 800 / H);
        hello.forEach(function (p) { if (seen < p.mid + H) put(p.e, Math.max(0, seen) * p.by * much); });
        parts.forEach(function (p) {
            var d = p.mid - seen - H / 2;
            if (Math.abs(d) < H * 1.5) put(p.e, phone && p.wide ? 0 : d * p.by * much);
        });
        pics.forEach(function (p) {
            var d = Math.max(-1, Math.min(1, (p.mid - seen - H / 2) / (H / 2 + p.h / 2)));
            p.img.style.transform = 'translate3d(0,' + (-d * p.h * .08).toFixed(2) + 'px,0) scale(1.17)';
        });
        var t = Math.max(0, Math.min(1, (end - seen - settle) / (H - settle)));
        // Not a transform: the cover that opens at the pointer is placed on the screen, not on its line
        rows.forEach(function (r, i) { r.style.top = t ? (t * (i + 1) * 20).toFixed(1) + 'px' : ''; });
    }
    function step(now) {
        var dt = Math.min(.05, (now - before) / 1000 || .016);
        before = now;
        seen += (scrollY - seen) * (1 - Math.exp(-dt * 12));
        if (Math.abs(scrollY - seen) < .1) { seen = scrollY; running = false; }
        move();
        if (running) requestAnimationFrame(step);
    }
    addEventListener('scroll', function () { if (!running) { running = true; before = 0; requestAnimationFrame(step); } }, { passive: true });
    addEventListener('resize', measure);
    measure();
    document.fonts.ready.then(measure);

    // One box for each word; the link, with its full stop, is one
    var words = [];
    function box(parent, before, content) {
        var s = document.createElement('span');
        s.className = 'word';
        s.append(content);
        parent.insertBefore(s, before);
        words.push(s);
        return s;
    }
    var link = bye.querySelector('a');
    bye.querySelectorAll('p').forEach(function (p) {
        Array.from(p.childNodes).forEach(function (n) {
            if (n === link) { var next = n.nextSibling; box(p, next, n).append(next); return; }
            if (n.nodeType !== 3 || n.parentNode !== p) return;
            n.data.split(/(\s+)/).forEach(function (t) {
                if (t.trim()) box(p, n, t); else if (t) p.insertBefore(document.createTextNode(t), n);
            });
            n.remove();
        });
    });

    // Where each word waits: a cell of a loose grid, always far from its neighbours in the sentence
    var ORDER = [9, 2, 12, 5, 15, 0, 10, 7, 13, 3, 8, 14, 1, 6, 11, 4], OFF = [.1, .7, .4, .9, .2, .55, .8, .3];
    var done = false;
    function scatter() {
        if (done) return;
        words.forEach(function (w) { w.style.transform = ''; });
        var area = bye.getBoundingClientRect(), style = getComputedStyle(bye), edge = parseFloat(style.paddingLeft), top = parseFloat(style.paddingTop);
        var cols = area.width < 700 ? 2 : 4, rows = 16 / cols;
        var cw = (area.width - 2 * edge) / cols, ch = (area.height - top - edge) / rows;
        var moves = words.map(function (w, i) {
            var r = w.getBoundingClientRect(), cell = ORDER[i % 16];
            var x = edge + cell % cols * cw + OFF[i % 8] * Math.max(0, cw - r.width);
            var y = top + Math.floor(cell / cols) * ch + OFF[(i * 3 + 1) % 8] * Math.max(0, ch - r.height);
            x = Math.min(x, area.width - edge - r.width);
            return [x - (r.left - area.left), y - (r.top - area.top)];
        });
        words.forEach(function (w, i) { w.style.transform = 'translate(' + moves[i][0].toFixed(1) + 'px,' + moves[i][1].toFixed(1) + 'px)'; });
    }
    function connect() {
        if (done) return;
        done = true;
        var last;
        words.forEach(function (w, i) {
            last = w.animate([{ transform: w.style.transform }, { transform: 'none' }], { duration: 1100, delay: 350 + i * 45, easing: 'cubic-bezier(.7, 0, .15, 1)', fill: 'backwards' });
            w.style.transform = '';
        });
        last.finished.then(function () {
            link.classList.add('rings');
            link.addEventListener('animationend', function () { link.classList.remove('rings'); }, { once: true });
        });
    }
    scatter();
    document.fonts.ready.then(scatter);
    addEventListener('resize', scatter);
    new IntersectionObserver(function (seen, o) {
        if (seen[0].isIntersecting) { o.disconnect(); connect(); }
    }, { threshold: .6 }).observe(bye);
}());
