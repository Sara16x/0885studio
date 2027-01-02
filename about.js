// 0885studio: About. On the red screen the words lie scattered; when it comes into view they connect
// into the sentence, once, and the invitation rings.
(function () {
    'use strict';
    var bye = document.querySelector('.bye');
    if (!bye || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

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
