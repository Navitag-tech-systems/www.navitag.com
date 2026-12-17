// https://nuxt.com/docs/api/configuration/nuxt-config

// Medusa backend override for preview builds (read in app/variables.ts).
// A Vercel build of the `hitpay` branch talks to the temporary HitPay test
// backend. Keyed on the branch name (Vercel system env, build time), so a
// merge to main can never point production at it. An explicit
// VITE_MEDUSA_BACKEND_URL still wins. Remove the branch clause after testing.
const MEDUSA_BACKEND_OVERRIDE = process.env.VITE_MEDUSA_BACKEND_URL
  || (process.env.VERCEL_GIT_COMMIT_REF === 'hitpay' ? 'https://shopapi-test.206-189-149-144.sslip.io' : '')

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxtjs/google-fonts',
    '@pinia/nuxt',
    '@nuxtjs/sitemap',
    '@nuxt/image',
  ],

  image: {
    format: ['webp', 'avif'],
    quality: 80,
    densities: [1, 2],
  },

  site: {
    url: 'https://navitag.com',
    name: 'Navitag',
  },

  runtimeConfig: {
    public: {
      paypalClientId: 'AVx8m5QJkqqyF0stlr1EixS43TInHL_0mf-5nhlBaMDwB9PIwAsY8y4CPc_J5a5TXiiDsMAoMKdnpcuC',
      metaPixelId: '1478826687226054',
      // CAPI mirror endpoint (dedicated subdomain). Browser-side events POST
      // here so the server can forward to Meta with the access token + IP.
      // Override per env via NUXT_PUBLIC_META_CAPI_ENDPOINT.
      metaCapiEndpoint: 'https://capi.navitag.app/',
      // Set to a non-empty string (e.g. "TEST12345") in staging so events
      // land in Meta's Test Events tab rather than production. Empty in prod.
      metaTestEventCode: '',
      // Firebase App Check reCAPTCHA v3 site key (PUBLIC — safe to ship, like
      // the keys above). Same key as track.navitag.com (registered for
      // navitag.com, covers the subdomain). Either paste it here or set
      // NUXT_PUBLIC_APPCHECK_RECAPTCHA_V3_SITE_KEY in Vercel. Empty → App Check
      // stays off (non-breaking) until provided.
      appcheckRecaptchaV3SiteKey: '',
      // Optional: pin a localhost App Check debug token
      // (NUXT_PUBLIC_APPCHECK_DEBUG_TOKEN). Empty → SDK generates one in dev.
      appcheckDebugToken: '',
      // Google Maps JavaScript API browser key, used only by the store-location
      // picker on /partner-listing. PUBLIC by nature — it ships in the page like
      // the keys above — so it must be restricted in Google Cloud by HTTP
      // referrer AND to the three APIs it needs (Maps JavaScript, Places New,
      // Geocoding). Empty → the picker degrades to a paste-a-Google-Maps-link
      // input and nothing on the page breaks.
      //
      // Read from GOOGLE_API_NAVITAG_COM_PUBLIC explicitly rather than through
      // Nuxt's automatic NUXT_PUBLIC_* override, because that mechanism only
      // matches keys prefixed NUXT_PUBLIC_ and this one is not. That also means
      // it is resolved at BUILD time, so changing it in Vercel needs a redeploy.
      // Note `nuxt dev` reads .env, not .env.local — use `--dotenv .env.local`
      // if the value lives there.
      googleMapsKey: process.env.GOOGLE_API_NAVITAG_COM_PUBLIC || '',
    },
  },

  vite: {
    optimizeDeps: {
      include: ['topojson-client'],
    },
    define: {
      'import.meta.env.VITE_MEDUSA_BACKEND_URL': JSON.stringify(MEDUSA_BACKEND_OVERRIDE),
    },
  },

  routeRules: {
    '/shop': { redirect: { to: '/shop/product/track-1', statusCode: 301 } },
    '/distribution': { redirect: { to: '/shop/product/track-1', statusCode: 301 } },
    // Retailer intake form — link-distributed, never to be indexed. The header
    // is the layer that works on crawlers which never execute JS and therefore
    // never see the page's own robots meta tag; robots.txt and the sitemap
    // exclusion below are the other two.
    '/partner-listing': {
      headers: { 'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet' },
    },
    // Business statement pay page: one per bill, frames the live Xendit
    // checkout. Never indexed, never cached (the framed link can change).
    '/ph/pay/**': {
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
        'Cache-Control': 'no-store',
      },
    },
  },

  sitemap: {
    exclude: [
      '/my-account',
      '/test-products',
      '/links',
      '/shop',
      '/login',
      '/signup',
      '/plan-checkout/**',
      '/renew-complete/**',
      '/top-up/**',
      '/partner-listing',
      '/ph/pay/**',
    ],
    sources: [
      '/api/__sitemap__/articles',
    ],
  },

  googleFonts: {
    families: {
      'Funnel Sans': [300, 400, 500, 600, 700, 800],
    },
    display: 'swap',
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'en',
      },
      meta: [
        { name: 'description', content: 'Navitag provides global GPS trackers with built-in M2M connectivity. No SIM. No contracts. Works in 100+ countries from Day One.' },
        { property: 'og:site_name', content: 'Navitag' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:image', content: 'https://navitag.com/og-default-1200x630.jpg' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:type', content: 'image/jpeg' },
        { property: 'og:image:alt', content: 'Navitag — global GPS trackers with built-in M2M connectivity' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: 'https://navitag.com/og-default-1200x630.jpg' },
        { name: 'twitter:image:alt', content: 'Navitag — global GPS trackers with built-in M2M connectivity' },
        { name: 'theme-color', content: '#0076F5' },
      ],
      link: [
        {
          rel: 'stylesheet',
          href: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
          media: 'print',
          onload: "this.media='all'",
        },
        { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/icons/icon-192.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      ],
      noscript: [
        {
          children: '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" />',
          tagPosition: 'head',
        },
        {
          children: '<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=1478826687226054&ev=PageView&noscript=1" alt="" />',
          tagPosition: 'bodyClose',
        },
      ],
    },
  },
})
