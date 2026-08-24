/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Poppins"', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"',
               '"SF Pro Text"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      colors: {
        ios: {
          blue:    '#007AFF',
          green:   '#34C759',
          red:     '#FF3B30',
          orange:  '#FF9500',
          yellow:  '#FFCC00',
          purple:  '#AF52DE',
          teal:    '#5AC8FA',
          gray:    '#8E8E93',
          gray2:   '#AEAEB2',
          gray3:   '#C7C7CC',
          gray4:   '#D1D1D6',
          gray5:   '#E5E5EA',
          gray6:   '#F2F2F7',
          label:   '#000000',
          label2:  '#3C3C43',
          bg:      '#F2F2F7',
          card:    'rgba(255,255,255,0.78)',
          glass:   'rgba(255,255,255,0.55)',
        },
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      backdropBlur: {
        xs: '2px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '40px',
      },
      boxShadow: {
        'ios-sm': '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
        'ios':    '0 4px 16px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)',
        'ios-lg': '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)',
        'ios-xl': '0 20px 60px rgba(0,0,0,0.18)',
      },
      animation: {
        'slide-down': 'slideDown 0.45s cubic-bezier(0.34,1.56,0.64,1)',
        'slide-up':   'slideUp 0.40s cubic-bezier(0.34,1.56,0.64,1)',
        'fade-in':    'fadeIn 0.25s ease-out',
        'scale-in':   'scaleIn 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        'pulse-dot':  'pulseDot 1.4s ease-in-out infinite',
      },
      keyframes: {
        slideDown: { from: { transform: 'translateY(-120%)', opacity: 0 }, to: { transform: 'translateY(0)', opacity: 1 } },
        slideUp:   { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        fadeIn:    { from: { opacity: 0 }, to: { opacity: 1 } },
        scaleIn:   { from: { transform: 'scale(0.88)', opacity: 0 }, to: { transform: 'scale(1)', opacity: 1 } },
        pulseDot:  { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.3 } },
      },
    },
  },
  plugins: [],
}
