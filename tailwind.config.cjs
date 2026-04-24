// tailwind.config.cjs
module.exports = {
  // ...
  theme: {
    extend: {
      colors: {
        'brand-primary': 'var(--color-primary)',
        'brand-secondary': 'var(--color-secondary)',
        'brand-accent': 'var(--color-accent)',
        'brand-background': 'var(--color-background)', // Este es el que usa el <main>
      }
    },
  },
}