<script setup lang="ts">
import type { QuoteItem } from "~/types";
import { useQuoteStore } from "~/stores/quote";
import { useRateStore } from "~/stores/rate";

definePageMeta({ layout: "default" });

const { t } = useI18n();
const store = useQuoteStore();
const rateStore = useRateStore();

// ─── Utilities ────────────────────────────────────────────────────────────────

function centsToVnd(cents: number): string {
    if (!rateStore.rate) return "—";
    const vnd = Math.round(((cents / 100) * rateStore.rate) / 1000) * 1000;
    return `${vnd.toLocaleString("vi-VN")} ₫`;
}

function offerToVnd(cents: number): string {
    return centsToVnd(cents * 0.972);
}

const config = useRuntimeConfig();
const rmbVndRate = computed(() => Number(config.public.rmbVndRate) || 4000);

function rate(item: QuoteItem): string {
    if (!item.marketAmountCents || !item.offerAmountCents) return "—";
    return Math.round(
        ((item.offerAmountCents * 0.972) / item.marketAmountCents) *
            rmbVndRate.value,
    ).toLocaleString("vi-VN");
}

onMounted(() => {
    rateStore.fetchRate();
});

// ─── Selection helpers ────────────────────────────────────────────────────────

const allSelected = computed<boolean>(
    () =>
        store.acceptedItems.length > 0 &&
        store.acceptedItems.every((i) => store.selectedItems.has(i.assetId)),
);

const someSelected = computed<boolean>(
    () => store.selectedTotals.count > 0 && !allSelected.value,
);

function toggleSelectAll(): void {
    allSelected.value ? store.deselectAll() : store.selectAll();
}

// ─── Table items: eligible (filtered+sorted) then ineligible at bottom ────────

const tableItems = computed<QuoteItem[]>(() => {
    const ineligible = (store.quote?.items ?? []).filter(
        (i) => i.offerAmountCents === 0,
    );
    const searched = store.searchQuery.trim()
        ? ineligible.filter((i) =>
              i.name.toLowerCase().includes(store.searchQuery.toLowerCase()),
          )
        : ineligible;
    const selected = store.filteredItems.filter((i) =>
        store.selectedItems.has(i.assetId),
    );
    const unselected = store.filteredItems.filter(
        (i) => !store.selectedItems.has(i.assetId),
    );
    return [...selected, ...unselected, ...searched];
});

// ─── Sort label ───────────────────────────────────────────────────────────────

const sortLabel = computed<string>(() =>
    store.sortBy === "price-high-low"
        ? t("results.sortHighLow")
        : t("results.sortLowHigh"),
);

function toggleSort(): void {
    store.sortBy =
        store.sortBy === "price-high-low" ? "price-low-high" : "price-high-low";
}

// ─── CSV export ───────────────────────────────────────────────────────────────

