/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import { DARK_TOKEN_SELECTOR } from "./darkTokenSelector";

describe("dark token selector", () => {
    it("keeps legacy dark roots while leaving widget attributes inside themed roots alone", () => {
        const tree = document.createElement("div");
        tree.innerHTML = `
            <div data-case="legacy-class" class="bp6-dark"></div>
            <div data-case="legacy-attribute" data-bp-color-scheme="dark"></div>
            <div class="bp6-theme-root" data-bp-color-scheme="light">
                <div data-case="nested-class" class="bp6-dark"></div>
                <div data-case="widget" data-bp-color-scheme="dark"></div>
                <div data-case="nested-dark-root" class="bp6-theme-root" data-bp-color-scheme="dark">
                    <div data-case="nested-dark-class" class="bp6-dark"></div>
                </div>
            </div>
            <div data-case="dark-root" class="bp6-theme-root" data-bp-color-scheme="dark">
                <div data-case="dark-widget" data-bp-color-scheme="dark"></div>
            </div>
        `;

        const matched = Array.from(tree.querySelectorAll<HTMLElement>(DARK_TOKEN_SELECTOR), element =>
            element.getAttribute("data-case"),
        );
        expect(matched.sort()).toEqual(["dark-root", "legacy-attribute", "legacy-class", "nested-dark-root"]);
    });
});
