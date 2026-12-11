// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          bg: '#090A0F',
          card: '#11131A',
          elevated: '#161923',
          border: '#1E2230',
        },
        alabaster: '#F3F4F6',
        clinical: {
          normal: '#10B981',
          borderline: '#F59E0B',
          critical: '#F43F5E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