function exportCsv(): void {
    if (!store.quote) return;
    const rows = [
        [
            "Asset ID",
            "Name",
            "Offer (VND)",
            "Market (VND)",
            "Rate",
            "StatTrack",
        ],
        ...store.acceptedItems.map((i) => [
            i.assetId,
            i.name,
            rateStore.rate
                ? String(
                      Math.round(
                          ((i.offerAmountCents / 100) * rateStore.rate) / 1000,
                      ) * 1000,
                  )
                : "",
            rateStore.rate
                ? String(
                      Math.round(
                          ((i.marketAmountCents / 100) * rateStore.rate) / 1000,
                      ) * 1000,
                  )
                : "",
            rate(i),
            i.statTrack ? "Yes" : "No",
        ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quote-${store.quote.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}
</script>

<template>
    <div class="flex flex-col min-h-full">
        <!-- ── Main scrollable content ─────────────────────────────────────────── -->
        <div class="flex-1 px-8 py-6">
            <!-- Tab bar (cosmetic) -->
            <div class="flex items-center gap-1 mb-8">
                <button
                    class="px-4 py-1.5 rounded-full text-sm font-semibold bg-amber-500 text-zinc-950 cursor-default"
                >
                    {{ t("results.tab") }}
                </button>
            </div>

            <!-- ── STATE A: Input form ───────────────────────────────────────────── -->
            <template v-if="!store.quote">
                <h1 class="text-2xl font-bold text-white mb-1">
                    {{ t("input.title") }}
                </h1>
                <p class="text-zinc-400 text-sm mb-8">
                    {{ t("input.description") }}
                </p>

                <div class="max-w-lg space-y-5">
                    <div>
                        <label class="block text-sm text-zinc-300 mb-2">{{
                            t("input.tradeUrlLabel")
                        }}</label>
                        <UInput
                            v-model="store.tradeUrl"
                            :placeholder="t('input.tradeUrlPlaceholder')"
                            size="md"
                            class="font-mono text-sm w-full"
                            @keydown.enter="store.fetchQuote()"
                        />
                    </div>

                    <div class="flex items-center gap-2">
                        <UCheckbox disabled :label="t('input.saveDefault')" />
                    </div>

                    <UButton
                        color="primary"
                        size="md"
                        :loading="store.isLoading"
                        :disabled="!store.tradeUrl.trim()"
                        class="font-semibold"
                        @click="store.fetchQuote()"
                    >
                        {{ t("input.getQuote") }}
                    </UButton>

                    <UAlert
                        v-if="store.error"
                        color="error"
                        variant="soft"
                        icon="i-lucide-alert-circle"
                        :title="store.error"
                        :close-button="{
                            icon: 'i-lucide-x',
                            color: 'error',
                            variant: 'ghost',
                        }"
                        @close="store.error = ''"
                    />
                </div>
            </template>

            <!-- ── STATE B: Results ──────────────────────────────────────────────── -->
            <template v-else>
                <!-- Title row -->
                <div class="flex items-start justify-between mb-6">
                    <div class="flex items-center gap-4">
                        <UButton
                            variant="ghost"
                            color="neutral"
                            size="sm"
                            icon="i-lucide-arrow-left"
                            @click="store.reset()"
                        >
                            {{ t("results.back") }}
                        </UButton>
                        <div>
                            <h1 class="text-2xl font-bold text-white">
                                {{ t("results.title") }}
                            </h1>
                            <p class="text-zinc-400 text-sm">
                                {{ t("results.subtitle") }}
                            </p>
                        </div>
                    </div>

                    <UButton
                        variant="ghost"
                        color="neutral"
                        size="sm"
                        icon="i-lucide-download"
                        @click="exportCsv"
                    >
                        {{ t("results.exportCsv") }}
                    </UButton>
                </div>

                <!-- Empty state -->
                <UAlert
                    v-if="(store.quote?.items.length ?? 0) === 0"
                    color="warning"
                    variant="soft"
                    icon="i-lucide-package-x"
                    :title="t('results.noItems')"
                    :description="t('results.noItemsDesc')"
                    class="mb-6"
                />

                <template v-else>
                    <!-- Filter / sort / view row -->
                    <div class="flex items-center gap-3 mb-4">
                        <UInput
                            v-model="store.searchQuery"
                            :placeholder="t('results.searchPlaceholder')"
                            icon="i-lucide-search"
                            size="sm"
                            class="flex-1 max-w-xs"
                        />

                        <div
                            class="flex items-center gap-1 border border-zinc-800 rounded-lg p-0.5"
                        >
                            <UButton
                                :variant="
                                    store.viewMode === 'list'
                                        ? 'solid'
                                        : 'ghost'
                                "
                                color="neutral"
                                size="xs"
                                icon="i-lucide-list"
                                @click="store.viewMode = 'list'"
                            />
                            <UButton
                                :variant="
                                    store.viewMode === 'grid'
                                        ? 'solid'
                                        : 'ghost'
                                "
                                color="neutral"
                                size="xs"
                                icon="i-lucide-layout-grid"
                                @click="store.viewMode = 'grid'"
                            />
                        </div>

                        <UButton
                            variant="outline"
                            color="neutral"
                            size="sm"
                            icon="i-lucide-arrow-down-narrow-wide"
                            @click="toggleSort"
                        >
                            {{ sortLabel }}
                        </UButton>

                        <UButton
                            variant="ghost"
                            color="neutral"
                            size="sm"
                            @click="store.deselectAll()"
                        >
                            {{ t("results.deselectAll") }}
                        </UButton>
                    </div>

                    <!-- ── List view ───────────────────────────────────────────────── -->
                    <div
                        v-if="store.viewMode === 'list'"
                        class="rounded-xl border border-zinc-800 overflow-hidden"
                    >
                        <table class="w-full text-sm">
                            <thead class="bg-zinc-900/80">
                                <tr class="border-b border-zinc-800">
                                    <th class="w-10 px-4 py-3">
                                        <UCheckbox
                                            :model-value="allSelected"
                                            :indeterminate="someSelected"
                                            @update:model-value="
                                                toggleSelectAll
                                            "
                                        />
                                    </th>
                                    <th
                                        class="w-14 px-2 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider"
                                    >
                                        {{ t("table.image") }}
                                    </th>
                                    <th
                                        class="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider"
                                    >
                                        {{ t("table.item") }}
                                    </th>
                                    <th
                                        class="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase tracking-wider"
                                    >
                                        {{ t("table.offer") }}
                                    </th>
                                    <th
                                        class="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase tracking-wider"
                                    >
                                        {{ t("table.market") }}
                                    </th>
                                    <th
                                        class="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase tracking-wider"
                                    >
                                        {{ t("pricingList.colRate") }}
                                    </th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-zinc-800/60">
                                <tr
                                    v-for="item in tableItems"
                                    :key="item.assetId"
                                    class="transition-colors"
                                    :class="
                                        item.offerAmountCents > 0
                                            ? store.selectedItems.has(
                                                  item.assetId,
                                              )
                                                ? 'bg-zinc-900/40 hover:bg-zinc-900/60 cursor-pointer'
                                                : 'hover:bg-zinc-900/30 cursor-pointer'
                                            : 'opacity-50 cursor-default'
                                    "
                                    @click="
                                        item.offerAmountCents > 0 &&
                                        store.toggleItem(item.assetId)
                                    "
                                >
                                    <td class="px-4 py-3" @click.stop>
                                        <UCheckbox
                                            v-if="item.offerAmountCents > 0"
                                            :model-value="
                                                store.selectedItems.has(
                                                    item.assetId,
                                                )
                                            "
                                            @update:model-value="
                                                store.toggleItem(item.assetId)
                                            "
                                        />
                                    </td>
                                    <td class="px-2 py-3">
                                        <img
                                            v-if="item.iconUrl"
                                            :src="item.iconUrl"
                                            :alt="item.name"
                                            class="w-10 h-10 object-contain"
                                        />
                                        <div
                                            v-else
                                            class="w-10 h-10 rounded bg-zinc-800"
                                        />
                                    </td>
                                    <td class="px-4 py-3">
                                        <div class="flex items-center gap-2">
                                            <span
                                                :class="
                                                    item.offerAmountCents > 0
                                                        ? 'text-white font-medium'
                                                        : 'text-zinc-500'
                                                "
                                                >{{ item.name }}</span
                                            >
                                            <UBadge
                                                v-if="
                                                    item.statTrack &&
                                                    item.offerAmountCents > 0
                                                "
                                                color="warning"
                                                variant="soft"
                                                size="xs"
                                            >
                                                ★ ST
                                            </UBadge>
                                            <span
                                                v-if="
                                                    item.offerAmountCents === 0
                                                "
                                                class="text-zinc-600 text-xs"
                                                >{{
                                                    t("table.notEligible")
                                                }}</span
                                            >
                                        </div>
                                    </td>
                                    <td class="px-4 py-3 text-right">
                                        <span
                                            :class="
                                                item.offerAmountCents > 0
                                                    ? 'text-green-400 font-semibold'
                                                    : 'text-zinc-600'
                                            "
                                        >
                                            {{
                                                item.offerAmountCents > 0
                                                    ? offerToVnd(
                                                          item.offerAmountCents,
                                                      )
                                                    : "—"
                                            }}
                                        </span>
                                    </td>
                                    <td class="px-4 py-3 text-right">
                                        <span class="text-zinc-400">{{
                                            centsToVnd(item.marketAmountCents)
                                        }}</span>
                                    </td>
                                    <td class="px-4 py-3 text-right">
                                        <span
                                            class="text-zinc-300 font-mono text-xs"
                                            >{{ rate(item) }}</span
                                        >
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                        <div
                            v-if="tableItems.length === 0"
                            class="py-12 text-center text-zinc-500 text-sm"
                        >
                            {{ t("results.noSearchResults") }}
                        </div>
                    </div>

                    <!-- ── Grid view ───────────────────────────────────────────────── -->
                    <div
                        v-else
                        class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                    >
                        <div
                            v-for="item in tableItems"
                            :key="item.assetId"
                            class="rounded-xl border p-3 transition-all"
                            :class="
                                item.offerAmountCents > 0
                                    ? store.selectedItems.has(item.assetId)
                                        ? 'border-amber-500/50 bg-amber-500/5 cursor-pointer'
                                        : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 cursor-pointer'
                                    : 'border-zinc-800/50 bg-zinc-900/20 opacity-50 cursor-default'
                            "
                            @click="
                                item.offerAmountCents > 0 &&
                                store.toggleItem(item.assetId)
                            "
                        >
                            <div class="flex justify-end mb-2">
                                <UCheckbox
                                    v-if="item.offerAmountCents > 0"
                                    :model-value="
                                        store.selectedItems.has(item.assetId)
                                    "
                                    @update:model-value="
                                        store.toggleItem(item.assetId)
                                    "
                                    @click.stop
                                />
                            </div>
                            <img
                                v-if="item.iconUrl"
                                :src="item.iconUrl"
                                :alt="item.name"
                                class="w-full h-16 object-contain mb-2"
                            />
                            <p
                                class="text-white text-xs font-medium truncate mb-1"
                            >
                                {{ item.name }}
                            </p>
                            <p class="text-green-400 text-sm font-semibold">
                                {{ offerToVnd(item.offerAmountCents) }}
                            </p>
                            <p class="text-zinc-500 text-xs">
                                {{ centsToVnd(item.marketAmountCents) }}
                            </p>
                        </div>
                    </div>
                </template>
            </template>
        </div>
        <!-- end scrollable -->

        <!-- ── Sticky bottom bar (results state only) ─────────────────────────── -->
        <div
            v-if="store.quote && store.acceptedItems.length > 0"
            class="sticky bottom-0 z-10 bg-zinc-900/95 backdrop-blur border-t border-zinc-800 px-8 py-4 flex items-center justify-between"
        >
            <div class="flex items-center gap-6 text-sm">
                <span class="text-zinc-400">
                    <strong class="text-white"
                        >{{ store.selectedTotals.count }}/{{
                            store.quote?.items.length ?? 0
                        }}</strong
                    >
                    {{ t("results.itemsSelected") }}
                </span>
                <span class="text-zinc-500 hidden sm:inline">|</span>
                <span class="text-zinc-400 hidden sm:inline">
                    {{ t("results.marketPrice") }}
                    <strong class="text-white ml-1">{{
                        centsToVnd(store.selectedTotals.marketCents)
                    }}</strong>
                </span>
                <span class="text-zinc-500 hidden sm:inline">|</span>
                <span class="text-zinc-400 hidden sm:inline">
                    {{ t("results.totalOffer") }}
                    <strong class="text-amber-400 ml-1">{{
                        offerToVnd(store.selectedTotals.offerCents)
                    }}</strong>
                </span>
            </div>

            <UButton
                color="primary"
                size="md"
                class="font-semibold"
                :disabled="store.selectedTotals.count === 0"
                @click="store.showSummary = true"
            >
                {{ t("results.continue") }}
            </UButton>
        </div>
    </div>

    <!-- ── Summary modal ──────────────────────────────────────────────────────── -->
    <UModal v-model:open="store.showSummary" :title="t('modal.title')">
        <template #body>
            <div class="space-y-4">
                <p class="text-zinc-400 text-sm">
                    {{ t("modal.selectedForSale", store.selectedTotals.count) }}
                </p>

                <div
                    class="rounded-lg border border-zinc-800 divide-y divide-zinc-800 max-h-72 overflow-y-auto"
                >
                    <div
                        v-for="item in store.acceptedItems.filter((i) =>
                            store.selectedItems.has(i.assetId),
                        )"
                        :key="item.assetId"
                        class="flex items-center gap-3 px-4 py-3"
                    >
                        <img
                            v-if="item.iconUrl"
                            :src="item.iconUrl"
                            :alt="item.name"
                            class="w-8 h-8 object-contain flex-shrink-0"
                        />
                        <span class="flex-1 text-sm text-white truncate">{{
                            item.name
                        }}</span>
                        <span
                            class="text-green-400 text-sm font-semibold flex-shrink-0"
                        >
                            {{ offerToVnd(item.offerAmountCents) }}
                        </span>
                    </div>
                </div>

                <div
                    class="rounded-lg bg-zinc-900 border border-zinc-800 px-4 py-3 space-y-2 text-sm"
                >
                    <div class="flex justify-between text-zinc-400">
                        <span>{{ t("modal.marketPrice") }}</span>
                        <span class="text-white font-medium">{{
                            centsToVnd(store.selectedTotals.marketCents)
                        }}</span>
                    </div>
                    <div class="flex justify-between text-zinc-400">
                        <span>{{ t("modal.totalOffer") }}</span>
                        <span class="text-amber-400 font-semibold">{{
                            offerToVnd(store.selectedTotals.offerCents)
                        }}</span>
                    </div>
                </div>
            </div>
        </template>

        <template #footer>
            <UButton
                color="neutral"
                variant="outline"
                @click="store.showSummary = false"
            >
                {{ t("modal.close") }}
            </UButton>
        </template>
    </UModal>
</template>
