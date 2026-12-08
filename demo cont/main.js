(function ($) {
    "use strict";

    // Spinner
    var spinner = function () {
        setTimeout(function () {
            if ($('#spinner').length > 0) {
                $('#spinner').removeClass('show');
            }
        }, 1);
    };
    spinner();
    
    
    // Initiate the wowjs
    new WOW().init();


    // Sticky Navbar
    $(window).scroll(function () {
        if ($(this).scrollTop() > 300) {
            $('.sticky-top').css('top', '0px');
        } else {
            $('.sticky-top').css('top', '-100px');
        }
    });
    
    
    // Dropdown on mouse hover
    const $dropdown = $(".dropdown");
    const $dropdownToggle = $(".dropdown-toggle");
    const $dropdownMenu = $(".dropdown-menu");
    const showClass = "show";
    
    $(window).on("load resize", function() {
        if (this.matchMedia("(min-width: 1200px)").matches) {
            $dropdown.hover(
            function() {
                const $this = $(this);
                $this.addClass(showClass);
                $this.find($dropdownToggle).attr("aria-expanded", "true");
                $this.find($dropdownMenu).addClass(showClass);
            },
            function() {
                const $this = $(this);
                $this.removeClass(showClass);
                $this.find($dropdownToggle).attr("aria-expanded", "false");
                $this.find($dropdownMenu).removeClass(showClass);
            }
            );
        } else {
            $dropdown.off("mouseenter mouseleave");
        }
    });
    
    
    // Back to top button
    $(window).scroll(function () {
        if ($(this).scrollTop() > 300) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });
    $('.back-to-top').click(function () {
        $('html, body').animate({scrollTop: 0}, 1500, 'easeInOutExpo');
        return false;
    });


    // Carousels — exposed as a function so pages that inject sliders
    // dynamically (D1 events / committee members) can initialise them
    // AFTER the content is rendered. Idempotent: never double-inits.
    // `scope` may be a document, a CONTAINER of carousels, or a carousel
    // element itself (e.g. the #eventSlider passed from index.html).
    // `force` skips the data-dynamic guard so an explicit post-render init
    // works even on carousels marked dynamic.
    window.initNDUBCCCarousels = function (scope, force) {
        const root = scope || document;
        const $scope = $(root);
        // If the scope element IS itself a carousel, include it —
        // jQuery .find() only looks at descendants.
        const $carousels = $scope.is(".owl-carousel")
            ? $scope.add($scope.find(".owl-carousel"))
            : $scope.find(".owl-carousel");

        // Header carousel
        $carousels.filter(".header-carousel").each(function () {
            const $c = $(this);
            if ($c.hasClass("owl-loaded") || ($c.data("dynamic") && !force)) return;
            $c.owlCarousel({
                autoplay: true,
                smartSpeed: 1500,
                items: 1,
                dots: false,
                loop: true,
                nav : true,
                navText : [
                    '<i class="bi bi-chevron-left"></i>',
                    '<i class="bi bi-chevron-right"></i>'
                ]
            });
        });

        // Testimonials / committee carousel
        $carousels.filter(".testimonial-carousel").each(function () {
            const $c = $(this);
            if ($c.hasClass("owl-loaded") || ($c.data("dynamic") && !force)) return;
            $c.owlCarousel({
                autoplay: true,
                smartSpeed: 1000,
                center: true,
                margin: 24,
                dots: true,
                loop: true,
                nav : false,
                responsive: {
                    0:{ items:1 },
                    768:{ items:2 },
                    992:{ items:3 }
                }
            });
        });

        // Event card slider
        $carousels.filter(".event-carousel").each(function () {
            const $c = $(this);
            if ($c.hasClass("owl-loaded") || ($c.data("dynamic") && !force)) return;
            // With fewer cards than one full view, `loop: true` makes owl
            // CLONE the same card repeatedly (a single event repeating over
            // and over) — only loop/autoplay when the slider can fill a view.
            const count = $c.children().length;
            $c.owlCarousel({
                autoplay: count > 3,
                smartSpeed: 700,
                margin: 25,
                dots: true,
                loop: count > 3,
                nav: true,
                navText: [
                    '<i class="bi"></i>',
                    '<i class="bi"></i>'
                ],
                responsive: {
                    0: { items: 1 },
                    576: { items: 1 },
                    768: { items: 2 },
                    992: { items: 3 }
                }
            });
        });
    };

    $(document).ready(function () {
        window.initNDUBCCCarousels(document);
    });
    
})(jQuery);

// include.js — load shared header/footer (root-relative so it works at any depth)

// Load Header
fetch('/assets/header.html')
  .then(res => res.text())
  .then(text => {
    document.getElementById('header').innerHTML = text;
    wireAdminNavLink();
    wireActiveNavLink();
    wireShrinkHeader();
    wireThemeToggle();
  })
  .catch(() => {});

