import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          hover: '#1D4687'
        },
        secondary: {
          DEFAULT: '#2A9D8F',
          foreground: '#FFFFFF',
          hover: '#238276',
          surface: '#E6F5F3'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
          hover: '#C9302C'
        },
        // Clinical Blue & Sage Design Tokens
        'clinical-blue': {
          DEFAULT: '#2457A7',
          hover: '#1D4687',
          surface: '#EAF2FB',
          light: '#8EB5E8'
        },
        'clinical-sage': {
          DEFAULT: '#2A9D8F',
          hover: '#238276',
          surface: '#E6F5F3'
        },
        'clinical-amber': {
          DEFAULT: '#E5A84B',
          hover: '#D99A32',
          surface: '#FEF7ED'
        },
        'clinical-text': {
          primary: '#263548',
          secondary: '#718096'
        },
        'clinical-surface': {
          main: '#F5F8F7',
          card: '#FFFFFF',
          hover: '#F0F5FA',
          muted: '#F1F5F9'
        },
        'clinical-status': {
          success: '#25845B',
          'success-bg': '#EBF5F0',
          warning: '#D99A32',
          'warning-bg': '#FEF7ED',
          danger: '#D9534F',
          'danger-bg': '#FDF1F0',
          info: '#2457A7',
          'info-bg': '#EAF2FB'
        }
      },
      borderRadius: {
        lg: '0.5rem',
        md: '0.375rem',
        sm: '0.25rem'
      },
      fontFamily: {
        sans: ['Arial', 'Helvetica', 'sans-serif']
      }
    }
  },
  plugins: []
};

export default config;
