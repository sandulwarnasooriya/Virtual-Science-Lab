/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0a1420',
        panel: '#0e1c2b',
        panel2: '#122436',
        line: '#1e3a52',
        teal: '#27d3c0',
        amber: '#ffb648',
        lime: '#a3e635',
        violet: '#a78bfa',
        rose: '#fb7185',
        good: '#34d399',
        bad: '#f87171',
      },
      fontFamily: {
        sans: ['Noto Sans', 'Noto Sans Sinhala', 'system-ui', 'sans-serif'],
        si: ['Noto Sans Sinhala', 'Noto Sans', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(39,211,192,.25)',
        card: '0 12px 40px rgba(0,0,0,.45)',
      },
    },
  },
  plugins: [],
};
