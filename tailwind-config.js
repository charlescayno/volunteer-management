// Shared Tailwind CDN theme configuration for all pages.
tailwind.config = {
  theme: {
    extend: {
      colors: {
        neutral: {
          50: 'rgb(var(--c-n-50) / <alpha-value>)',
          100: 'rgb(var(--c-n-100) / <alpha-value>)',
          200: 'rgb(var(--c-n-200) / <alpha-value>)',
          300: 'rgb(var(--c-n-300) / <alpha-value>)',
          400: 'rgb(var(--c-n-400) / <alpha-value>)',
          500: 'rgb(var(--c-n-500) / <alpha-value>)',
          600: 'rgb(var(--c-n-600) / <alpha-value>)',
          700: 'rgb(var(--c-n-700) / <alpha-value>)',
          800: 'rgb(var(--c-n-800) / <alpha-value>)',
          900: 'rgb(var(--c-n-900) / <alpha-value>)',
          950: 'rgb(var(--c-n-950) / <alpha-value>)',
        },
        white: 'rgb(var(--c-white) / <alpha-value>)',
        amber: {
          300: 'rgb(var(--c-amber-300) / <alpha-value>)',
          400: 'rgb(var(--c-amber-400) / <alpha-value>)',
          500: 'rgb(var(--c-amber-500) / <alpha-value>)',
          600: 'rgb(var(--c-amber-600) / <alpha-value>)',
          800: 'rgb(var(--c-amber-800) / <alpha-value>)',
          900: 'rgb(var(--c-amber-900) / <alpha-value>)',
        },
        red: {
          300: 'rgb(var(--c-red-300) / <alpha-value>)',
          400: 'rgb(var(--c-red-400) / <alpha-value>)',
          500: 'rgb(var(--c-red-500) / <alpha-value>)',
          600: 'rgb(var(--c-red-600) / <alpha-value>)',
          900: 'rgb(var(--c-red-900) / <alpha-value>)',
        },
        green: {
          400: 'rgb(var(--c-green-400) / <alpha-value>)',
          500: 'rgb(var(--c-green-500) / <alpha-value>)',
          600: 'rgb(var(--c-green-600) / <alpha-value>)',
          900: 'rgb(var(--c-green-900) / <alpha-value>)',
        },
        sky: {
          400: 'rgb(var(--c-sky-400) / <alpha-value>)',
          900: 'rgb(var(--c-sky-900) / <alpha-value>)',
        },
        violet: {
          400: 'rgb(var(--c-violet-400) / <alpha-value>)',
          900: 'rgb(var(--c-violet-900) / <alpha-value>)',
        },
      },
    },
  },
};
