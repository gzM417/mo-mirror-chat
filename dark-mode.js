/**
 * 深色模式切换器
 * 支持手动切换、系统主题检测、本地存储记忆
 */
class ThemeToggle {
    constructor(options = {}) {
        this.options = {
            buttonSelector: '#themeToggle',
            defaultTheme: 'light',
            storageKey: 'theme-toggle-state',
            onThemeChange: null,
            ...options
        };
        this.currentTheme = this.options.defaultTheme;
        this.button = document.querySelector(this.options.buttonSelector);
        this.init();
    }

    init() {
        // 从本地存储读取或检测系统主题
        const savedTheme = localStorage.getItem(this.options.storageKey);
        if (savedTheme) {
            this.currentTheme = savedTheme;
        } else {
            this.currentTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }

        // 应用主题
        this.applyTheme(this.currentTheme);

        // 绑定事件
        this.bindEvents();
        this.updateButtonState();
    }

    bindEvents() {
        // 按钮点击事件
        if (this.button) {
            this.button.addEventListener('click', () => this.toggle());
        }

        // 系统主题变化监听
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem(this.options.storageKey)) {
                this.setTheme(e.matches ? 'dark' : 'light');
            }
        });
    }

    toggle() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
    }

    setTheme(theme) {
        this.currentTheme = theme;
        this.applyTheme(theme);
        localStorage.setItem(this.options.storageKey, theme);
        this.updateButtonState();
        
        if (typeof this.options.onThemeChange === 'function') {
            this.options.onThemeChange(theme);
        }
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
    }

    updateButtonState() {
        if (!this.button) return;
        
        const isDark = this.currentTheme === 'dark';
        this.button.setAttribute('aria-checked', isDark);
        this.button.title = isDark ? '切换到浅色模式' : '切换到深色模式';
    }

    getTheme() {
        return this.currentTheme;
    }

    static init() {
        return new ThemeToggle();
    }
}

// 自动初始化
document.addEventListener('DOMContentLoaded', () => {
    ThemeToggle.init();
});

// 导出供其他脚本使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ThemeToggle;
}