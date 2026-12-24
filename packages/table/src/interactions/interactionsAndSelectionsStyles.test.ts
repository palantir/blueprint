/*
 * Copyright 2026 Palantir Technologies, Inc. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Table interactions and selections CSS variables", () => {
    const interactionsScss = readFileSync(resolve(__dirname, "_interactions.scss"), "utf8");
    // Compare declarations regardless of how Prettier wraps long var() fallbacks.
    const normalized = interactionsScss.replace(/\s+/g, " ");

    it("migrates the reorder handle colors to --bp-* tokens with Sass fallbacks", () => {
        expect(normalized).toContain("color: var(--bp-typography-color-default-disabled, #{$pt-text-color-disabled});");
        expect(normalized).toContain("color: var(--bp-typography-color-default-rest, #{$pt-icon-color-hover});");
        expect(normalized).toContain(
            "color: var(--bp-typography-color-default-disabled, #{$pt-dark-text-color-disabled});",
        );
        expect(normalized).toContain("color: var(--bp-typography-color-default-rest, #{$pt-dark-icon-color-hover});");
    });

    it("keeps no bare Sass color variables on the reorder handle", () => {
        expect(normalized).not.toMatch(/color: \$pt-(dark-)?text-color-disabled;/);
        expect(normalized).not.toMatch(/color: \$pt-(dark-)?icon-color-hover;/);
    });

    it("keeps the active reorder handle color on the primary intent token", () => {
        expect(normalized.match(/color: var\(--bp-intent-primary-rest, #\{\$pt-intent-primary\}\);/g)).toHaveLength(2);
    });
});