// Header shrinks a little after the user scrolls down.
function wireShrinkHeader() {
    var nav = document.querySelector('.navbar.sticky-top');
    if (!nav) return;
    var update = function () { nav.classList.toggle('is-scrolled', window.scrollY > 80); };
    window.addEventListener('scroll', update, { passive: true });
    update();
}

// Dark mode: a toggle in the header; the choice is saved in localStorage.
function wireThemeToggle() {
    var nav = document.querySelector('.navbar-brand') && document.querySelector('.navbar .container-fluid');
    if (!nav || document.getElementById('themeToggle')) return;
    var btn = document.createElement('button');
    btn.id = 'themeToggle';
    btn.type = 'button';
    btn.className = 'theme-toggle ms-2 d-none d-lg-inline-block';
    var apply = function (dark) {
        document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
        btn.innerHTML = dark ? '<i class="fa fa-sun"></i>' : '<i class="fa fa-moon"></i>';
        btn.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
        btn.setAttribute('aria-label', btn.title);
        btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    };
    var saved = null;
    try { saved = localStorage.getItem('ndubccTheme'); } catch (e) {}
    apply(saved === 'dark');
    btn.addEventListener('click', function () {
        var dark = document.documentElement.getAttribute('data-theme') !== 'dark';
        apply(dark);
        try { localStorage.setItem('ndubccTheme', dark ? 'dark' : 'light'); } catch (e) {}
    });
    nav.insertBefore(btn, nav.querySelector('.navbar-toggler'));
}

// Animated counters: count up once when the element scrolls into view.
// Use <span class="club-counter" data-count="120"></span> in any page.
function runCounters() {
    var els = document.querySelectorAll('.club-counter[data-count]');
    if (!els.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var animate = function (el) {
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        if (reduce) { el.textContent = target; return; }
        var start = null, dur = 1400;
        var step = function (ts) {
            if (start === null) start = ts;
            var p = Math.min((ts - start) / dur, 1);
            el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(animate); return; }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (en.isIntersecting) { animate(en.target); io.unobserve(en.target); }
        });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
}

// Timeline: each item fades in as it scrolls into view.
function runTimeline() {
    var items = document.querySelectorAll('.club-timeline-item');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) { items.forEach(function (i) { i.classList.add('is-visible'); }); return; }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
        });
    }, { threshold: 0.2 });
    items.forEach(function (i) { io.observe(i); });
}

document.addEventListener('DOMContentLoaded', function () { runCounters(); runTimeline(); });

// Active header item follows the CURRENT page: the nav link whose URL
// matches this page gets the same highlight it already has on hover.
// /events/<slug> and /event.html count as Events; /events.html too.
function wireActiveNavLink() {
    var path = location.pathname.replace(/\/+$/, '') || '/';
    var file = path.split('/').pop();
    var norm = function (href) {
        var u = href.split('?')[0].split('/').filter(Boolean);
        return u.length ? u[u.length - 1].replace('.html', '') : '';
    };
    var current = file.replace('.html', '');
    if (current === 'event' || path.indexOf('/events/') === 0) current = 'events';
    if (path === '/' || file === '') current = 'index';
    document.querySelectorAll('.navbar-nav .nav-link').forEach(function (a) {
        a.classList.remove('active');
        var target = norm(a.getAttribute('href') || '');
        if (target && target === current) a.classList.add('active');
    });
}

// Smart admin nav item: visitors see "Administrator" (-> login page);
// a browser that already holds an active admin session gets "Dashboard"
// (-> /admin/) instead. One cheap /api/admin/me check per page load:
// 200 + user JSON = session alive, 401/anything else = keep the default.
function wireAdminNavLink() {
    var link = document.getElementById('adminNavLink');
    if (!link) return;
    fetch('/api/admin/me', { credentials: 'same-origin' })
        .then(function (res) { return res.ok ? res.json().catch(function () { return null; }) : null; })
        .then(function (data) {
            if (data && data.user) {
                link.href = '/admin/dashboard.html';
                link.innerHTML = 'Dashboard';
                link.title = 'Open the NDUBCC admin dashboard';
            }
        })
        .catch(function () { /* not logged in / offline — keep "Administrator" */ });
}

// Load Footer
// Only act if the current page actually has a #footer slot — else the script
// will throw on pages that intentionally omit the shared footer.
fetch('/assets/footer.html')
  .then(res => res.ok ? res.text() : Promise.reject(new Error(res.status)))
  .then(text => {
    var slot = document.getElementById('footer');
    if (slot) slot.innerHTML = text;
  })
  .catch(() => {});

