/* GabuMza Web Studio. Sin dependencias; el contenido se ve aunque este archivo no cargue. */
(function () {
    'use strict';
    var doc = document;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var IO = 'IntersectionObserver' in window;
    function $(s, c) { return (c || doc).querySelector(s); }
    function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
    function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('[aura]', e); } }

    /* Sombra de la cabecera al bajar */
    safe(function () {
        var head = $('header.sticky') || $('nav.sticky');
        if (!head) return;
        head.classList.add('aura-head');
        $$('a', head).forEach(function (a) {
            if (a.closest('.lg\\:flex') && !a.querySelector('img') && !/^https?:/.test(a.getAttribute('href') || '')) a.classList.add('aura-link');
        });
        function onScroll() { head.classList.toggle('is-scrolled', window.scrollY > 24); }
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    });

    /* Aurora, brillo del cursor y barra de progreso */
    safe(function () {
        var bg = doc.createElement('div');
        bg.className = 'aura-bg';
        bg.setAttribute('aria-hidden', 'true');
        bg.innerHTML = '<i></i><i></i><i></i><b></b>';
        doc.body.insertBefore(bg, doc.body.firstChild);
        var bar = doc.createElement('div');
        bar.className = 'aura-progress';
        bar.setAttribute('aria-hidden', 'true');
        doc.body.appendChild(bar);
        var busy = false;
        function onScroll() {
            var h = doc.documentElement.scrollHeight - window.innerHeight;
            bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0).toFixed(4) + ')';
            busy = false;
        }
        window.addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(onScroll); } }, { passive: true });
        onScroll();
        if (!fine || reduce) return;
        var glow = $('b', bg), x = 0, y = 0, waiting = false;
        doc.addEventListener('pointermove', function (e) {
            x = e.clientX; y = e.clientY;
            if (waiting) return;
            waiting = true;
            requestAnimationFrame(function () {
                bg.classList.add('has-cursor');
                glow.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
                var hx = $('.hx');
                if (hx) {
                    var r = hx.getBoundingClientRect();
                    hx.style.setProperty('--mx', Math.max(-1, Math.min(1, (x - r.left - r.width / 2) / window.innerWidth * 2)).toFixed(3));
                    hx.style.setProperty('--my', Math.max(-1, Math.min(1, (y - r.top - r.height / 2) / window.innerHeight * 2)).toFixed(3));
                }
                waiting = false;
            });
        }, { passive: true });
    });

    /* Entradas al hacer scroll, solo para lo que todavía no está en pantalla */
    safe(function () {
        if (!IO || reduce) return;
        var groups = [
            ['#pricing .grid > div', ''], ['.space-y-4 > div', ''], ['.dg-card', 'v-scale'], ['.dg-step', ''], ['.pr-next', 'v-scale'],
            ['.pr-grid > .pr-stage', 'v-left'], ['.pr-grid > .pr-card', 'v-right'], ['[data-rail]', ''],
            ['main > section ~ section h2', ''], ['#pricing h2, #pricing h2 + p', '']
        ];
        if (/servicios/.test(location.pathname)) {
            groups.push(['main > section ~ section > div:first-child', 'v-left'], ['main > section ~ section > div:nth-child(2)', 'v-right']);
        }
        var io = new IntersectionObserver(function (entries) {
            entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, n) {
                e.target.style.setProperty('--d', Math.min(n, 4) * 90 + 'ms');
                e.target.classList.remove('aura-wait');
                io.unobserve(e.target);
                setTimeout(function () { e.target.classList.remove('aura-in'); }, 1100);
            });
        }, { rootMargin: '0px 0px -30px 0px' });
        groups.forEach(function (g) {
            var list;
            try { list = $$(g[0]); } catch (err) { return; }
            list.forEach(function (el) {
                if (el.classList.contains('aura-in') || el.getBoundingClientRect().top < window.innerHeight) return;
                el.classList.add('aura-in', 'aura-wait');
                if (g[1]) el.classList.add(g[1]);
                io.observe(el);
            });
        });
    });

    /* Inclinación del navegador en «Páginas realizadas» */
    safe(function () {
        if (!fine || reduce) return;
        $$('[data-pr]').forEach(function (stage) {
            var win = $('.pr-browser', stage);
            stage.addEventListener('pointermove', function (e) {
                var r = stage.getBoundingClientRect();
                win.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2) + 'deg');
                win.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -5).toFixed(2) + 'deg');
            });
            stage.addEventListener('pointerleave', function () { win.style.setProperty('--ry', '0deg'); win.style.setProperty('--rx', '0deg'); });
        });
    });

    /* Las animaciones se detienen cuando no se ven (ahorra batería y evita tirones) */
    safe(function () {
        if (!IO) return;
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { e.target.classList.toggle('is-off', !e.isIntersecting); });
        });
        $$('.hx, .dg-card, .pr-stage, .aura-rail').forEach(function (el) { io.observe(el); });
    });

    /* Brillo en el borde de las tarjetas (solo con ratón) */
    safe(function () {
        $$('#pricing .grid > div, .space-y-4 > div, [class*="auto-rows"] > div').forEach(function (c) { c.classList.add('aura-card'); });
        $$('main button, header button, nav button').forEach(function (b) {
            var c = b.className;
            if (/bg-primary-container|bg-orange-500/.test(c)) b.classList.add('aura-glow', 'aura-btn', 'aura-magnetic');
            if (/bg-\[#25D366\]/.test(c)) b.classList.add('aura-pulse');
        });
        if (!fine) return;
        if (!reduce) $$('.aura-magnetic').forEach(function (b) {
            b.addEventListener('pointermove', function (e) {
                var r = b.getBoundingClientRect();
                b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px';
            });
            b.addEventListener('pointerleave', function () { b.style.translate = ''; });
        });
        doc.addEventListener('pointermove', function (e) {
            var card = e.target.closest && e.target.closest('.aura-card');
            if (!card) return;
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        }, { passive: true });
    });

    /* Carrusel: el movimiento lo hace CSS; aquí solo las flechas y el arrastre */
    safe(function () {
        var rail = $('[data-rail]'), track = rail && $('.aura-track', rail);
        if (!track || !track.getAnimations) return;
        function shift(px) {
            var a = track.getAnimations()[0];
            if (!a) { rail.scrollBy({ left: px, behavior: 'smooth' }); return; }
            var total = a.effect.getTiming().duration, half = track.scrollWidth / 2;
            var t = (a.currentTime || 0) + px / half * total;
            a.currentTime = ((t % total) + total) % total + total;
        }
        function card() { var c = $('[data-rail-card]', rail); return c ? c.offsetWidth + 24 : 320; }
        var prev = $('[data-rail-prev]'), next = $('[data-rail-next]');
        if (prev) prev.addEventListener('click', function () { shift(-card()); });
        if (next) next.addEventListener('click', function () { shift(card()); });
        var last = null;
        rail.addEventListener('pointerdown', function (e) { last = e.clientX; });
        rail.addEventListener('pointermove', function (e) { if (last !== null) { shift(last - e.clientX); last = e.clientX; } });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { rail.addEventListener(ev, function () { last = null; }); });
    });
})();
