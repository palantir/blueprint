/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import { THEME_TOKEN_MAP } from "./themeTokenMap";

describe("THEME_TOKEN_MAP", () => {
    it("maps each theme field to its Blueprint token", () => {
        expect(THEME_TOKEN_MAP).toMatchSnapshot();
    });
});
