/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Omnibar CSS variables", () => {
    const scssPath = resolve(__dirname, "_omnibar.scss");
    const scss = readFileSync(scssPath, "utf8");

    it("uses --bp-* color and shadow tokens with Sass fallbacks", () => {
        expect(scss).toContain("var(--bp-palette-white, #{$white})");
        expect(scss).toContain("var(--bp-surface-shadow-4, #{$pt-elevation-shadow-4})");
        expect(scss).toContain("var(--bp-surface-divider-color, #{$pt-divider-black})");
        expect(scss).toContain("var(--bp-palette-dark-gray-3, #{$dark-gray3})");
        expect(scss).toContain("var(--bp-surface-shadow-4, #{$pt-dark-elevation-shadow-4})");
        expect(scss).toContain("color-mix(in srgb, var(--bp-palette-black, #{$black}) 20%, transparent)");
    });
});
