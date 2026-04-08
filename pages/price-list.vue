<script setup lang="ts">
import type { PricingItem, ViewMode } from "~/types";
import { useRateStore } from "~/stores/rate";

definePageMeta({ layout: "default" });

const { t } = useI18n();
const rateStore = useRateStore();
const config = useRuntimeConfig();
const rmbVndRate = computed(() => Number(config.public.rmbVndRate) || 4000);

// ─── State ────────────────────────────────────────────────────────────────────

const items = ref<PricingItem[]>([]);
const isLoading = ref(false);
const error = ref("");
const searchQuery = ref("");
const viewMode = ref<ViewMode>("list");

// ─── Sort ─────────────────────────────────────────────────────────────────────

type SortCol = "name" | "price" | "youpin" | "rate";
type SortDir = "asc" | "desc";

const sortCol = ref<SortCol>("price");
const sortDir = ref<SortDir>("desc");

function toggleSort(col: SortCol) {
    if (sortCol.value === col) {
        sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
    } else {
        sortCol.value = col;
        sortDir.value = "desc";
    }
}

function sortIcon(col: SortCol) {
    if (sortCol.value !== col) return "i-lucide-arrow-up-down";
    return sortDir.value === "asc"
        ? "i-lucide-arrow-up"
        : "i-lucide-arrow-down";
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function centsToVnd(cents: number): string {
    if (!rateStore.rate) return "—";
    const vnd = Math.round(((cents / 100) * rateStore.rate) / 1000) * 1000;
    return `${vnd.toLocaleString("vi-VN")} ₫`;
}

function offerToVnd(cents: number): string {
    return centsToVnd(cents * 0.985);
}

function rmbRate(item: PricingItem): string {
    if (!item.youpinPrice || !item.price) return "—";
    const rate = ((item.price * 0.985) / item.youpinPrice) * rmbVndRate.value;
    return Math.round(rate).toLocaleString("vi-VN");
}

function rmbRateValue(item: PricingItem): number {
    if (!item.youpinPrice || !item.price) return 0;
    return ((item.price * 0.985) / item.youpinPrice) * rmbVndRate.value;
}

// ─── Filtered + sorted items ──────────────────────────────────────────────────

const filteredItems = computed<PricingItem[]>(() => {
    let list = items.value.filter(
        (i) => i.price > 0 && i.youpinPrice <= 2500000,
    );
    if (searchQuery.value.trim()) {
        const q = searchQuery.value.toLowerCase();
        list = list.filter((i) => i.name.toLowerCase().includes(q));
    }
    const dir = sortDir.value === "asc" ? 1 : -1;
    switch (sortCol.value) {
        case "name":
            list.sort((a, b) => dir * a.name.localeCompare(b.name));
            break;
        case "price":
            list.sort((a, b) => dir * (a.price - b.price));
            break;
        case "youpin":
            list.sort((a, b) => dir * (a.youpinPrice - b.youpinPrice));
            break;
        case "rate":
            list.sort((a, b) => dir * (rmbRateValue(a) - rmbRateValue(b)));
            break;
    }
    return list;
});

// ─── Pagination ───────────────────────────────────────────────────────────────

const PAGE_SIZE = 20;
const currentPage = ref(1);

watch([searchQuery, sortCol, sortDir], () => {
    currentPage.value = 1;
});

const totalPages = computed(() =>
    Math.max(1, Math.ceil(filteredItems.value.length / PAGE_SIZE)),
);

const pagedItems = computed<PricingItem[]>(() => {
    const start = (currentPage.value - 1) * PAGE_SIZE;
    return filteredItems.value.slice(start, start + PAGE_SIZE);
});

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function loadPricingList(): Promise<void> {
    isLoading.value = true;
    error.value = "";
    try {
        const data = await $fetch<{ items: PricingItem[] }>(
            "/api/pricing-list",
        );
        items.value = data.items;
    } catch (e: any) {
        error.value =
            e?.data?.statusMessage ?? e?.message ?? "Failed to load price list";
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    rateStore.fetchRate();
    loadPricingList();
});

// ─── CSV export ───────────────────────────────────────────────────────────────

function exportCsv(): void {
    const rows = [
        ["Name", "Offer (VND)", "Youpin (VND)", "Rate"],
        ...filteredItems.value.map((i) => [
            i.name,
            rateStore.rate
                ? String(
                      Math.round(
                          (((i.price * 0.985) / 100) * rateStore.rate) / 1000,
                      ) * 1000,
                  )
                : "",
            i.youpinPrice && rateStore.rate
                ? String(
                      Math.round(
                          ((i.youpinPrice / 100) * rateStore.rate) / 1000,
                      ) * 1000,
                  )
                : "",
            rmbRate(i),
        ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "price-list.csv";
    a.click();
    URL.revokeObjectURL(url);
}
</script>

<template>
    <div class="flex flex-col h-full overflow-hidden">
        <!-- Static top section -->
        {{ rmbVndRate }}
        <div class="flex-shrink-0 px-8 pt-6 pb-3">
            <!-- Header -->
            <div class="mb-6">
                <h1 class="text-2xl font-bold text-white">
                    {{ t("pricingList.title") }}
                </h1>
                <p class="text-zinc-400 text-sm mt-1">
                    {{ t("pricingList.subtitle") }}
                </p>
            </div>

            <!-- Toolbar (only when loaded) -->
            <template v-if="!isLoading && !error">
                <div class="flex items-center gap-3 mb-4">
                    <UInput
                        v-model="searchQuery"
                        :placeholder="t('pricingList.searchPlaceholder')"
                        icon="i-lucide-search"
                        size="sm"
                        class="flex-1 max-w-sm"
                    />

                    <div
                        class="flex items-center gap-1 border border-zinc-800 rounded-lg p-0.5"
                    >
                        <UButton
                            :variant="viewMode === 'list' ? 'solid' : 'ghost'"
                            color="neutral"
                            size="xs"
                            icon="i-lucide-list"
                            @click="viewMode = 'list'"
                        />
                        <UButton
                            :variant="viewMode === 'grid' ? 'solid' : 'ghost'"
                            color="neutral"
                            size="xs"
                            icon="i-lucide-layout-grid"
                            @click="viewMode = 'grid'"
                        />
                    </div>

                    <UButton
                        variant="ghost"
                        color="neutral"
                        size="sm"
                        icon="i-lucide-download"
                        @click="exportCsv"
                    >
                        {{ t("pricingList.exportCsv") }}
                    </UButton>
                </div>

                <div class="flex items-center gap-2">
                    <span class="text-zinc-500 text-xs">
                        {{
                            t("pricingList.results", {
                                count: filteredItems.length,
                            })
                        }}
                    </span>
                    <UBadge color="neutral" variant="soft" size="xs">
                        {{ t("pricingList.cached") }}
                    </UBadge>
                </div>
            </template>
        </div>

        <!-- Content area (no outer scroll) -->
        <div class="flex-1 overflow-hidden px-8 pb-6">
            <!-- Loading -->
            <div
                v-if="isLoading"
                class="flex items-center gap-3 text-zinc-400 text-sm py-12 justify-center"
            >
                <UIcon name="i-lucide-loader" class="w-4 h-4 animate-spin" />
                {{ t("pricingList.loading") }}
            </div>

            <!-- Error -->
            <UAlert
                v-else-if="error"
                color="error"
                variant="soft"
                icon="i-lucide-alert-circle"
                :title="error"
            />

            <!-- ── List view ──────────────────────────────────────────────── -->
            <div
                v-else-if="viewMode === 'list'"
                class="h-full rounded-xl border border-zinc-800 overflow-hidden flex flex-col"
            >
                <div class="overflow-y-auto flex-1">
                    <table class="w-full text-sm">
                        <thead class="sticky top-0 bg-zinc-900 z-10">
                            <tr class="border-b border-zinc-800">
                                <th class="w-14 px-2 py-3" />
                                <th
                                    class="px-4 py-3 text-left cursor-pointer select-none group"
                                    @click="toggleSort('name')"
                                >
                                    <span
                                        class="flex items-center gap-1 text-xs font-medium uppercase tracking-wider"
                                        :class="
                                            sortCol === 'name'
                                                ? 'text-white'
                                                : 'text-zinc-500 group-hover:text-zinc-300'
                                        "
                                    >
                                        {{ t("table.item") }}
                                        <UIcon
                                            :name="sortIcon('name')"
                                            class="w-3 h-3 flex-shrink-0"
                                        />
                                    </span>
                                </th>
                                <th
                                    class="px-4 py-3 text-right cursor-pointer select-none group"
                                    @click="toggleSort('price')"
                                >
                                    <span
                                        class="flex items-center justify-end gap-1 text-xs font-medium uppercase tracking-wider"
                                        :class="
                                            sortCol === 'price'
                                                ? 'text-white'
                                                : 'text-zinc-500 group-hover:text-zinc-300'
                                        "
                                    >
                                        {{ t("pricingList.colOffer") }}
                                        <UIcon
                                            :name="sortIcon('price')"
                                            class="w-3 h-3 flex-shrink-0"
                                        />
                                    </span>
                                </th>
                                <th
                                    class="px-4 py-3 text-right cursor-pointer select-none group"
                                    @click="toggleSort('youpin')"
                                >
                                    <span
                                        class="flex items-center justify-end gap-1 text-xs font-medium uppercase tracking-wider"
                                        :class="
                                            sortCol === 'youpin'
                                                ? 'text-white'
                                                : 'text-zinc-500 group-hover:text-zinc-300'
                                        "
                                    >
                                        {{ t("pricingList.colYoupin") }}
                                        <UIcon
                                            :name="sortIcon('youpin')"
                                            class="w-3 h-3 flex-shrink-0"
                                        />
                                    </span>
                                </th>
                                <th
                                    class="px-4 py-3 text-right cursor-pointer select-none group"
                                    @click="toggleSort('rate')"
                                >
                                    <span
                                        class="flex items-center justify-end gap-1 text-xs font-medium uppercase tracking-wider"
                                        :class="
                                            sortCol === 'rate'
                                                ? 'text-white'
                                                : 'text-zinc-500 group-hover:text-zinc-300'
                                        "
                                    >
                                        {{ t("pricingList.colRate") }}
                                        <UIcon
                                            :name="sortIcon('rate')"
                                            class="w-3 h-3 flex-shrink-0"
                                        />
                                    </span>
                                </th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-zinc-800/60">
                            <tr
                                v-for="item in pagedItems"
                                :key="item.name"
                                class="hover:bg-zinc-900/30"
                            >
                                <td class="w-14 px-2 py-3">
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
                                    <span class="text-white font-medium">{{
                                        item.name
                                    }}</span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <span
                                        :class="
                                            item.price > 0
                                                ? 'text-green-400 font-semibold'
                                                : 'text-zinc-600'
                                        "
                                    >
                                        {{
                                            item.price > 0
                                                ? offerToVnd(item.price)
                                                : "—"
                                        }}
                                    </span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <span class="text-zinc-400">
                                        {{
                                            item.youpinPrice > 0
                                                ? centsToVnd(item.youpinPrice)
                                                : "—"
                                        }}
                                    </span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <span
                                        class="text-zinc-300 font-mono text-xs"
                                    >
                                        {{ rmbRate(item) }}
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <div
                        v-if="filteredItems.length === 0"
                        class="py-12 text-center text-zinc-500 text-sm"
                    >
                        {{ t("pricingList.noResults") }}
                    </div>
                </div>

                <!-- Pagination -->
                <div
                    v-if="totalPages > 1"
                    class="flex-shrink-0 flex items-center justify-center gap-2 py-3 border-t border-zinc-800"
                >
                    <UButton
                        variant="ghost"
                        color="neutral"
                        size="sm"
                        icon="i-lucide-chevron-left"
                        :disabled="currentPage === 1"
                        @click="currentPage--"
                    />
                    <span class="text-zinc-400 text-sm tabular-nums">
                        {{ currentPage }} / {{ totalPages }}
                    </span>
                    <UButton
                        variant="ghost"
                        color="neutral"
                        size="sm"
                        icon="i-lucide-chevron-right"
                        :disabled="currentPage === totalPages"
                        @click="currentPage++"
                    />
                </div>
            </div>

            <!-- ── Grid view ──────────────────────────────────────────────── -->
            <div
                v-else
                class="h-full overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 content-start"
            >
                <div
                    v-for="item in pagedItems"
                    :key="item.name"
                    class="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3"
                >
                    <img
                        v-if="item.iconUrl"
                        :src="item.iconUrl"
                        :alt="item.name"
                        class="w-full h-16 object-contain mb-2"
                    />
                    <div v-else class="w-full h-16 rounded bg-zinc-800 mb-2" />
                    <p class="text-white text-xs font-medium truncate mb-1">
                        {{ item.name }}
                    </p>
                    <p
                        :class="
                            item.price > 0
                                ? 'text-green-400 text-sm font-semibold'
                                : 'text-zinc-600 text-sm'
                        "
                    >
                        {{ item.price > 0 ? offerToVnd(item.price) : "—" }}
                    </p>
                    <p class="text-zinc-500 text-xs">
                        {{
                            item.youpinPrice > 0
                                ? centsToVnd(item.youpinPrice)
                                : "—"
                        }}
                    </p>
                    <p class="text-zinc-400 font-mono text-xs mt-0.5">
                        {{ rmbRate(item) }}
                    </p>
                </div>

                <div
                    v-if="filteredItems.length === 0"
                    class="col-span-full py-12 text-center text-zinc-500 text-sm"
                >
                    {{ t("pricingList.noResults") }}
                </div>
            </div>
        </div>
    </div>
</template>
