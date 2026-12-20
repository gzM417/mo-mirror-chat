/**
 * 魔镜智言 · 全站统一交互脚本（assets/ui.js）
 * ---------------------------------------------------------------------------
 * 1. 主题切换：与 index.html / mo.html 共用同一存储键，跨页面保持一致
 * 2. 中文/英文页面互跳按钮由各页面直接写死链接，此处不做路由
 */
(function () {
    'use strict';

    var STORAGE_KEY = 'theme-toggle-state';
    var root = document.documentElement;

    function readSaved() {
        try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
    }

    function systemTheme() {
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function apply(theme) {
        root.setAttribute('data-theme', theme);
        var btn = document.getElementById('themeToggle');
        if (!btn) return;
        var isDark = theme === 'dark';
        btn.setAttribute('aria-checked', isDark ? 'true' : 'false');
        btn.title = isDark ? '切换到浅色模式' : '切换到深色模式';
    }

    function setTheme(theme, persist) {
        apply(theme);
        if (persist) {
            try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
        }
    }

    function currentTheme() {
        return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function init() {
        apply(readSaved() || currentTheme());

        var btn = document.getElementById('themeToggle');
        if (btn) {
            btn.addEventListener('click', function () {
                setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
            });
        }

        if (window.matchMedia) {
            var mq = window.matchMedia('(prefers-color-scheme: dark)');
            var onChange = function (e) {
                if (!readSaved()) apply(e.matches ? 'dark' : 'light');
            };
            if (mq.addEventListener) mq.addEventListener('change', onChange);
            else if (mq.addListener) mq.addListener(onChange);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.MirrorTheme = { get: currentTheme, set: function (t) { setTheme(t, true); } };
})();