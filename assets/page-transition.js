/**
 * 魔镜智言 · 全站页面切换过渡（assets/page-transition.js）
 * ---------------------------------------------------------------------------
 * 目标：用「淡出 → 跳转 → 淡入」替代浏览器生硬的整页切换。
 * 时长：离开 320ms、进入 400ms，均落在 300–500ms 区间。
 * 兼容：不拦截锚点、外链、新窗口、下载，以及按下了修饰键的点击；
 *       系统开启「减少动态效果」时直接跳转，不做动画。
 * 用法：所有页面在 </body> 之前引入 <script src="assets/page-transition.js" defer></script>
 */
(function () {
    'use strict';

    var OUT_MS = 320;
    var IN_MS = 400;
    var NO_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var overlay = null;
    var leaving = false;

    function injectStyle() {
        if (document.getElementById('pt-style')) return;
        var style = document.createElement('style');
        style.id = 'pt-style';
        style.textContent = [
            '.pt-overlay{position:fixed;inset:0;z-index:9999;pointer-events:none;opacity:0;',
            'background:var(--canvas,var(--bg,#FFFFFF));',
            '-webkit-backface-visibility:hidden;backface-visibility:hidden;}',
            '[data-theme="dark"] .pt-overlay{background:var(--canvas,var(--bg,#0B1220));}',
            '.pt-overlay.is-out{opacity:1;transition:opacity ' + OUT_MS + 'ms cubic-bezier(.4,0,.2,1);}',
            '.pt-overlay.is-in{opacity:1;pointer-events:auto;}',
            '.pt-overlay.is-in.is-fade{opacity:0;transition:opacity ' + IN_MS + 'ms cubic-bezier(.4,0,.2,1);}'
        ].join('');
        document.head.appendChild(style);
    }

    function ensureOverlay() {
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.className = 'pt-overlay is-in';
        overlay.setAttribute('aria-hidden', 'true');
        document.body.appendChild(overlay);
        return overlay;
    }

    function playEnter() {
        if (NO_MOTION) return;
        var el = ensureOverlay();
        void el.offsetWidth;
        requestAnimationFrame(function () {
            el.classList.add('is-fade');
            window.setTimeout(function () {
                el.classList.remove('is-in', 'is-fade');
            }, IN_MS + 40);
        });
    }

    function leaveTo(url) {
        if (leaving) return;
        leaving = true;
        if (NO_MOTION) {
            window.location.href = url;
            return;
        }
        var el = ensureOverlay();
        el.classList.remove('is-in', 'is-fade');
        el.style.pointerEvents = 'auto';
        void el.offsetWidth;
        el.classList.add('is-out');
        window.setTimeout(function () {
            window.location.href = url;
        }, OUT_MS);
    }

    function shouldIntercept(link) {
        var href = link.getAttribute('href');
        if (!href) return false;
        if (href.charAt(0) === '#') return false;
        if (link.target && link.target !== '_self') return false;
        if (link.hasAttribute('download')) return false;
        if (/^(mailto:|tel:|javascript:|sms:|weixin:|mqqapi:)/i.test(href)) return false;
        if (/^https?:/i.test(href) && link.host && link.host !== window.location.host) return false;
        var url = new URL(link.href, window.location.href);
        if (url.pathname === window.location.pathname && url.hash) return false;
        return true;
    }

    function onClick(e) {
        if (e.defaultPrevented || e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var link = e.target.closest ? e.target.closest('a[href]') : null;
        if (!link || !shouldIntercept(link)) return;
        e.preventDefault();
        leaveTo(link.href);
    }

    function init() {
        if (NO_MOTION) return;
        injectStyle();
        playEnter();
        document.addEventListener('click', onClick, false);
        window.addEventListener('pageshow', function (e) {
            if (e.persisted && overlay) overlay.classList.remove('is-in', 'is-fade', 'is-out');
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();