import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          950: "#0b2018",
          900: "#123326", // Primary Deep Forest Green
          850: "#183e2f",
          800: "#1D4937", // Secondary Evergreen
          700: "#27624a",
          600: "#327d5f",
        },
        cream: {
          50: "#FBF8F1",  // Soft Cream (surfaces, cards)
          100: "#F5EFE2", // Warm Menu Cream (page background)
          200: "#EFE5D3",
          300: "#E4D6BD",
          border: "#DED7C8", // Subtle border
        },
        mustard: {
          400: "#f0b441",
          500: "#E6A52B", // Brand Mustard Orange
          600: "#cf8e1c",
        },
        terracotta: {
          400: "#e46d3e",
          500: "#D85A2A", // CTA Terracotta
          600: "#bf4a1d",
          700: "#a33c14",
        },
        charcoal: {
          900: "#171A17", // Deep Charcoal for text & prices
          800: "#262b26",
          700: "#3d423d",
        },
        muted: {
          DEFAULT: "#787B72", // Muted text
          light: "#9da197",
          dark: "#5e6159",
        },
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Playfair Display", "DM Serif Display", "serif"],
        sans: ["var(--font-inter)", "Inter", "Manrope", "sans-serif"],
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(18, 51, 38, 0.08)',
        'float': '0 12px 36px -4px rgba(18, 51, 38, 0.16)',
        'glow-terracotta': '0 8px 24px -4px rgba(216, 90, 42, 0.35)',
        'glow-mustard': '0 8px 24px -4px rgba(230, 165, 43, 0.35)',
      }
    },
  },
  plugins: [],
};
export default config;
