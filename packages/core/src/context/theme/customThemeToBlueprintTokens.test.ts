/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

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

    const backgrounds = {
        app: { dark: "#101010", light: "#fafafa" },
        container: { dark: "#202020", light: "#ffffff" },
        panel: { dark: "#303030", light: "#f0f0f0" },
    };

    it.each([
        ["light", "#ffffff"],
        ["dark", "#202020"],
    ] as const)("adds only a single supplied background to an existing theme in %s mode", (mode, container) => {
        expect(
            customThemeToBlueprintTokens(
                { ...theme, colors: { ...theme.colors, background: { container: backgrounds.container } } },
                mode,
            ),
        ).toEqual({
            ...customThemeToBlueprintTokens(theme, mode),
            "--bp-surface-container-background-color": container,
        });
    });

    it.each([
        ["light", "#fafafa", "#ffffff", "#f0f0f0"],
        ["dark", "#101010", "#202020", "#303030"],
    ] as const)("maps the %s value of each background", (mode, app, container, panel) => {
        expect(customThemeToBlueprintTokens({ colors: { background: backgrounds }, version: 1 }, mode)).toEqual({
            "--bp-surface-app-background-color": app,
            "--bp-surface-container-background-color": container,
            "--bp-surface-panel-background-color": panel,
        });
    });

    it.each([
        ["light", "#0070f7", "#28a948"],
        ["dark", "#3d8bff", "#4cc46a"],
    ] as const)("sets one chart position per palette entry in %s mode", (mode, blue, green) => {
        const chartTheme: ThemeAPI = {
            colors: {
                chart: {
                    categorical: [
                        { dark: "#3d8bff", light: "#0070f7" },
                        { dark: "#4cc46a", light: "#28a948" },
                    ],
                },
            },
            version: 1,
        };
        expect(customThemeToBlueprintTokens(chartTheme, mode)).toEqual({
            "--bp-chart-categorical-1": blue,
            "--bp-chart-categorical-2": green,
        });
    });

    it("sets all eleven chart positions in order from a full palette", () => {
        const palette = Array.from({ length: 11 }, (_, index) => `#0000${(index + 1).toString(16).padStart(2, "0")}`);
        const chartTheme: ThemeAPI = {
            colors: { chart: { categorical: palette.map(color => ({ dark: color, light: color })) } },
            version: 1,
        };
        expect(customThemeToBlueprintTokens(chartTheme, "light")).toEqual(
            Object.fromEntries(palette.map((color, index) => [`--bp-chart-categorical-${index + 1}`, color])),
        );
    });

    it("emits no chart tokens for an empty palette", () => {
        expect(customThemeToBlueprintTokens({ colors: { chart: { categorical: [] } }, version: 1 }, "light")).toEqual(
            {},
        );
    });

    it("ignores fields that have no token", () => {
        const themeWithFutureFields = {
            colors: { futureIntent: { foreground: { dark: "red", light: "red" } }, primary: { futureField: "red" } },
            futureField: "red",
            version: 1,
        } as ThemeAPI;
        expect(customThemeToBlueprintTokens(themeWithFutureFields, "light")).toEqual({});
    });

    const focusColor = "color-mix(in srgb, var(--bp-typography-color-primary-rest) 75.2%, transparent)";

    it.each([
        ["light", "#d036a3"],
        ["dark", "#ff9f43"],
    ] as const)("derives the focus color from the local primary text rest token in %s mode", (mode, primaryText) => {
        const primaryTheme: ThemeAPI = {
            colors: { primary: { text: { rest: { dark: "#ff9f43", light: "#d036a3" } } } },
            version: 1,
        };
        expect(customThemeToBlueprintTokens(primaryTheme, mode)).toEqual({
            "--bp-emphasis-focus-color": focusColor,
            "--bp-typography-color-primary-rest": primaryText,
        });
    });

    it("emits no focus color when the primary text rest color is omitted", () => {
        const primaryTheme: ThemeAPI = {
            colors: {
                primary: {
                    background: { rest: { dark: "navy", light: "blue" } },
                    text: { hover: { dark: "navy", light: "blue" } },
                },
            },
            version: 1,
        };
        expect(customThemeToBlueprintTokens(primaryTheme, "light")).not.toHaveProperty("--bp-emphasis-focus-color");
    });

    it.each(["base", "themes/dark"])("matches the focus derivation in the %s emphasis token source", source => {
        const tokens = JSON.parse(
            readFileSync(join("src/design-tokens/tokens", source, "emphasis.tokens.json"), "utf8"),
        );
        const focus = tokens.emphasis["focus-color"];
        expect(focus.$value).toBe("{typography.color-primary.rest}");
        expect(focusColor).toContain(` ${focus.$extensions["com.blueprint.derive"].alpha * 100}%`);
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
});
