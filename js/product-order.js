/* Reorder the live-product gallery by the update manifest.
   The static HTML remains a complete no-JS fallback. Bump a date in
   data/product-updates.json when a product ships; the next load sorts it. */
(function () {
    'use strict';

    var work = document.getElementById('work');
    if (!work) return;

    var main = work.querySelector('.pf-products:not(.pf-products--more)');
    var more = work.querySelector('.pf-products--more');
    if (!main || !more) return;

    var cards = Array.prototype.slice.call(work.querySelectorAll('.pf-card'));
    if (!cards.length) return;

    function hostOf(card) {
        try { return new URL(card.href, location.href).host; } catch (e) { return ''; }
    }

    function nameOf(card) {
        var h = card.querySelector('h3');
        return h ? h.textContent.trim() : '';
    }

    function words(n) {
        return ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || String(n);
    }

    function listNames(names) {
        if (names.length <= 1) return names.join('');
        if (names.length === 2) return names[0] + ' and ' + names[1];
        return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    }

    fetch('/data/product-updates.json', { cache: 'no-store' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
            if (!data || !data.products) return;
            var dates = data.products;

            cards.sort(function (a, b) {
                var da = Date.parse(dates[hostOf(a)] || '') || 0;
                var db = Date.parse(dates[hostOf(b)] || '') || 0;
                if (db !== da) return db - da;
                return nameOf(a).localeCompare(nameOf(b));
            });

            // First six in the open grid; the rest behind "more".
            cards.forEach(function (card, i) {
                (i < 6 ? main : more).appendChild(card);
                var num = card.querySelector('.pf-card__meta span:first-child');
                if (num) num.textContent = String(i + 1).padStart(2, '0');
                var img = card.querySelector('img');
                if (img) img.loading = i < 6 ? 'eager' : 'lazy';
            });

            var moreCards = cards.slice(6);
            var summary = work.querySelector('.pf-more summary');
            if (summary) {
                var spans = summary.querySelectorAll('span');
                if (spans[0]) spans[0].textContent = words(moreCards.length) + ' more builds';
                if (spans[1]) spans[1].textContent = listNames(moreCards.map(nameOf));
            }
        })
        .catch(function () { /* keep the static order */ });
})();
