/**
 * The header over a shelf leads back up the shop.
 *
 * A theme draws the page's crumb trail in its header from the trail the page
 * hands it. The shelf handed none, so a section two levels down read
 * "Home / Keys": no way to the shop and none to the section it sits in. The
 * product page already handed the shop; it now hands the product's shelf too.
 */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { createTranslator } from "next-intl";
import fs from "node:fs";
import path from "node:path";
import { arrangedPageStub, serverTree } from "../../stubs/server-tree";

const MANIFEST = JSON.parse(fs.readFileSync(path.join(process.cwd(), "module-sources/store/module.json"), "utf8"));
const MESSAGES = MANIFEST.translations.en;

vi.mock("next-intl/server", () => ({
    getLocale: async () => "en",
    getTranslations: async (namespace: string) => createTranslator({ locale: "en", messages: MESSAGES, namespace }),
}));

vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); } }));

vi.mock("@/core/sdk/navigation", () => ({
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

vi.mock("@/core/sdk/layout", () => ({ Slot: () => null }));
vi.mock("@/core/sdk/page", () => ({ ArrangedPage: arrangedPageStub("store", MANIFEST) }));
vi.mock("@/core/sdk/server", async () => ({
    ...(await vi.importActual<typeof import("@/core/lib/content-translations")>("@/core/lib/content-translations")),
    moduleSettings: async () => ({ lowStockAt: 0 }),
    prisma: { storeSale: { findMany: async () => [] } },
}));
vi.mock("@/modules/store/components/FeaturedProduct", () => ({ FeaturedProduct: () => null }));
vi.mock("@/core/sdk/ui", () => ({ Pagination: () => null, RichContent: () => null }));
vi.mock("@/modules/store/components/StoreControls", () => ({ StoreSearch: () => null, StoreSort: () => null }));
vi.mock("@/modules/store/components/ProductCard", () => ({ ProductCard: () => null }));
vi.mock("@/modules/store/components/StoreSaleBanner", () => ({ StoreSaleBanner: () => null }));

const KEYS = { id: "c2", name: "Keys", slug: "trappvp-keys", image: null, description: null, layout: "grid", parentId: "c1", children: [] };
const TRAPPVP = { id: "c1", name: "TrapPvP", slug: "trappvp", image: null, description: null, layout: "grid", parentId: null, children: [KEYS] };

vi.mock("@/modules/store/lib/read-store", () => ({
    STORE_SORTS: ["newest", "price_asc", "price_desc", "popular"],
    readStoreProducts: async () => ({ products: [], lowStockAt: 0, page: 1, pages: 1, total: 0 }),
    readStoreCategories: async () => [TRAPPVP, KEYS],
}));

const StorePage = (await import("@/modules/store/pages/public/page")).default;

function trail(): Array<[string | null, string | null]> {
    return [...document.querySelectorAll("[data-frame-trail] a")].map((a) => [a.textContent, a.getAttribute("href")]);
}

describe("the header over a shelf leads back up the shop", () => {
    it("names the shop and the section a shelf sits in", async () => {
        render(await serverTree(StorePage({ searchParams: Promise.resolve({ category: "trappvp-keys" }) })));
        expect(trail()).toEqual([
            [MESSAGES.store.title, "/store"],
            ["TrapPvP", "/store?category=trappvp"],
        ]);
    });

    it("names the shop over a top-level section", async () => {
        render(await serverTree(StorePage({ searchParams: Promise.resolve({ category: "trappvp" }) })));
        expect(trail()).toEqual([[MESSAGES.store.title, "/store"]]);
    });

    it("names the shop over a search", async () => {
        render(await serverTree(StorePage({ searchParams: Promise.resolve({ q: "key" }) })));
        expect(trail()).toEqual([[MESSAGES.store.title, "/store"]]);
    });
});
