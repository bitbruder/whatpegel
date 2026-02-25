export default defineNuxtConfig({
  compatibilityDate: '2025-02-24',
  devtools: { enabled: false },
  css: ['@/assets/css/main.css'],
  app: {
    head: {
      link: [
        {
          rel: 'stylesheet',
          href: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css'
        }
      ]
    }
  }
})
