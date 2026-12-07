/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import type { ThemeAPI } from "../../theme";

import {
    customThemeToBlueprintLightDarkTokens,
    customThemeToBlueprintTokens,
    hasThemeColorOverrides,
} from "./customThemeToBlueprintTokens";

describe("customThemeToBlueprintTokens", () => {
    const theme: ThemeAPI = {
        borderRadius: "8px",
        colors: {
            default: { text: { disabled: { dark: "gray", light: "gray" } } },
            primary: {
                background: { hover: { dark: "navy", light: "blue" } },
                foreground: { dark: "black", light: "white" },
            },
            text: { muted: { dark: "silver", light: "black" } },
        },
        fontFamily: "Arial",
        version: 1,
    };

    it("returns no tokens for a theme without values", () => {
        expect(customThemeToBlueprintTokens({ version: 1 }, "light")).toEqual({});
    });

    it("maps top-level fields and the light value of each color", () => {
        expect(customThemeToBlueprintTokens(theme, "light")).toEqual({
            "--bp-intent-primary-foreground": "white",
            "--bp-intent-primary-hover": "blue",
            "--bp-surface-border-radius": "8px",
            "--bp-typography-color-default-disabled": "gray",
            "--bp-typography-color-muted": "black",
            "--bp-typography-family-default": "Arial",
        });
    });

    it("maps the dark value of each color in dark mode", () => {
        expect(customThemeToBlueprintTokens(theme, "dark")).toEqual({
            "--bp-intent-primary-foreground": "black",
            "--bp-intent-primary-hover": "navy",
            "--bp-surface-border-radius": "8px",
            "--bp-typography-color-default-disabled": "gray",
            "--bp-typography-color-muted": "silver",
            "--bp-typography-family-default": "Arial",
        });
    });

    it("ignores fields that have no token", () => {
        const themeWithFutureFields = {
            colors: { futureIntent: { foreground: { dark: "red", light: "red" } }, primary: { futureField: "red" } },
            futureField: "red",
            version: 1,
        } as ThemeAPI;
        expect(customThemeToBlueprintTokens(themeWithFutureFields, "light")).toEqual({});
    });

    it("copies the warning rest background to the warning button token", () => {
        const warningTheme: ThemeAPI = {
            colors: { warning: { background: { rest: { dark: "gold", light: "orange" } } } },
            version: 1,
        };
        expect(customThemeToBlueprintTokens(warningTheme, "dark")).toEqual({
            "--bp-intent-warning-rest": "gold",
            "--bp6-button-warning-rest": "gold",
        });
    });

    it("pairs theme colors while keeping the warning button token mode-specific", () => {
        const pairedTheme: ThemeAPI = {
            colors: {
                primary: { text: { rest: { dark: "navy", light: "blue" } } },
                warning: { background: { rest: { dark: "gold", light: "orange" } } },
            },
            version: 1,
        };
        expect(customThemeToBlueprintLightDarkTokens(pairedTheme, "dark", true)).toEqual({
            "--bp-intent-warning-rest": "light-dark(orange, gold)",
            "--bp-typography-color-primary-rest": "light-dark(blue, navy)",
            "--bp6-button-warning-rest": "gold",
        });
        expect(customThemeToBlueprintLightDarkTokens(pairedTheme, "dark", false)).toEqual({
            "--bp-intent-warning-rest": "gold",
            "--bp-typography-color-primary-rest": "navy",
            "--bp6-button-warning-rest": "gold",
        });
    });

    it("detects mapped color overrides", () => {
        expect(hasThemeColorOverrides({ borderRadius: "8px", version: 1 })).toBe(false);
        expect(hasThemeColorOverrides({ colors: { primary: {} }, version: 1 })).toBe(false);
        expect(
            hasThemeColorOverrides({
                colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } },
                version: 1,
            }),
        ).toBe(true);
    });
});
