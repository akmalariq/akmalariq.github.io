/* ==============================================================================
   Shared header behaviour — theme toggle, mobile menu, footer year.

   Loaded by the main site, the /projects pages and the blog so the navbar
   behaves identically everywhere. Deliberately tiny and dependency-free.
   ============================================================================== */
(function () {
    'use strict';

    // Themes are defined in css/tokens.css. Keep this list in step with the
    // palette blocks there, and with the bootstrap in each page's <head>.
    var THEMES = ['dark', 'light'];
    var LABELS = { dark: 'dark', light: 'light' };

    function currentTheme() {
        return document.documentElement.getAttribute('data-theme') || 'dark';
    }

    function storedTheme() {
        try {
            var saved = localStorage.getItem('theme');
            return THEMES.indexOf(saved) === -1 ? null : saved;
        } catch (e) {
            return null;
        }
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        try {
            localStorage.setItem('theme', theme);
        } catch (e) {
            /* private mode: the attribute still applies for this page */
        }
    }

    function nextTheme() {
        var i = THEMES.indexOf(currentTheme());
        return THEMES[(i + 1) % THEMES.length];
    }

    function initThemeToggle() {
        var root = document.documentElement;
        var toggles = [
            document.getElementById('themeToggle'),
            document.getElementById('themeToggleMobile'),
        ].filter(Boolean);

        // Say what the button will do, not what it currently is.
        function describe() {
            var upcoming = nextTheme();
            toggles.forEach(function (el) {
                el.setAttribute('title', 'Switch to ' + LABELS[upcoming] + ' theme');
                el.setAttribute('aria-label', 'Switch to ' + LABELS[upcoming] + ' theme');
                if (el.id === 'themeToggleMobile') {
                    el.textContent = 'Switch to ' + LABELS[upcoming] + ' theme';
                }
            });
        }

        function advance(event) {
            if (event) event.preventDefault();
            applyTheme(nextTheme());
            describe();
        }

        toggles.forEach(function (el) {
            el.addEventListener('click', advance);
        });

        // With no manual choice, follow the OS when it changes mid-session.
        var media = window.matchMedia('(prefers-color-scheme: light)');
        if (media.addEventListener) {
            media.addEventListener('change', function (event) {
                if (storedTheme()) return;
                root.setAttribute('data-theme', event.matches ? 'light' : 'dark');
                describe();
            });
        }

        describe();
    }

    function initMobileMenu() {
        var btn = document.querySelector('.mobile-menu-btn');
        var menu = document.getElementById('mobile-menu');
        if (!btn || !menu) return;

        // On the home page the header is see-through; an open menu needs a ground.
        var header = btn.closest('.header');

        function closeMenu(returnFocus) {
            btn.classList.remove('open');
            if (header) header.classList.remove('is-open');
            btn.setAttribute('aria-expanded', 'false');
            menu.hidden = true;
            if (returnFocus) btn.focus();
        }

        btn.addEventListener('click', function () {
            var isOpen = btn.classList.toggle('open');
            if (header) header.classList.toggle('is-open', isOpen);
            btn.setAttribute('aria-expanded', String(isOpen));
            menu.hidden = !isOpen;
        });

        // Close after choosing a destination.
        menu.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                closeMenu(false);
            });
        });

        // Escape and outside-click close the panel; both return focus to the trigger.
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !menu.hidden) closeMenu(true);
        });
        document.addEventListener('click', function (event) {
            if (menu.hidden) return;
            if (menu.contains(event.target) || btn.contains(event.target)) return;
            closeMenu(false);
        });
    }

    // Mark the current section without hand-editing every page.
    function initActiveLink() {
        var path = window.location.pathname;
        var section = path.indexOf('/blog') === 0 ? '/blog/'
            : path.indexOf('/projects') === 0 ? '/projects/'
            : null;

        document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(function (link) {
            var href = link.getAttribute('href') || '';
            if (!href || link.classList.contains('nav-cta')) return;

            if (section && href === section) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            }
        });
    }

    function initFooterYear() {
        var el = document.getElementById('footer-year');
        if (el) el.textContent = new Date().getFullYear();
    }

    function init() {
        initThemeToggle();
        initMobileMenu();
        initActiveLink();
        initFooterYear();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
