module.exports = Object.assign({ content: ["./index.html", "./en.html"] }, {
            theme: {
                extend: {
                    colors: {
                        primary: {
                            DEFAULT: '#165DFF',
                            50:  '#EEF4FF',
                            100: '#D9E6FF',
                            200: '#B5CDFF',
                            300: '#85ACFF',
                            400: '#5589FF',
                            500: '#165DFF',
                            600: '#0F4AD1',
                            700: '#0A39A3',
                            800: '#062975',
                            900: '#031A47'
                        },
                        accent: {
                            DEFAULT: '#0EA5E9',
                            500: '#0EA5E9'
                        },
                        ink: {
                            950: '#0A0E1A',
                            900: '#0F172A',
                            800: '#1F2937',
                            700: '#334155',
                            600: '#475569',
                            500: '#64748B',
                            400: '#94A3B8',
                            300: '#CBD5E1',
                            200: '#E2E8F0',
                            100: '#F1F5F9',
                            50:  '#F8FAFC'
                        }
                    },
                    fontFamily: {
                        sans: ['Inter', 'system-ui', 'sans-serif'],
                        display: ['Montserrat', 'Inter', 'sans-serif']
                    },
                    boxShadow: {
                        'glass': '0 8px 32px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -1px 0 rgba(255,255,255,0.12)',
                        'glass-hover': '0 18px 56px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(255,255,255,0.18)',
                        'nav': '0 4px 24px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255,255,255,0.7)',
                        'soft': '0 4px 20px rgba(15, 23, 42, 0.04)',
                        'hero': '0 30px 80px rgba(22, 93, 255, 0.18)'
                    },
                    borderRadius: {
                        'xl2': '14px',
                        '3xl': '22px',
                        '4xl': '28px'
                    },
                    letterSpacing: {
                        'tight2': '-0.03em',
                        'wide2': '0.18em'
                    },
                    animation: {
                        'fade-in': 'fadeIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        'slide-up': 'slideUp 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        'slide-up-sm': 'slideUpSm 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        'pulse-soft': 'pulseSoft 4s ease-in-out infinite',
                        'pulse-subtle': 'pulseSubtle 6s ease-in-out infinite',
                        'float': 'float 6s ease-in-out infinite',
                        'float-slow': 'float 9s ease-in-out infinite',
                        'shine': 'shine 3.5s linear infinite',
                        'aurora': 'aurora 14s ease-in-out infinite alternate',
                        'aurora-2': 'aurora 20s ease-in-out infinite alternate-reverse',
                        'grid-move': 'gridMove 40s linear infinite',
                        'grain': 'grain 8s steps(10) infinite'
                    },
                    keyframes: {
                        fadeIn: {
                            '0%': { opacity: '0', filter: 'blur(6px)' },
                            '100%': { opacity: '1', filter: 'blur(0px)' }
                        },
                        slideUp: {
                            '0%': { opacity: '0', transform: 'translateY(30px)', filter: 'blur(8px)' },
                            '100%': { opacity: '1', transform: 'translateY(0)', filter: 'blur(0px)' }
                        },
                        slideUpSm: {
                            '0%': { opacity: '0', transform: 'translateY(18px)', filter: 'blur(4px)' },
                            '100%': { opacity: '1', transform: 'translateY(0)', filter: 'blur(0px)' }
                        },
                        pulseSoft: {
                            '0%, 100%': { opacity: '0.5', transform: 'scale(1)' },
                            '50%': { opacity: '0.75', transform: 'scale(1.08)' }
                        },
                        pulseSubtle: {
                            '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
                            '50%': { opacity: '0.65', transform: 'scale(1.04)' }
                        },
                        float: {
                            '0%, 100%': { transform: 'translateY(0) translateX(0)' },
                            '50%': { transform: 'translateY(-16px) translateX(8px)' }
                        },
                        shine: {
                            '0%': { backgroundPosition: '-200% 0%' },
                            '100%': { backgroundPosition: '200% 0%' }
                        },
                        aurora: {
                            '0%':   { transform: 'translate3d(-10%, -5%, 0) scale(1.1)', opacity: '0.55' },
                            '33%':  { transform: 'translate3d(15%, 8%, 0) scale(1.2)',  opacity: '0.75' },
                            '66%':  { transform: 'translate3d(5%, -12%, 0) scale(1.05)', opacity: '0.6'  },
                            '100%': { transform: 'translate3d(-8%, 10%, 0) scale(1.15)', opacity: '0.7'  }
                        },
                        gridMove: {
                            '0%':   { backgroundPosition: '0 0' },
                            '100%': { backgroundPosition: '60px 60px' }
                        },
                        grain: {
                            '0%, 100%': { transform: 'translate(0, 0)' },
                            '10%': { transform: 'translate(-5%, -10%)' },
                            '30%': { transform: 'translate(3%, -15%)' },
                            '50%': { transform: 'translate(12%, 9%)' },
                            '70%': { transform: 'translate(9%, 4%)' },
                            '90%': { transform: 'translate(-1%, 7%)' }
                        }
                    }
                }
            }
        });
