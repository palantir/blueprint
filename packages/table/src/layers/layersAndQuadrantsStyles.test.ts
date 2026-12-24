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

describe("Table layers and quadrants CSS variables", () => {
    const layersScss = readFileSync(resolve(__dirname, "_layers.scss"), "utf8");
    const quadrantsScss = readFileSync(resolve(__dirname, "../quadrants/_quadrants.scss"), "utf8");

    it("migrates _layers.scss region colors to --bp-* tokens with Sass fallbacks", () => {
        expect(layersScss).toContain("$region-default-color: var(--bp-palette-gray-3, #{$gray3}) !default;");
        expect(layersScss).toContain("color-mix(in srgb, $region-default-color 10%, transparent)");
    });

    it("migrates _quadrants.scss colors to --bp-* tokens with Sass fallbacks", () => {
        expect(quadrantsScss).toContain("color-mix(in srgb, var(--bp-palette-black, #{$black}) 15%, transparent)");
        expect(quadrantsScss).not.toContain("rgba(0, 0, 0, 15%)");
        expect(quadrantsScss).toContain("background: var(--bp-palette-white, #{$white});");
    });
});
