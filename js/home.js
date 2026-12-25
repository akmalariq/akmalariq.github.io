/* ==============================================================================
   Home page: the live part of the opening view, and a few live values below it.

   Everything comes from one address, https://demo.akmalariq.dev/api/now, which
   collects what the apps on this site already show in public. When it does not
   answer, the page keeps the landscape, the light and the time, and says
   nothing about aircraft or rain.
   ============================================================================== */
(function () {
    'use strict';

    var FEED = 'https://demo.akmalariq.dev/api/now';
    var EVERY = 30;                  // seconds between two readings
    var TAIL = 180;                  // seconds of flight drawn behind an aircraft
    var EAST = 109.69, WEST = 104.06, TOP = 12500;   // edges of the drawing in index.html
    var CLOUD = [[52, 70, 95], [59, 70, 89]], INK = 0.01;   // --cloud-1 and --cloud-2, brightness of --on-sky-ink

    var hero = document.getElementById('sky');
    var land = document.getElementById('skyLand');
    var layer = document.getElementById('skyPlanes');
    var copy = document.getElementById('skyCopy');
    var caption = document.getElementById('skyCaption');
    if (!hero || !land || !layer || !window.sky) return;

    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var colours = null, feed = null, shown = {}, visible = true;

    var AIRLINES = {
        GIA: 'Garuda', CTV: 'Citilink', LNI: 'Lion Air', BTK: 'Batik Air', WON: 'Wings Air', SJV: 'Super Air Jet',
        AWQ: 'AirAsia', AXM: 'AirAsia', PAS: 'Pelita Air', TNU: 'TransNusa', SJY: 'Sriwijaya Air', SIA: 'Singapore Airlines',
        TGW: 'Scoot', MAS: 'Malaysia Airlines', THA: 'Thai Airways', QTR: 'Qatar Airways', UAE: 'Emirates', ETD: 'Etihad',
        SVA: 'Saudia', THY: 'Turkish Airlines', KLM: 'KLM', CPA: 'Cathay Pacific', ANA: 'ANA', JAL: 'JAL', KAL: 'Korean Air',
        AAR: 'Asiana', CSN: 'China Southern', CES: 'China Eastern', CCA: 'Air China', CXA: 'XiamenAir', EVA: 'EVA Air',
        CAL: 'China Airlines', HVN: 'Vietnam Airlines', VJC: 'VietJet', PAL: 'Philippine Airlines', QFA: 'Qantas', JST: 'Jetstar',
        VOZ: 'Virgin Australia', OMA: 'Oman Air', FDX: 'FedEx', UPS: 'UPS'
    };

    /* "CTV8331" is Citilink 8331. Letters after the digits make it a radio name, not a flight number. */
    function nameOf(code) {
        var m = /^([A-Z]{3})(\d+)$/.exec(code || '');
        if (m && AIRLINES[m[1]]) return AIRLINES[m[1]] + ' ' + Number(m[2]);
        m = /^([A-Z]{3})\d/.exec(code || '');
        return m && AIRLINES[m[1]] ? AIRLINES[m[1]] : '';
    }

    function clock(ms) {
        return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(ms);
    }

    // ---------------------------------------------------------------- the view --

    /* Outline of the nearest mountains, to know what is behind an aircraft. */
    var outline = Array.prototype.map.call(land.querySelectorAll('path'), function (path) {
        var n = (path.getAttribute('d').replace(/^M(\d+) 1250V(\d+)/, '$1 $2 ').replace(/V1250z$/, '').match(/-?\d+/g) || []).map(Number);
        var x = n[0], y = n[1], out = [[x, y]];
        for (var i = 2; i + 1 < n.length; i += 2) { x += n[i]; y += n[i + 1]; out.push([x, y]); }
        return out;
    });

    function highest(lon) {
        var x = (EAST - lon) * 1000, best = 0;
        outline.forEach(function (line) {
            for (var i = 1; i < line.length; i++) {
                if (line[i][0] < x) continue;
                var a = line[i - 1], b = line[i], t = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
                best = Math.max(best, (1250 - (a[1] + (b[1] - a[1]) * t)) * 10);
                break;
            }
        });
        return best;
    }

    function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }); }

    function blend(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }

    function light(c) {
        c = c.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }

    function measure() {
        var h = hero.getBoundingClientRect(), l = land.getBoundingClientRect();
        return {
            w: h.width, h: h.height, deg: l.width / ((EAST - WEST)), left: l.left - h.left,
            floor: l.bottom - h.top, air: l.height, top: h.top, x0: h.left
        };
    }

    /* Where an aircraft is `t` seconds from now, if it keeps its speed, course and climb. */
    function at(p, t, m) {
        var run = (p.kt || 0) * 0.514444 * t, course = (p.dir || 0) * Math.PI / 180;
        var lon = p.lon + run * Math.sin(course) / 110560;
        var up = Math.max(0, (p.ft + (p.climb || 0) * t / 60) * 0.3048);
        return { x: m.left + (EAST - lon) * m.deg, y: m.floor - Math.min(up, TOP) / TOP * m.air, lon: lon, up: up };
    }

    function grey() {
        return feed && feed.rain ? Math.min(0.64, 0.75 * feed.rain.wet / feed.rain.of) : 0;
    }

    /* How bright it is behind a point: the sky, or a mountain in front of it. The
       same mixing as the gradients and layers in css/home.css. */
    function behind(x, y, m) {
        var lon = EAST - (x - m.left) / m.deg, up = (m.floor - y) / m.air * TOP;
        var down = Math.min(1, y / m.floor), middle = 0.54 * m.h / m.floor;
        if (up < highest(lon)) return light(blend(colours[4], CLOUD[1], grey() * 0.85));
        var here = down <= middle ? blend(colours[0], colours[1], down / middle) : blend(colours[1], colours[2], (down - middle) / (1 - middle));
        here = blend(here, blend(CLOUD[0], CLOUD[1], down), grey());
        return light(blend(here, CLOUD[1], Math.max(0, (down - 0.6) / 0.4) * grey() * 0.85));
    }

    /* The better of white and dark ink there, and whether small text can be read in it. */
    function inkAt(points, m) {
        var lightest = 0, darkest = 1;
        points.forEach(function (q) { var v = behind(q[0], q[1], m); lightest = Math.max(lightest, v); darkest = Math.min(darkest, v); });
        var white = 1.05 / (lightest + 0.05), dark = (darkest + 0.05) / (INK + 0.05);
        return { dark: dark > white, good: Math.max(white, dark) >= 4.3 };
    }

    function hits(a, b) {
        return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    }

    function draw() {
        var m = measure(), now = Date.now();
        var c = copy.getBoundingClientRect(), text = [];
        Array.prototype.forEach.call(copy.children, function (el) {
            var range = document.createRange(); range.selectNodeContents(el);
            var r = range.getBoundingClientRect();
            text.push({ x: r.left - m.x0 - 22, y: r.top - m.top - 14, w: r.width + 44, h: r.height + 28 });
        });
        var taken = text.concat([{ x: 0, y: 0, w: m.w, h: 78 }, { x: 0, y: m.floor - 2, w: m.w, h: m.h }]);
        Array.prototype.forEach.call(hero.querySelectorAll('.sky__place'), function (el) {
            var r = el.getBoundingClientRect(), x = r.left - m.x0, y = r.top - m.top;
            if (!r.width) return;
            taken.push({ x: x - 6, y: y - 6, w: r.width + 12, h: r.height + 12 });
            el.classList.toggle('is-dark', inkAt([[x, y], [x + r.width, y + r.height]], m).dark);
        });

        var list = !feed || !feed.sky ? [] : feed.sky.planes.map(function (p) {
            var since = (now - feed.sky.at) / 1000 + p.age;
            return { p: p, since: since, pos: at(p, since, m) };
        }).filter(function (a) {
            return a.since < 240 && a.p.lat < -4.9 && a.p.lat > -8.6 && a.pos.x > 6 && a.pos.x < m.w - 6 && a.p.ft > 100;
        });

        list = list.filter(function (a) {
            var was = at(a.p, a.since - TAIL, m);
            var path = { x: Math.min(a.pos.x, was.x), y: Math.min(a.pos.y, was.y), w: Math.abs(a.pos.x - was.x) + 1, h: Math.abs(a.pos.y - was.y) + 1 };
            return !text.some(function (r) { return hits(r, path); });
        });

        list.forEach(function (a) {
            var was = at(a.p, a.since - TAIL, m), dx = a.pos.x - was.x, dy = a.pos.y - was.y, steps = Math.ceil(Math.hypot(dx, dy) / 12);
            for (var i = 0; i <= steps; i++) {
                taken.push({ x: a.pos.x - dx * i / (steps || 1) - 4, y: a.pos.y - dy * i / (steps || 1) - 4, w: 8, h: 8, of: a.p.code });
            }
        });

        var keep = {};
        list.sort(function (a, b) { return (nameOf(b.p.code) ? 1 : 0) - (nameOf(a.p.code) ? 1 : 0) || b.p.lat - a.p.lat; });
        var room = m.w < 760 ? 4 : 12;
        list.forEach(function (a) {
            var p = a.p, was = at(p, a.since - TAIL, m), next = at(p, a.since + EVERY + 6, m), pos = a.pos;
            var dx = pos.x - was.x, dy = pos.y - was.y, length = Math.hypot(dx, dy);
            var near = Math.max(0.62, Math.min(1, 1 - (-5.4 - p.lat) * 0.13));
            var el = shown[p.code], name = nameOf(p.code);
            if (!el) {
                el = document.createElement('div');
                el.className = 'plane';
                el.innerHTML = '<i class="plane__tail"></i><b class="plane__dot"></b><span class="plane__label"></span>';
                el.style.opacity = 0;
                layer.appendChild(el);
                shown[p.code] = el;
            }
            keep[p.code] = true;
            var ink = inkAt([[pos.x, pos.y]], m);
            el.firstChild.style.width = Math.max(0, length).toFixed(1) + 'px';
            el.firstChild.style.transform = 'rotate(' + Math.atan2(dy, dx).toFixed(4) + 'rad)';
            el.children[1].style.transform = 'scale(' + near.toFixed(2) + ')';

            // A label where it fits: ahead of the aircraft first, then behind it.
            var label = el.lastChild, box = null, left = dx < 0;
            if (name && room > 0) {
                label.textContent = name;
                var small = document.createElement('small');
                small.textContent = (Math.round(p.ft / 100) * 100).toLocaleString('en-GB') + ' ft';
                label.appendChild(small);
                var w = label.offsetWidth, h = label.offsetHeight;
                [left, !left].some(function (side) {
                    var r = { x: side ? pos.x - 12 - w : pos.x + 12, y: pos.y - 9, w: w, h: h };
                    var glide = next.x - pos.x;
                    var swept = { x: Math.min(r.x, r.x + glide) - 6, y: r.y - 6, w: w + Math.abs(glide) + 12, h: h + 10 };
                    if (r.x < 10 || r.x + w > m.w - 10 || taken.some(function (t) { return t.of !== p.code && hits(t, swept); })) return false;
                    var on = inkAt([[r.x, r.y], [r.x + w, r.y], [r.x + w / 2, r.y + h / 2], [r.x, r.y + h], [r.x + w, r.y + h]], m);
                    if (!on.good) return false;
                    box = swept; left = side; ink = on;
                    return true;
                });
            }
            el.classList.toggle('plane--dark', ink.dark);
            el.classList.toggle('plane--left', left);
            el.classList.toggle('plane--named', !!box);
            if (box) { taken.push(box); room--; }

            el.getAnimations().forEach(function (x) { x.cancel(); });
            el.style.transform = 'translate(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px)';
            if (!still.matches && el.animate) {
                el.animate([
                    { transform: 'translate(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px)' },
                    { transform: 'translate(' + next.x.toFixed(1) + 'px,' + next.y.toFixed(1) + 'px)' }
                ], { duration: (EVERY + 6) * 1000, fill: 'forwards' });
            }
            requestAnimationFrame(function () { el.style.opacity = 1; });
        });
        Object.keys(shown).forEach(function (code) {
            if (keep[code]) return;
            var el = shown[code]; delete shown[code];
            el.style.opacity = 0; setTimeout(function () { el.remove(); }, 900);
        });
        return list.length;
    }

    // --------------------------------------------------------------- the words --

    function say(count) {
        var line = 'Looking south over Jakarta at ' + clock(Date.now()) + '. ';
        line += count > 1 ? 'The mountains, the light and these ' + count + ' planes are real.'
            : 'The mountains stand at their real height and the light follows the sun.';
        if (feed && feed.rain && feed.rain.wet / feed.rain.of >= 0.2) {
            line += ' Rain is forecast in ' + feed.rain.wet + ' of ' + feed.rain.of + ' districts.';
        }
        caption.textContent = line;
    }

    function values() {
        var put = function (key, text) {
            var el = document.querySelector('[data-now="' + key + '"]');
            if (el) el.textContent = text || '';
        };
        var up = document.getElementById('appsUp'), a = feed && feed.apps;
        if (up && a && a.of) {
            up.textContent = (a.up === a.of ? 'All ' + a.of : a.up + ' of ' + a.of) + ' answered at ' + clock(a.checked);
            up.classList.toggle('is-up', a.up === a.of);
        }
        if (!feed) return;
        put('sky', feed.sky && feed.sky.planes.length > 1 && feed.sky.planes.length + ' in the air around Jakarta now.');
        put('rain', feed.rain && (feed.rain.wet ? 'Now in ' + feed.rain.wet + ' of ' + feed.rain.of + '.' : 'Dry everywhere right now.'));
        put('quake', feed.quake && feed.quake.count + ' so far, the strongest M' + feed.quake.mag.toFixed(1) + '.');
    }

    function paint() {
        colours = window.sky(Date.now()).map(rgb);
        hero.style.setProperty('--grey', grey().toFixed(3));
        say(draw());
    }

    // ---------------------------------------------------------------- the feed --

    function read() {
        var ask = new AbortController(), late = setTimeout(function () { ask.abort(); }, 8000);
        return fetch(FEED, { signal: ask.signal, credentials: 'omit' })
            .then(function (res) { return res.ok ? res.json() : null; })
            .catch(function () { return null; })
            .then(function (json) {
                clearTimeout(late);
                if (json) feed = json;
                else if (feed && Date.now() - feed.t > 240000) feed = null;
                values(); paint();
            });
    }

    function loop() {
        if (!document.hidden && visible) read();
    }

    // The header is part of the sky until the page scrolls past it.
    var header = document.querySelector('.header');
    if (header && 'IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
        }).observe(hero);
        var edge = document.createElement('i');
        edge.style.cssText = 'position:absolute;left:0;bottom:84px;width:1px;height:1px';
        edge.setAttribute('aria-hidden', 'true');
        hero.appendChild(edge);
        new IntersectionObserver(function (entries) {
            header.classList.toggle('is-solid', !entries[0].isIntersecting && entries[0].boundingClientRect.top < 200);
        }).observe(edge);
    }

    var resized;
    window.addEventListener('resize', function () { clearTimeout(resized); resized = setTimeout(paint, 150); });
    document.addEventListener('visibilitychange', loop);
    paint();
    loop();
    setInterval(loop, EVERY * 1000);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
})();
