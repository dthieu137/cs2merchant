<script setup lang="ts">
const { t, locale, setLocale } = useI18n()
const route = useRoute()

function toggleLocale() {
  setLocale(locale.value === 'en' ? 'vi' : 'en')
}

const navItems = [
  { key: 'nav.sellSkins', icon: 'i-lucide-tag', href: '/' },
  { key: 'nav.priceList', icon: 'i-lucide-list', href: '/price-list' }
]
</script>

<template>
  <aside class="w-52 flex-shrink-0 h-full bg-zinc-900 border-r border-zinc-800 flex flex-col">

    <!-- Language toggle -->
    <div class="flex justify-end px-4 py-4">
      <UButton
        variant="ghost"
        color="neutral"
        size="xs"
        class="font-mono text-[10px] font-semibold px-1.5"
        @click="toggleLocale"
      >
        {{ locale === 'en' ? 'VI' : 'EN' }}
      </UButton>
    </div>

    <!-- Nav -->
    <nav class="flex-1 px-3 space-y-0.5">
      <NuxtLink
        v-for="item in navItems"
        :key="item.href"
        :to="item.href"
        class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors"
        :class="route.path === item.href
          ? 'bg-amber-500/15 text-amber-400 font-medium'
          : 'text-zinc-400 hover:text-white hover:bg-zinc-800'"
      >
        <UIcon :name="item.icon" class="w-4 h-4 flex-shrink-0" />
        {{ t(item.key) }}
      </NuxtLink>
    </nav>

  </aside>
</template>
