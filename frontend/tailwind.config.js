/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3B82F6',
        secondary: '#6B7280',
        danger: '#EF4444',
        success: '#10B981',
        'bg-dark': '#0F172A',
        'bg-darker': '#020617',
        'bg-card': '#1E293B',
      }
    },
  },
  plugins: [],
}