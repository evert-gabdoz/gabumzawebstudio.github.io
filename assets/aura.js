/* ==========================================================================
   GabuMza Web Studio · comportamiento «aura»
   Sin dependencias. Cada bloque funciona por separado y falla en silencio.
   ========================================================================== */
(function () {
    'use strict';
    window.__auraOK = true;

    var doc = document;
    var root = doc.documentElement;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
    function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
    function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('[aura]', e); } }

    /* ---------- Fondo aurora y brillo del cursor ---------- */
    safe(function () {
        var bg = doc.createElement('div');
        bg.className = 'aura-bg';
        bg.setAttribute('aria-hidden', 'true');
        bg.innerHTML = '<i></i><i></i><i></i><b></b>';
        doc.body.insertBefore(bg, doc.body.firstChild);

        if (!finePointer || reduce) return;
        var glow = $('b', bg);
        var tx = 0, ty = 0, cx = 0, cy = 0, running = false;
        function loop() {
            cx += (tx - cx) * 0.12;
            cy += (ty - cy) * 0.12;
            glow.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
            if (Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) requestAnimationFrame(loop);
            else running = false;
        }
        doc.addEventListener('pointermove', function (e) {
            tx = e.clientX; ty = e.clientY;
            bg.classList.add('has-cursor');
            if (!running) { running = true; requestAnimationFrame(loop); }
        }, { passive: true });
        doc.addEventListener('pointerleave', function () { bg.classList.remove('has-cursor'); });
    });

    /* ---------- Barra de progreso y cabecera ---------- */
    safe(function () {
        var bar = doc.createElement('div');
        bar.className = 'aura-progress';
        bar.setAttribute('aria-hidden', 'true');
        doc.body.appendChild(bar);

        var head = $('header.sticky') || $('nav.sticky');
        if (head) {
            head.classList.add('aura-head');
            $$('a', head).forEach(function (a) {
                if (a.closest('.lg\\:flex') && !a.querySelector('img') && a.getAttribute('href') && a.getAttribute('href').indexOf('http') !== 0) {
                    a.classList.add('aura-link');
                }
            });
        }
        var ticking = false;
        function onScroll() {
            var h = root.scrollHeight - window.innerHeight;
            var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
            bar.style.setProperty('--p', p.toFixed(4));
            if (head) head.classList.toggle('is-scrolled', window.scrollY > 24);
            ticking = false;
        }
        window.addEventListener('scroll', function () {
            if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
        }, { passive: true });
        onScroll();
    });

    /* ---------- Titulares palabra por palabra ---------- */
    safe(function () {
        $$('main h1').forEach(function (h1) {
            var i = 0;
            function walk(node, accent) {
                Array.prototype.slice.call(node.childNodes).forEach(function (n) {
                    if (n.nodeType === 3) {
                        var parts = n.nodeValue.split(/(\s+)/);
                        var frag = doc.createDocumentFragment();
                        parts.forEach(function (p) {
                            if (!p) return;
                            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(' ')); return; }
                            var w = doc.createElement('span');
                            w.className = 'aw';
                            var inner = doc.createElement('span');
                            inner.className = 'awi' + (accent ? ' aura-grad' : '');
                            inner.style.setProperty('--i', i++);
                            inner.textContent = p;
                            w.appendChild(inner);
                            frag.appendChild(w);
                        });
                        node.replaceChild(frag, n);
                    } else if (n.nodeType === 1 && n.tagName !== 'BR') {
                        var cls = n.className || '';
                        walk(n, accent || /text-primary-container|text-orange-500/.test(cls));
                    }
                });
            }
            walk(h1, false);
        });
    });

    /* ---------- Marcado automático de bloques que entran al hacer scroll ---------- */
    safe(function () {
        var seen = new WeakSet();
        function skip(el) {
            var cls = typeof el.className === 'string' ? el.className : '';
            return el.hasAttribute('data-aura') || el.hasAttribute('data-aura-skip') ||
                el.tagName === 'H1' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' ||
                el.classList.contains('reveal') || el.classList.contains('parallax-container') ||
                /\b(absolute|fixed)\b|translate-|-z-/.test(cls);
        }
        function tag(el, type) {
            if (seen.has(el) || skip(el)) return;
            seen.add(el);
            el.setAttribute('data-aura', type);
        }
        function isStack(el) {
            var cls = typeof el.className === 'string' ? el.className : '';
            return /\b(grid|flex-col|space-y-[\w\[\]\-]+)\b/.test(cls);
        }
        function decorative(el) {
            var cls = typeof el.className === 'string' ? el.className : '';
            return !el.querySelector('h1,h2,h3,h4,p') && !/\btext-/.test(cls);
        }
        function walk(container) {
            Array.prototype.slice.call(container.children).forEach(function (ch) {
                if (ch.hasAttribute('data-aura-skip') || ch.classList.contains('reveal') || ch.classList.contains('parallax-container')) return;
                if (isStack(ch) && ch.children.length > 1) {
                    Array.prototype.slice.call(ch.children).forEach(function (c) { tag(c, decorative(c) ? 'scale' : 'rise'); });
                } else {
                    tag(ch, decorative(ch) ? 'scale' : 'rise');
                }
            });
        }
        $$('main > section, body > section').forEach(walk);
    });

    /* ---------- Observador de entradas ---------- */
    safe(function () {
        var items = $$('[data-aura]');
        if (!items.length) return;
        if (!('IntersectionObserver' in window) || reduce) {
            items.forEach(function (el) { el.classList.add('in'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            // lo que quedó por encima de la pantalla (recarga a mitad de página, salto a un ancla) se muestra sin animar
            entries.forEach(function (e) {
                if (!e.isIntersecting && e.boundingClientRect.bottom < 0) {
                    e.target.classList.add('in');
                    io.unobserve(e.target);
                }
            });
            var batch = entries.filter(function (e) { return e.isIntersecting; })
                .sort(function (a, b) {
                    return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left;
                });
            batch.forEach(function (e, idx) {
                var el = e.target;
                var d = Math.min(idx, 6) * 80;
                el.style.setProperty('--d', d + 'ms');
                el.classList.add('in');
                io.unobserve(el);
                // al terminar, se libera el elemento para que sus hover y transiciones normales vuelvan a funcionar
                setTimeout(function () {
                    el.removeAttribute('data-aura');
                    el.classList.remove('in');
                    el.style.removeProperty('--d');
                }, d + 1100);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
        items.forEach(function (el) { io.observe(el); });
    });


    /* ---------- Escena del hero: pausa fuera de pantalla e inclinación suave ---------- */
    safe(function () {
        var hx = $('.hx');
        if (!hx) return;
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) {
                es.forEach(function (e) { hx.classList.toggle('is-off', !e.isIntersecting); });
            }).observe(hx);
        }
        if (!finePointer || reduce) return;
        var busy = false;
        doc.addEventListener('pointermove', function (e) {
            if (busy) return;
            busy = true;
            requestAnimationFrame(function () {
                var r = hx.getBoundingClientRect();
                var x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth * 2;
                var y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight * 2;
                hx.style.setProperty('--mx', Math.max(-1, Math.min(1, x)).toFixed(3));
                hx.style.setProperty('--my', Math.max(-1, Math.min(1, y)).toFixed(3));
                busy = false;
            });
        }, { passive: true });
    });

    /* ---------- Contadores ---------- */
    safe(function () {
        var els = $$('[data-count]');
        if (!els.length) return;
        function run(el) {
            var end = parseFloat(el.getAttribute('data-count'));
            if (isNaN(end)) return;
            if (reduce) { el.textContent = end; return; }
            var start = null, dur = 1500;
            var delay = parseFloat(el.getAttribute('data-count-delay') || 900);
            el.textContent = '0';
            setTimeout(function () {
                function step(t) {
                    if (start === null) start = t;
                    var k = Math.min(1, (t - start) / dur);
                    var eased = 1 - Math.pow(1 - k, 3);
                    el.textContent = Math.round(end * eased);
                    if (k < 1) requestAnimationFrame(step);
                }
                requestAnimationFrame(step);
            }, delay);
        }
        els.forEach(run);
    });

    /* ---------- Tarjetas con luz y botones ---------- */
    safe(function () {
        var cardSel = [
            '#pricing .grid > div',
            '.space-y-4 > div',
            '[class*="auto-rows"] > div',
            'main form',
            '.pr-card',
            '.aura-card'
        ].join(',');
        $$(cardSel).forEach(function (c) { c.classList.add('aura-card'); });

        doc.addEventListener('pointermove', function (e) {
            var card = e.target.closest && e.target.closest('.aura-card');
            if (!card) return;
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        }, { passive: true });

        $$('main button, header button, nav button, #mobile-menu button').forEach(function (b) {
            var c = b.className || '';
            if (/bg-primary-container|bg-orange-500|bg-primary\b|bg-\[#25D366\]/.test(c)) b.classList.add('aura-btn');
            if (/bg-primary-container|bg-orange-500/.test(c)) b.classList.add('aura-glow');
            if (/bg-\[#25D366\]/.test(c) && /hidden sm:flex|lg:flex|px-6 py-3|px-7/.test(c)) b.classList.add('aura-pulse');
        });

        if (finePointer && !reduce) {
            $$('.aura-magnetic').forEach(function (b) {
                b.addEventListener('pointermove', function (e) {
                    var r = b.getBoundingClientRect();
                    var x = (e.clientX - (r.left + r.width / 2)) * 0.18;
                    var y = (e.clientY - (r.top + r.height / 2)) * 0.3;
                    b.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
                });
                b.addEventListener('pointerleave', function () { b.style.translate = ''; });
            });
        }
    });

    /* ---------- Carrusel de diseños ---------- */
    safe(function () {
        var rail = $('[data-rail]');
        if (!rail) return;
        var prev = $('[data-rail-prev]');
        var next = $('[data-rail-next]');
        var paused = false, resumeAt = 0, acc = 0;
        var speed = 0.55;

        function half() { return rail.scrollWidth / 2; }
        function wrap() {
            var h = half();
            if (rail.scrollLeft >= h) rail.scrollLeft -= h;
            else if (rail.scrollLeft <= 0) rail.scrollLeft += h;
        }
        function tick(t) {
            if (!paused && t > resumeAt && !reduce) {
                acc += speed;
                if (acc >= 1) { var px = Math.floor(acc); acc -= px; rail.scrollLeft += px; }
                wrap();
            }
            requestAnimationFrame(tick);
        }
        rail.scrollLeft = 1;
        requestAnimationFrame(tick);

        ['pointerenter', 'focusin'].forEach(function (ev) { rail.addEventListener(ev, function () { paused = true; }); });
        ['pointerleave', 'focusout'].forEach(function (ev) { rail.addEventListener(ev, function () { paused = false; }); });
        rail.addEventListener('touchstart', function () { resumeAt = performance.now() + 4000; }, { passive: true });
        rail.addEventListener('wheel', function () { resumeAt = performance.now() + 2500; }, { passive: true });
        rail.addEventListener('scroll', function () { wrap(); }, { passive: true });

        function nudge(dir) {
            resumeAt = performance.now() + 2600;
            var card = $('[data-rail-card]', rail);
            var step = card ? card.getBoundingClientRect().width + 24 : 420;
            rail.scrollBy({ left: dir * step, behavior: reduce ? 'auto' : 'smooth' });
        }
        if (prev) prev.addEventListener('click', function () { nudge(-1); });
        if (next) next.addEventListener('click', function () { nudge(1); });
    });

    /* ---------- Páginas realizadas: pestañas, recorrido y brillo ---------- */
    safe(function () {
        $$('[data-pr]').forEach(function (stage) {
            var tabs = $$('[role="tab"]', stage);
            var shots = $$('.pr-shot', stage);
            var screen = $('.pr-screen', stage);
            var browser = $('.pr-browser', stage);
            var tall = $('.pr-shot[data-view="completa"]', stage);
            var scrollTimer = null;

            function maxShift() {
                if (!tall || !screen) return 0;
                return Math.max(0, tall.offsetHeight - screen.clientHeight);
            }
            function scrollTo(px, seconds) {
                if (!tall) return;
                tall.style.transition = 'opacity .55s cubic-bezier(.2,.8,.2,1), transform ' + seconds + 's ' + (px ? 'cubic-bezier(.45,.05,.4,1)' : 'cubic-bezier(.2,.8,.2,1)');
                tall.style.transform = 'translateY(' + (-px) + 'px)';
            }
            function runDown() {
                var m = maxShift();
                if (!m) return;
                scrollTo(m, Math.min(14, Math.max(5, m / 150)));
            }
            function runUp() { scrollTo(0, 1.2); }

            function select(view) {
                stage.setAttribute('data-view', view);
                tabs.forEach(function (t) {
                    var on = t.getAttribute('data-view') === view;
                    t.setAttribute('aria-selected', on ? 'true' : 'false');
                    t.tabIndex = on ? 0 : -1;
                });
                shots.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-view') === view); });
                clearTimeout(scrollTimer);
                if (view === 'completa') {
                    if (!finePointer) scrollTimer = setTimeout(runDown, 500);
                } else {
                    runUp();
                }
            }
            tabs.forEach(function (t, i) {
                t.addEventListener('click', function () { select(t.getAttribute('data-view')); });
                t.addEventListener('keydown', function (e) {
                    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                    var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
                    n.focus(); n.click();
                });
            });

            if (tall) {
                tall.classList.add('is-tall');
                if (browser) {
                    browser.addEventListener('pointerenter', function () {
                        if (stage.getAttribute('data-view') === 'completa' && finePointer) { stage.classList.add('is-touched'); runDown(); }
                    });
                    browser.addEventListener('pointerleave', function () {
                        if (stage.getAttribute('data-view') === 'completa') runUp();
                    });
                }
            }

            // inclinación suave siguiendo el cursor
            if (browser && finePointer && !reduce) {
                stage.addEventListener('pointermove', function (e) {
                    var r = stage.getBoundingClientRect();
                    var x = (e.clientX - r.left) / r.width - 0.5;
                    var y = (e.clientY - r.top) / r.height - 0.5;
                    browser.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg');
                    browser.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg');
                });
                stage.addEventListener('pointerleave', function () {
                    browser.style.setProperty('--ry', '0deg');
                    browser.style.setProperty('--rx', '0deg');
                });
            }
            select(stage.getAttribute('data-view') || 'inicio');
        });
    });
})();
