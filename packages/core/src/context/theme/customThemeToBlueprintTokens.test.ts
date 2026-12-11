/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import type { ThemeAPI } from "../../theme";

import { customThemeToBlueprintTokens } from "./customThemeToBlueprintTokens";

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

    it("maps top-level fields and both values of each color", () => {
        expect(customThemeToBlueprintTokens(theme, "light")).toEqual({
            "--bp-surface-border-radius": "8px",
            "--bp-typography-family-default": "Arial",
            "--bp6-theme-intent-primary-foreground-dark": "black",
            "--bp6-theme-intent-primary-foreground-light": "white",
            "--bp6-theme-intent-primary-hover-dark": "navy",
            "--bp6-theme-intent-primary-hover-light": "blue",
            "--bp6-theme-typography-color-default-disabled-dark": "gray",
            "--bp6-theme-typography-color-default-disabled-light": "gray",
            "--bp6-theme-typography-color-muted-dark": "silver",
            "--bp6-theme-typography-color-muted-light": "black",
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

    it("keeps both warning rest values and the provider-mode button override", () => {
        const warningTheme: ThemeAPI = {
            colors: { warning: { background: { rest: { dark: "gold", light: "orange" } } } },
            version: 1,
        };
        expect(customThemeToBlueprintTokens(warningTheme, "light")).toEqual({
            "--bp6-button-warning-rest": "orange",
            "--bp6-theme-intent-warning-rest-dark": "gold",
            "--bp6-theme-intent-warning-rest-light": "orange",
        });
        expect(customThemeToBlueprintTokens(warningTheme, "dark")["--bp6-button-warning-rest"]).toBe("gold");
    });
});
