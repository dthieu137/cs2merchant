export default defineNuxtConfig({
  modules: [
    ['@nuxt/ui', {
      theme: {
        colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error']
      }
    }],
    '@pinia/nuxt',
    '@nuxtjs/i18n'
  ],
  i18n: {
    locales: [
      { code: 'en', name: 'English', file: 'en.json' },
      { code: 'vi', name: 'Tiếng Việt', file: 'vi.json' }
    ],
    defaultLocale: 'en',
    lazy: true,
    langDir: 'locales/',
    strategy: 'no_prefix'
  },
  devtools: { enabled: true },
  devServer: { port: 4321 },
  compatibilityDate: '2024-11-01',
  colorMode: {
    preference: 'dark'
  },
  runtimeConfig: {
    public: {
      apiBase: 'https://api.cs2merchant.com',
      rmbVndRate: process.env.RMB_VND_RATE || '4000'
    }
  },
  css: ['~/assets/css/main.css']
})
