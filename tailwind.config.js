/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './layout/**/*.liquid',
    './sections/**/*.liquid',
    './snippets/**/*.liquid',
    './templates/**/*.liquid',
    './templates/**/*.json',
    './assets/global.js',
  ],
  theme: {
    extend: {
      colors: {
        /* Helles Schema (Redesign 2026). Alte Token-Namen bleiben, damit bestehende Seiten automatisch hell werden. */
        "white": "#111111",
        "primary": "#111111",
        "primary-container": "#111111",
        "on-primary": "#ffffff",
        "on-primary-fixed": "#ffffff",
        "primary-fixed-dim": "#111111",
        "surface": "#ffffff",
        "surface-container-low": "#f3f3f1",
        "surface-container": "#f3f3f1",
        "surface-container-high": "#ebebe8",
        "surface-container-highest": "#e3e3e0",
        "surface-variant": "#ebebe8",
        "on-surface": "#111111",
        "on-surface-variant": "#6b6b6b",
        "tertiary-container": "#6b6b6b",
        "outline-variant": "#d6d6d2",
        "outline": "#6b6b6b",
        "night": "#ffffff",
        "card": "#f3f3f1",
        "accent": "#c8102e",
        "paper": "#ffffff"
      },
      fontFamily: {
        "headline": ["Archivo", "Helvetica Neue", "Arial", "sans-serif"],
        "body": ["Archivo", "Helvetica Neue", "Arial", "sans-serif"],
        "label": ["IBM Plex Mono", "ui-monospace", "monospace"],
        "sans": ["Archivo", "Helvetica Neue", "Arial", "sans-serif"],
        "display": ["Archivo", "Helvetica Neue", "Arial", "sans-serif"]
      },
      borderRadius: {
        "DEFAULT": "0px",
        "sm": "0px",
        "md": "0px",
        "lg": "0px",
        "xl": "0px",
        "2xl": "0px",
        "full": "9999px"
      }
    }
  },
  plugins: [],
}