// ============================================================
// Gallery lightbox slider — fullscreen, adopted image ratio,
// auto-play + manual prev/next buttons + touch/mouse swipe.
// Shared by pages/gallery.html, /event.html (D1 events) and
// every gallery grid on the static program pages — no per-page
// code needed: clicks on gallery images are delegated here.
// ============================================================
(function () {
    "use strict";

    var AUTO_MS = 3500;
    var box = null, track = null, countEl = null, autoBtn = null;
    var images = [], index = 0, timer = null;

    function ensureDom() {
        if (box) return;
        box = document.createElement('div');
        box.className = 'ndubcc-lightbox';
        box.innerHTML =
            '<div class="ndubcc-lightbox-header">' +
            '  <span class="ndubcc-lightbox-count"></span>' +
            '  <button type="button" class="ndubcc-lightbox-close" aria-label="Close">&times;</button>' +
            '</div>' +
            '<div class="ndubcc-lightbox-stage">' +
            '  <div class="ndubcc-lightbox-track"></div>' +
            '  <button type="button" class="ndubcc-lightbox-btn ndubcc-lightbox-prev" aria-label="Previous">&#10094;</button>' +
            '  <button type="button" class="ndubcc-lightbox-btn ndubcc-lightbox-next" aria-label="Next">&#10095;</button>' +
            '</div>' +
            '<div class="ndubcc-lightbox-footer">' +
            '  <button type="button" class="ndubcc-lightbox-autoplay on">Auto-play: On</button>' +
            '</div>';
        document.body.appendChild(box);
        track = box.querySelector('.ndubcc-lightbox-track');
        countEl = box.querySelector('.ndubcc-lightbox-count');
        autoBtn = box.querySelector('.ndubcc-lightbox-autoplay');

        box.querySelector('.ndubcc-lightbox-close').addEventListener('click', close);
        box.querySelector('.ndubcc-lightbox-prev').addEventListener('click', function () { go(index - 1); resetTimer(); });
        box.querySelector('.ndubcc-lightbox-next').addEventListener('click', function () { go(index + 1); resetTimer(); });
        autoBtn.addEventListener('click', toggleAuto);

        document.addEventListener('keydown', function (e) {
            if (!box.classList.contains('open')) return;
            if (e.key === 'Escape') close();
            else if (e.key === 'ArrowLeft') { go(index - 1); resetTimer(); }
            else if (e.key === 'ArrowRight') { go(index + 1); resetTimer(); }
        });

        // ---- touch / mouse swipe ----
        var stage = box.querySelector('.ndubcc-lightbox-stage');
        var startX = 0, dx = 0, dragging = false;
        stage.addEventListener('pointerdown', function (e) {
            // Never start a swipe from the prev/next buttons — pointer
            // capture would retarget their click to the stage and the
            // buttons would stop working.
            if (e.target.closest('.ndubcc-lightbox-btn')) return;
            dragging = true; startX = e.clientX; dx = 0;
            track.style.transition = 'none';
            try { stage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        });
        stage.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            dx = e.clientX - startX;
            track.style.transform = 'translateX(calc(' + (-index * 100) + '% + ' + dx + 'px))';
        });
        function endDrag() {
            if (!dragging) return;
            dragging = false;
            track.style.transition = '';
            var threshold = Math.min(80, stage.clientWidth * 0.2);
            if (dx <= -threshold) { go(index + 1); resetTimer(); }
            else if (dx >= threshold) { go(index - 1); resetTimer(); }
            else go(index); // snap back
        }
        stage.addEventListener('pointerup', endDrag);
        stage.addEventListener('pointercancel', endDrag);
    }

    function render() {
        track.innerHTML = images.map(function (im) {
            return '<div class="ndubcc-lightbox-slide">' +
                '<img src="' + im.src + '" alt="' + (im.alt || '') + '" draggable="false">' +
                '</div>';
        }).join('');
    }

    function go(i) {
        if (!images.length) return;
        index = (i + images.length) % images.length; // wrap around
        track.style.transform = 'translateX(' + (-index * 100) + '%)';
        countEl.textContent = (index + 1) + ' / ' + images.length;
    }

    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
    function startTimer() {
        stopTimer();
        if (!autoBtn.classList.contains('on')) return;
        timer = setInterval(function () { go(index + 1); }, AUTO_MS);
    }
    function resetTimer() { if (autoBtn.classList.contains('on')) startTimer(); }
    function toggleAuto() {
        autoBtn.classList.toggle('on');
        autoBtn.textContent = 'Auto-play: ' + (autoBtn.classList.contains('on') ? 'On' : 'Off');
        if (autoBtn.classList.contains('on')) startTimer(); else stopTimer();
    }

    function open(list, startIndex) {
        ensureDom();
        images = (list || []).slice();
        if (!images.length) return;
        render();
        box.classList.add('open');
        document.body.style.overflow = 'hidden'; // no page scroll behind the slider
        go(startIndex || 0);
        startTimer();
    }

    function close() {
        if (!box) return;
        box.classList.remove('open');
        stopTimer();
        document.body.style.overflow = '';
    }

    // ---- Collect the gallery images around a clicked element ----
    function isImgHref(href) { return /\.(webp|jpe?g|png|gif|avif)(\?|#|$)/i.test(href || ''); }

    function collectFrom(anchor) {
        var groupRoot = anchor.closest('[data-gallery], .album-gallery, .gallery-grid');
        if (!groupRoot) {
            groupRoot = anchor.closest('.row') || document;
            // Masonry grids nest rows inside columns — climb to the
            // outermost row so the whole grid becomes one gallery.
            while (groupRoot !== document && groupRoot.parentElement &&
                   groupRoot.parentElement.closest('.row')) {
                groupRoot = groupRoot.parentElement.closest('.row');
            }
        }
        var nodes = groupRoot.querySelectorAll('a.lightbox-trigger, a[href]');
        var list = [], start = 0;
        nodes.forEach(function (n) {
            var src = n.getAttribute('data-src') || (isImgHref(n.getAttribute('href')) ? n.getAttribute('href') : null);
            if (!src) return;
            if (n === anchor) start = list.length;
            var img = n.querySelector('img');
            list.push({ src: src, alt: img ? (img.alt || '') : '' });
        });
        return { list: list, start: start };
    }

    // Click delegation — also covers content injected later (D1 events)
    document.addEventListener('click', function (e) {
        var t = e.target.closest('a.lightbox-trigger, a[href]');
        if (!t || !t.querySelector('img')) return; // only image links
        var dynamic = t.classList.contains('lightbox-trigger');
        if (!dynamic && !isImgHref(t.getAttribute('href'))) return; // normal page link — don't hijack
        var data = collectFrom(t);
        if (!data.list.length) return;
        e.preventDefault();
        open(data.list, data.start);
    });

    // Public API (used by event-render.js and pages/gallery.html)
    window.NDUBCCGallery = { open: open, close: close };
})();

// ============================================================
// PWA — installable app (Add to Home Screen / Chrome install)
// - registers the service worker (offline cache; also powers the
//   admin dashboard's Web Push notifications)
// - captures the beforeinstallprompt event and surfaces an
//   "Install App" button in the footer menu once the browser
//   considers the site installable (never auto-prompts)
// ============================================================
(function () {
    "use strict";

    // 1. Service worker (idempotent, https/localhost only)
    if ('serviceWorker' in navigator &&
        (location.protocol === 'https:' || location.hostname === 'localhost')) {
        navigator.serviceWorker.register('/sw.js').catch(function () { /* SW is optional */ });
    }

    // 2. Install prompt + footer button
    var installEvent = null;

    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();          // keep Chrome's mini-infobar hidden
        installEvent = e;
        showInstallButton();
    });

    window.addEventListener('appinstalled', function () {
        installEvent = null;
        var btn = document.getElementById('installNdubccBtn');
        if (btn) btn.remove();
    });

    function showInstallButton() {
        var holder = document.querySelector('#footer .footer-menu');
        if (!holder || document.getElementById('installNdubccBtn')) return;
        var btn = document.createElement('a');
        btn.id = 'installNdubccBtn';
        btn.href = '#';
        btn.textContent = '\uD83D\uDCF1 Install App';
        btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            if (!installEvent) return;
            installEvent.prompt();   // show the native install dialog
            installEvent = null;
            btn.remove();
        });
        holder.appendChild(btn);
    }

    // The footer is injected asynchronously (fetch above), so retry
    // briefly until its menu exists before giving up.
    var tries = 0;
    var timer = setInterval(function () {
        if (installEvent) showInstallButton();
        if (++tries > 40 || document.getElementById('installNdubccBtn')) clearInterval(timer);
    }, 250);
})();

/* ---- Image failure fallback (all public pages) ---------------------------
   A photo whose file is gone (an old committee key, a deleted upload, a
   renamed asset) used to leave a browser broken-image icon sitting in the
   card — the "sometimes an image doesn't load" report. Swap it once for the
   club logo so the layout and the person's card stay intact. The listener is
   delegated and capture-phase because `error` does not bubble, and inline
   onerror attributes are blocked by the CSP (script-src-attr 'none'). */
(function () {
    var LOGO = '/assets/img/NDUBCC-Logo.png';
    document.addEventListener('error', function (e) {
        var img = e.target;
        if (!img || img.tagName !== 'IMG') return;
        if (img.dataset.fallbackTried) return;
        if ((img.getAttribute('src') || '') === LOGO) return;
        img.dataset.fallbackTried = '1';
        img.removeAttribute('srcset');
        img.removeAttribute('sizes');
        img.style.objectFit = 'contain';
        img.src = LOGO;
    }, true);
})();