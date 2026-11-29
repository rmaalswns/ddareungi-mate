/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // DDareungi Mate 디자인 시스템 (기획서 3번 컬러 팔레트)
        primary: {
          DEFAULT: '#16834A', // Primary Green
          dark: '#105C35', // Dark Green
          light: '#EAF5ED', // Light Green
        },
        bg: '#F6F8F6', // Background
        ink: '#202720', // Main Text
        sub: '#7B857C', // Sub Text
        warning: '#F0A33A',
        danger: '#E65B5B',
      },
      fontFamily: {
        sans: [
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Apple SD Gothic Neo"',
          '"Noto Sans KR"',
          '"Malgun Gothic"',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '1rem',
        pill: '999px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(32, 39, 32, 0.06)',
        float: '0 6px 20px rgba(32, 39, 32, 0.12)',
      },
      maxWidth: {
        app: '430px', // 모바일 우선: 앱 최대 너비
      },
    },
  },
  plugins: [],
}
