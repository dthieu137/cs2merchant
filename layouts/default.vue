<template>
  <div class="flex h-screen overflow-hidden bg-zinc-950 text-white">
    <AppSidebar />
    <main class="flex-1 overflow-y-auto">
      <slot />
    </main>
  </div>
</template>
