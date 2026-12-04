/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import { mergeThemes } from "./mergeThemes";

describe("mergeThemes", () => {
    it("replaces top-level fields the child sets and keeps the rest", () => {
        expect(
            mergeThemes({ borderRadius: "4px", fontFamily: "Arial", version: 1 }, { borderRadius: "8px", version: 1 }),
        ).toEqual({ borderRadius: "8px", fontFamily: "Arial", version: 1 });
    });

    it("merges color groups field by field", () => {
        const parent = {
            colors: {
                primary: { background: { rest: { dark: "navy", light: "blue" } } },
                text: { muted: { dark: "silver", light: "black" } },
            },
            version: 1,
        } as const;
        const child = {
            colors: { primary: { background: { hover: { dark: "teal", light: "aqua" } } } },
            version: 1,
        } as const;
        expect(mergeThemes(parent, child)).toEqual({
            colors: {
                primary: {
                    background: { hover: { dark: "teal", light: "aqua" }, rest: { dark: "navy", light: "blue" } },
                },
                text: { muted: { dark: "silver", light: "black" } },
            },
            version: 1,
        });
    });

    it("replaces a light and dark color pair whole", () => {
        const merged = mergeThemes(
            { colors: { primary: { foreground: { dark: "black", light: "white" } } }, version: 1 },
            { colors: { primary: { foreground: { dark: "gray", light: "gray" } } }, version: 1 },
        );
        expect(merged.colors?.primary?.foreground).toEqual({ dark: "gray", light: "gray" });
    });

    it("keeps parent fields the child leaves undefined", () => {
        expect(mergeThemes({ borderRadius: "4px", version: 1 }, { borderRadius: undefined, version: 1 })).toEqual({
            borderRadius: "4px",
            version: 1,
        });
    });
});
