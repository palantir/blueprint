/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import type { ThemeAPI, ThemeButton } from "../../theme";

import { customThemeToBlueprintTokens } from "./customThemeToBlueprintTokens";
import { DEFAULT_SHADOW_LEVELS } from "./themeShadowTokens";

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

    it.each([
        ["light", "#0057b8"],
        ["dark", "#7fb2ff"],
    ] as const)("maps the %s link color", (mode, link) => {
        const linkTheme: ThemeAPI = { colors: { text: { link: { dark: "#7fb2ff", light: "#0057b8" } } }, version: 1 };
        expect(customThemeToBlueprintTokens(linkTheme, mode)).toEqual({
            "--bp-typography-color-link": link,
            "--bp-typography-color-link-code": link,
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

    describe("shadow", () => {
        const shadowTokens = (shadow: ThemeAPI["shadow"], mode: "light" | "dark") =>
            customThemeToBlueprintTokens({ shadow, version: 1 }, mode);
        const mix = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
        const black = (percent: number) => mix("#000000", percent);

        it.each([{}, { opacity: 1, size: 1 }, { levels: {} }])("keeps every default for %j", shadow => {
            expect(shadowTokens(shadow, "light")).toEqual({});
            expect(shadowTokens(shadow, "dark")).toEqual({});
        });

        it.each([
            [
                "light",
                {
                    "--bp-button-shadow-hover": `0px 1.2px 2.4px 0px ${mix("#111418", 10)}`,
                    "--bp-surface-shadow-2xs": `0px 0px 6px 0px ${black(1)}`,
                    "--bp-surface-shadow-lg": `0px 24px 30px -6px ${black(5)}, 0px 12px 18px -3.6px ${black(5)}`,
                    "--bp-surface-shadow-md": `0px 4.8px 7.2px -4.8px ${black(5)}, 0px 12px 18px -3.6px ${black(5)}`,
                    "--bp-surface-shadow-sm": `0px 1.2px 3.6px 0px ${black(5)}, 0px 1.2px 2.4px -1.2px ${black(5)}`,
                    "--bp-surface-shadow-xl": `0px 30px 60px -14.4px ${black(15)}`,
                    "--bp-surface-shadow-xs": `0px 1.2px 2.4px 0px ${mix("#111418", 5)}`,
                },
            ],
            [
                "dark",
                {
                    "--bp-button-shadow-hover": `0px 1.2px 2.4px 0px ${mix("#111418", 20)}`,
                    "--bp-surface-shadow-2xs": `0px 0px 12px 0px ${black(10)}`,
                    "--bp-surface-shadow-lg": `0px 24px 30px -6px ${black(15)}, 0px 12px 36px -6px ${black(15)}`,
                    "--bp-surface-shadow-md": `0px 4.8px 7.2px -4.8px ${black(25)}, 0px 12px 36px -6px ${black(25)}`,
                    "--bp-surface-shadow-sm": `0px 1.2px 12px 0px ${black(10)}, 0px 1.2px 12px -1.2px ${black(10)}`,
                    "--bp-surface-shadow-xl": `0px 30px 72px -14.4px ${black(42.5)}`,
                    "--bp-surface-shadow-xs": `0px 1.2px 2.4px 0px ${mix("#111418", 10)}`,
                },
            ],
        ] as const)(
            "scales each default %s level and the button hover shadow by opacity and size",
            (mode, expected) => {
                expect(shadowTokens({ opacity: 0.5, size: 1.2 }, mode)).toEqual(expected);
            },
        );

        it.each([
            ["light", 10, 20],
            ["dark", 20, 40],
        ] as const)("derives the %s button hover shadow from xs at double opacity", (mode, rest, hover) => {
            const tokens = shadowTokens({ color: { dark: "#111418", light: "#111418" } }, mode);
            expect(tokens["--bp-surface-shadow-xs"]).toBe(`0px 1px 2px 0px ${mix("#111418", rest)}`);
            expect(tokens["--bp-button-shadow-hover"]).toBe(`0px 1px 2px 0px ${mix("#111418", hover)}`);
        });

        it("repeats an xs override for the button hover shadow", () => {
            const tokens = shadowTokens(
                { levels: { xs: { dark: "0 1px 1px black", light: "0 1px 1px gray" } } },
                "light",
            );
            expect(tokens).toEqual({
                "--bp-button-shadow-hover": "0 1px 1px gray, 0 1px 1px gray",
                "--bp-surface-shadow-xs": "0 1px 1px gray",
            });
        });

        it.each([
            ["light", "#0000ff", 2],
            ["dark", "#ffff00", 20],
        ] as const)("replaces the color of every %s layer", (mode, color, percent) => {
            const tokens = shadowTokens({ color: { dark: "#ffff00", light: "#0000ff" } }, mode);
            expect(Object.keys(tokens)).toHaveLength(7);
            expect(tokens["--bp-surface-shadow-2xs"]).toBe(
                `0px 0px ${mode === "light" ? 5 : 10}px 0px ${mix(color, percent)}`,
            );
            Object.values(tokens).forEach(value => expect(value).not.toMatch(/#000000|#111418/));
        });

        it("caps a scaled opacity at fully opaque", () => {
            const tokens = shadowTokens({ opacity: 3 }, "dark");
            expect(tokens["--bp-surface-shadow-xl"]).toBe(`0px 25px 60px -12px ${black(100)}`);
            expect(tokens["--bp-button-shadow-hover"]).toBe(`0px 1px 2px 0px ${mix("#111418", 100)}`);
        });

        it("expresses an exact theme with level overrides, setting nothing else", () => {
            const card = "0 2px 2px #0000000a";
            const menu = "0 1px 1px #00000005, 0 4px 8px -4px #0000000a, 0 16px 24px -8px #0000000f";
            const modal = "0 1px 1px #00000005, 0 8px 16px -4px #0000000a, 0 24px 32px -8px #0000000f";
            const shadow = {
                levels: {
                    lg: { dark: `${modal}, dark`, light: modal },
                    md: { dark: `${menu}, dark`, light: menu },
                    sm: { dark: `${card}, dark`, light: card },
                },
            };
            expect(shadowTokens(shadow, "light")).toEqual({
                "--bp-surface-shadow-lg": modal,
                "--bp-surface-shadow-md": menu,
                "--bp-surface-shadow-sm": card,
            });
            expect(shadowTokens(shadow, "dark")).toEqual({
                "--bp-surface-shadow-lg": `${modal}, dark`,
                "--bp-surface-shadow-md": `${menu}, dark`,
                "--bp-surface-shadow-sm": `${card}, dark`,
            });
        });

        it("prefers a level override over the scaled default", () => {
            const tokens = shadowTokens(
                { levels: { md: { dark: "m-dark", light: "m-light" } }, opacity: 0.5 },
                "light",
            );
            expect(tokens["--bp-surface-shadow-md"]).toBe("m-light");
            expect(tokens["--bp-surface-shadow-xl"]).toBe(`0px 25px 50px -12px ${black(15)}`);
        });

        it("layers shadow tokens with the other theme fields", () => {
            expect(customThemeToBlueprintTokens({ ...theme, shadow: { opacity: 0 } }, "light")).toEqual({
                ...customThemeToBlueprintTokens(theme, "light"),
                ...shadowTokens({ opacity: 0 }, "light"),
            });
        });

        it.each([
            ["base", "light"],
            ["themes/dark", "dark"],
        ] as const)("scales the same default levels that the %s surface token source declares", (source, mode) => {
            const tokens = JSON.parse(
                readFileSync(join("src/design-tokens/tokens", source, "surface.tokens.json"), "utf8"),
            );
            const hex = (components: number[]) =>
                `#${components
                    .map(component =>
                        Math.round(component * 255)
                            .toString(16)
                            .padStart(2, "0"),
                    )
                    .join("")}`;
            expect(Object.keys(DEFAULT_SHADOW_LEVELS).sort()).toEqual(["2xs", "lg", "md", "sm", "xl", "xs"]);
            for (const [level, defaults] of Object.entries(DEFAULT_SHADOW_LEVELS)) {
                const layers = tokens.surface.shadow[level].$value.map((layer: any) => ({
                    alpha: layer.color.alpha,
                    blur: layer.blur.value,
                    color: hex(layer.color.components),
                    spread: layer.spread.value,
                    x: layer.offsetX.value,
                    y: layer.offsetY.value,
                }));
                expect(layers).toEqual(defaults[mode]);
            }
        });
    });

    describe("components.button", () => {
        const buttonTokens = (button: ThemeButton, mode: "light" | "dark", shadow?: ThemeAPI["shadow"]) =>
            customThemeToBlueprintTokens({ components: { button }, shadow, version: 1 }, mode);
        const mix = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
        const noShadow = "0 0 #0000";
        const lightLevels = {
            "2xs": `0px 0px 5px 0px ${mix("#000000", 2)}`,
            lg: `0px 20px 25px -5px ${mix("#000000", 10)}, 0px 10px 15px -3px ${mix("#000000", 10)}`,
            md: `0px 4px 6px -4px ${mix("#000000", 10)}, 0px 10px 15px -3px ${mix("#000000", 10)}`,
            sm: `0px 1px 3px 0px ${mix("#000000", 10)}, 0px 1px 2px -1px ${mix("#000000", 10)}`,
            xl: `0px 25px 50px -12px ${mix("#000000", 30)}`,
            xs: `0px 1px 2px 0px ${mix("#111418", 10)}`,
        };

        it.each([{}, { bordered: true }])("keeps the default rings and shadows for %j", button => {
            expect(buttonTokens(button, "light")).toEqual({});
            expect(buttonTokens(button, "dark")).toEqual({});
        });

        it.each([
            ["2xs", "xs"],
            ["xs", "sm"],
            ["sm", "md"],
            ["md", "lg"],
            ["lg", "xl"],
            ["xl", "xl"],
        ] as const)("rests on %s and hovers on %s", (rest, hover) => {
            expect(buttonTokens({ shadow: rest }, "light")).toEqual({
                "--bp-button-shadow-hover": lightLevels[hover],
                "--bp-button-shadow-hover-dark-intent": lightLevels[hover],
                "--bp-button-shadow-rest": lightLevels[rest],
            });
        });

        it("reads the dark default of the chosen levels in dark mode", () => {
            expect(buttonTokens({ shadow: "sm" }, "dark")).toEqual({
                "--bp-button-shadow-hover": `0px 4px 6px -4px ${mix("#000000", 50)}, 0px 10px 30px -5px ${mix("#000000", 50)}`,
                "--bp-button-shadow-hover-dark-intent": `0px 4px 6px -4px ${mix("#000000", 50)}, 0px 10px 30px -5px ${mix("#000000", 50)}`,
                "--bp-button-shadow-rest": `0px 1px 10px 0px ${mix("#000000", 20)}, 0px 1px 10px -1px ${mix("#000000", 20)}`,
            });
        });

        it("follows level overrides and scaling for the chosen levels", () => {
            const tokens = buttonTokens({ shadow: "sm" }, "light", {
                levels: { sm: { dark: "sm-dark", light: "sm-light" } },
                opacity: 0.5,
            });
            expect(tokens["--bp-button-shadow-rest"]).toBe("sm-light");
            expect(tokens["--bp-button-shadow-hover"]).toBe(
                `0px 4px 6px -4px ${mix("#000000", 5)}, 0px 10px 15px -3px ${mix("#000000", 5)}`,
            );
        });

        it.each(["light", "dark"] as const)("removes the %s drop shadow in every state for none", mode => {
            expect(buttonTokens({ shadow: "none" }, mode, { opacity: 2 })).toMatchObject({
                "--bp-button-shadow-hover": noShadow,
                "--bp-button-shadow-hover-dark-intent": noShadow,
                "--bp-button-shadow-rest": noShadow,
            });
        });

        it.each([
            ["light", "var(--bp-surface-border-color-default)"],
            ["dark", "color-mix(in srgb, var(--bp-surface-border-color-default) 35%, transparent)"],
        ] as const)("drops the intent ring and lightens the default ring in %s mode when unbordered", (mode, color) => {
            expect(buttonTokens({ bordered: false }, mode)).toEqual({
                "--bp-button-intent-ring": noShadow,
                "--bp-button-ring": `inset 0 0 0 var(--bp-surface-border-width) ${color}`,
            });
        });

        it("sets the ring and the drop shadow independently", () => {
            const unbordered = buttonTokens({ bordered: false }, "light");
            const flat = buttonTokens({ shadow: "none" }, "light");
            expect(Object.keys(unbordered).some(token => token.includes("shadow"))).toBe(false);
            expect(Object.keys(flat).some(token => token.includes("ring"))).toBe(false);
            expect(buttonTokens({ bordered: false, shadow: "none" }, "light")).toEqual({ ...unbordered, ...flat });
        });
    });
});
