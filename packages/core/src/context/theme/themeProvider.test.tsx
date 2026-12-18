/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { render, renderHook, screen } from "@testing-library/react";

import { describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import { Classes } from "../../common";
import { Portal } from "../../components/portal/portal";
import type { ThemeAPI } from "../../theme";
import { BlueprintProvider } from "../blueprintProvider";
import { PortalContext } from "../portal/portalProvider";

import { areColorsValid, ThemeProvider, type ThemeProviderProps, type ThemeRepresentations } from "./themeProvider";
import { THEME_TOKEN_MAP } from "./themeTokenMap";
import { useBlueprintThemeClassName, useBlueprintThemeTokens, useBlueprintThemeValue } from "./useBlueprintTheme";

describe("areColorsValid", () => {
    it.each([
        undefined,
        {},
        { primary: {} },
        { primary: { background: {} } },
        { primary: { background: { hover: { dark: "navy", light: "blue" } } } },
        { primary: { foreground: { dark: "white", light: "white" } } },
        { text: { muted: { dark: "silver", light: "black" } } },
        { text: { link: { dark: "#8abbff", light: "#215db0" } } },
        { background: {} },
        { background: { container: { dark: "#202020", light: "#ffffff" }, futureSurface: "red" } },
        { futureIntent: "red", primary: { futureField: "red" } },
    ])("accepts %j", colors => {
        expect(areColorsValid(THEME_TOKEN_MAP.colors, colors)).toBe(true);
    });

    it.each([
        null,
        "red",
        { primary: "red" },
        { primary: { background: "red" } },
        { primary: { background: { hover: "red" } } },
        { primary: { background: { hover: { light: "blue" } } } },
        { primary: { foreground: { dark: 1, light: "white" } } },
        { text: { muted: ["red"] } },
        { text: { link: "blue" } },
        { text: { link: { light: "blue" } } },
        { background: "red" },
        { background: { app: "red" } },
        { background: { panel: { light: "white" } } },
    ])("rejects %j", colors => {
        expect(areColorsValid(THEME_TOKEN_MAP.colors, colors)).toBe(false);
    });
});

describe("ThemeProvider", () => {
    it.each([
        undefined,
        null,
        [],
        "theme",
        {},
        { version: "1" },
        { version: 2 },
        { borderRadius: 8, version: 1 },
        { borderRadius: "SQUARE", version: 1 },
        { borderRadius: "4em", version: 1 },
        { fontFamily: null, version: 1 },
        { fontFamily: ["Arial"], version: 1 },
        { colors: "red", version: 1 },
        { colors: { primary: "red" }, version: 1 },
        { colors: { primary: { foreground: 1 } }, version: 1 },
        { colors: { primary: { foreground: "red" } }, version: 1 },
        { colors: { primary: { foreground: { light: "red" } } }, version: 1 },
        { colors: { danger: { background: { hover: null } } }, version: 1 },
        { colors: { text: { muted: ["red"] } }, version: 1 },
        { colors: { text: { link: "blue" } }, version: 1 },
        { colors: { text: { link: { dark: 1, light: "blue" } } }, version: 1 },
        { colors: { background: { container: "white" } }, version: 1 },
        { colors: { background: { panel: { dark: null, light: "white" } } }, version: 1 },
        { borderRadius: "8px", colors: { warning: { text: "red" } }, version: 1 },
        { colors: { chart: "red" }, version: 1 },
        { colors: { chart: { categorical: { dark: "red", light: "red" } } }, version: 1 },
        { colors: { chart: { categorical: ["red"] } }, version: 1 },
        { colors: { chart: { categorical: [{ light: "red" }] } }, version: 1 },
        { colors: { chart: { categorical: [{ dark: "red", light: "red" }, null] } }, version: 1 },
        { colors: { chart: { categorical: Array(12).fill({ dark: "red", light: "red" }) } }, version: 1 },
        { shadow: "flat", version: 1 },
        { shadow: null, version: 1 },
        { components: "button", version: 1 },
        { components: { button: null }, version: 1 },
        { components: { button: { bordered: "false" } }, version: 1 },
        { components: { button: { shadow: "2xl" } }, version: 1 },
        { components: { button: { shadow: 1 } }, version: 1 },
        { shadow: { color: "#000" }, version: 1 },
        { shadow: { color: { light: "#000" } }, version: 1 },
        { shadow: { opacity: -0.5 }, version: 1 },
        { shadow: { opacity: "0.5" }, version: 1 },
        { shadow: { size: Number.POSITIVE_INFINITY }, version: 1 },
        { shadow: { size: null }, version: 1 },
        { shadow: { levels: "none" }, version: 1 },
        { shadow: { levels: { md: "0 2px 2px black" } }, version: 1 },
        { shadow: { levels: { "2xs": ["0 0 5px black"] } }, version: 1 },
        { shadow: { levels: { xl: { light: "0 2px 2px black" } } }, version: 1 },
    ])("provides no overrides for an invalid representation: %j", representation => {
        const { result } = renderHook(() => ({ theme: useBlueprintThemeValue(), tokens: useBlueprintThemeTokens() }), {
            wrapper: ({ children }) => (
                <ThemeProvider themesByVersion={{ "1": representation }}>{children}</ThemeProvider>
            ),
        });
        expect(result.current).toEqual({ theme: undefined, tokens: undefined });
    });

    it("exposes the selected original theme without stripping future fields", () => {
        const theme = { borderRadius: "8px", futureField: true, version: 1 };
        const { result } = renderHook(() => useBlueprintThemeValue(), {
            wrapper: ({ children }) => <ThemeProvider themesByVersion={{ "1": theme }}>{children}</ThemeProvider>,
        });
        expect(result.current).toBe(theme);
    });

    it("uses a defined direct theme without reading the versioned representation", () => {
        const theme = { borderRadius: "6px", version: 1 } satisfies ThemeAPI;
        const themesByVersion = {
            get "1"() {
                throw new Error("The fallback must not be inspected");
            },
        };
        const { result } = renderHook(() => ({ theme: useBlueprintThemeValue(), tokens: useBlueprintThemeTokens() }), {
            wrapper: ({ children }) => (
                <BlueprintProvider theme={theme} themesByVersion={themesByVersion}>
                    {children}
                </BlueprintProvider>
            ),
        });
        expect(result.current.theme).toBe(theme);
        expect(result.current.tokens).toEqual({ "--bp-surface-border-radius": "6px" });
    });

    it("clears overrides for an invalid direct theme without reading the versioned representation", () => {
        const theme = { borderRadius: "SQUARE", version: 1 } satisfies ThemeAPI;
        const themesByVersion = {
            get "1"() {
                throw new Error("The versioned theme must not be inspected");
            },
        };
        const { result } = renderHook(() => ({ theme: useBlueprintThemeValue(), tokens: useBlueprintThemeTokens() }), {
            wrapper: ({ children }) => (
                <BlueprintProvider theme={theme} themesByVersion={themesByVersion}>
                    {children}
                </BlueprintProvider>
            ),
        });
        expect(result.current).toEqual({ theme: undefined, tokens: undefined });
    });

    it("uses the versioned representation when the direct theme is undefined", () => {
        const versionedTheme = { borderRadius: "8px", version: 1 };
        const { result } = renderHook(() => useBlueprintThemeValue(), {
            wrapper: ({ children }) => (
                <BlueprintProvider theme={undefined} themesByVersion={{ "1": versionedTheme }}>
                    {children}
                </BlueprintProvider>
            ),
        });
        expect(result.current).toBe(versionedTheme);
    });

    it.each([true, false])("accepts isDarkMode=%s without changing current tokens", isDarkMode => {
        const { result } = renderHook(() => useBlueprintThemeTokens(), {
            wrapper: ({ children }) => (
                <ThemeProvider isDarkMode={isDarkMode} theme={{ borderRadius: "8px", version: 1 }}>
                    {children}
                </ThemeProvider>
            ),
        });
        expect(result.current).toEqual({ "--bp-surface-border-radius": "8px" });
    });

    it("exposes v1 tokens without adding a DOM wrapper or inspecting future versions", () => {
        const themes = {
            "1": { borderRadius: "8px", fontFamily: "Arial", futureField: true, version: 1 },
            get "2"() {
                throw new Error("Future schemas must not be inspected");
            },
        };
        function Consumer() {
            const tokens = useBlueprintThemeTokens();
            return <div data-testid="root" style={tokens} />;
        }
        const { container } = render(
            <ThemeProvider themesByVersion={themes}>
                <Consumer />
            </ThemeProvider>,
        );
        const root = screen.getByTestId("root");
        expect(container.firstElementChild).toBe(root);
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
        expect(root.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
    });

    it("updates and clears portal overrides without remounting children or styling the container", () => {
        const mounted = vi.fn();
        const view = (themes?: ThemeRepresentations) => (
            <BlueprintProvider themesByVersion={themes}>
                <Portal onChildrenMount={mounted}>
                    <input aria-label="Portal input" defaultValue="preserved" />
                </Portal>
            </BlueprintProvider>
        );
        const { rerender } = render(view({ "1": { borderRadius: "8px", fontFamily: "Arial", version: 1 } }));
        const input = screen.getByRole("textbox");
        const root = input.parentElement!;
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
        expect(root).toHaveClass(Classes.THEME_ROOT);
        expect(root.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
        expect(document.body.style.getPropertyValue("--bp-surface-border-radius")).toBe("");
        root.style.setProperty("--unrelated", "keep");

        rerender(view({ "1": { borderRadius: "0px", version: 1 } }));
        expect(screen.getByRole("textbox")).toBe(input);
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("0px");
        expect(root.style.getPropertyValue("--bp-typography-family-default")).toBe("");

        for (const themes of [
            { "1": { borderRadius: "SQUARE", version: 1 } },
            { "1": { borderRadius: 8, version: 1 } },
            { "2": { version: 2 } },
            undefined,
        ]) {
            rerender(view(themes));
            expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("");
            expect(root.style.getPropertyValue("--unrelated")).toBe("keep");
        }
        expect(mounted).toHaveBeenCalledOnce();
    });

    it("applies the nearest nested theme to a portal and keeps the outer theme on a sibling portal", () => {
        render(
            <BlueprintProvider theme={{ borderRadius: "8px", fontFamily: "Arial", version: 1 }}>
                <Portal>
                    <span>Outer</span>
                </Portal>
                <ThemeProvider theme={{ borderRadius: "2px", version: 1 }}>
                    <Portal>
                        <span>Inner</span>
                    </Portal>
                </ThemeProvider>
            </BlueprintProvider>,
        );
        const inner = screen.getByText("Inner").parentElement!;
        expect(radiusOf(inner)).toBe("2px");
        expect(inner.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
        expect(radiusOf(screen.getByText("Outer").parentElement!)).toBe("8px");
        expect(radiusOf(document.body)).toBe("");
    });

    it("updates a nested theme's portal overrides in a custom container without remounting children", () => {
        const mounted = vi.fn();
        const portalContainer = document.createElement("div");
        document.body.appendChild(portalContainer);
        const view = (theme?: ThemeAPI, isDarkMode = false) => (
            <BlueprintProvider portalContainer={portalContainer} theme={{ borderRadius: "8px", version: 1 }}>
                <ThemeProvider isDarkMode={isDarkMode} theme={theme}>
                    <Portal onChildrenMount={mounted}>
                        <input aria-label="Portal input" defaultValue="preserved" />
                    </Portal>
                </ThemeProvider>
            </BlueprintProvider>
        );
        const colors = { primary: { background: { hover: { dark: "navy", light: "blue" } } } };
        const { rerender, unmount } = render(view({ borderRadius: "2px", colors, version: 1 }));
        const input = screen.getByRole("textbox");
        const root = input.parentElement!;
        expect(root.parentElement).toBe(portalContainer);
        expect(radiusOf(root)).toBe("2px");
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("blue");
        root.style.setProperty("--unrelated", "keep");

        rerender(view({ borderRadius: "4px", colors, version: 1 }, true));
        expect(screen.getByRole("textbox")).toBe(input);
        expect(radiusOf(root)).toBe("4px");
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("navy");

        rerender(view(undefined));
        expect(screen.getByRole("textbox")).toBe(input);
        expect(radiusOf(root)).toBe("8px");
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("");
        expect(root.style.getPropertyValue("--unrelated")).toBe("keep");
        expect(radiusOf(portalContainer)).toBe("");
        expect(radiusOf(document.body)).toBe("");
        expect(mounted).toHaveBeenCalledOnce();

        unmount();
        portalContainer.remove();
    });

    it("falls back to the outer theme for an invalid nested theme and themes newly opened portals", () => {
        const view = (theme: unknown, isOpen = false) => (
            <BlueprintProvider theme={{ borderRadius: "8px", version: 1 }}>
                <ThemeProvider theme={theme as ThemeAPI}>
                    <Portal>
                        <span>First</span>
                    </Portal>
                    {isOpen && (
                        <Portal>
                            <span>Second</span>
                        </Portal>
                    )}
                </ThemeProvider>
            </BlueprintProvider>
        );
        const { rerender } = render(view({ borderRadius: "SQUARE", version: 1 }));
        expect(radiusOf(screen.getByText("First").parentElement!)).toBe("8px");

        rerender(view({ borderRadius: "2px", version: 1 }, true));
        expect(radiusOf(screen.getByText("First").parentElement!)).toBe("2px");
        expect(radiusOf(screen.getByText("Second").parentElement!)).toBe("2px");
    });

    it("inherits dark mode from the enclosing provider unless the nested provider sets it", () => {
        const colors = { primary: { background: { hover: { dark: "navy", light: "blue" } } } };
        const view = (isDarkMode?: boolean) => (
            <BlueprintProvider isDarkMode={true} theme={{ borderRadius: "8px", version: 1 }}>
                <ThemeProvider isDarkMode={isDarkMode} theme={{ colors, version: 1 }}>
                    <Portal>
                        <span>Inner</span>
                    </Portal>
                </ThemeProvider>
            </BlueprintProvider>
        );
        const { rerender } = render(view());
        const root = screen.getByText("Inner").parentElement!;
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("navy");

        rerender(view(false));
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("blue");
    });

    it("applies a bridged PortalContext theme when no theme provider is present", () => {
        render(
            <PortalContext.Provider value={{ portalTheme: { "--bp-surface-border-radius": "6px" } }}>
                <Portal>
                    <span>Bridged</span>
                </Portal>
            </PortalContext.Provider>,
        );
        expect(radiusOf(screen.getByText("Bridged").parentElement!)).toBe("6px");
    });

    it("accepts and clears a directly authored theme through BlueprintProvider", () => {
        const theme: ThemeAPI = { borderRadius: "4.5px", version: 1 };
        const view = (value?: ThemeAPI) => (
            <BlueprintProvider theme={value}>
                <Portal>
                    <span>Direct theme</span>
                </Portal>
            </BlueprintProvider>
        );
        const { rerender } = render(view(theme));
        const root = screen.getByText("Direct theme").parentElement!;
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("4.5px");
        rerender(view());
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("");
    });

    it.each([
        [
            "direct",
            { theme: { colors: { primary: { text: { rest: { dark: "#ff9f43", light: "#d036a3" } } } }, version: 1 } },
        ],
        [
            "versioned",
            {
                themesByVersion: {
                    "1": { colors: { primary: { text: { rest: { dark: "#ff9f43", light: "#d036a3" } } } }, version: 1 },
                },
            },
        ],
    ] as const)("derives the focus color from a %s primary text override", (_input, props: ThemeProviderProps) => {
        const { result } = renderHook(() => useBlueprintThemeTokens(), {
            wrapper: ({ children }) => <ThemeProvider {...props}>{children}</ThemeProvider>,
        });
        expect(result.current).toEqual({
            "--bp-emphasis-focus-color":
                "color-mix(in srgb, var(--bp-typography-color-primary-rest) 75.2%, transparent)",
            "--bp-typography-color-primary-rest": "#d036a3",
        });
    });

    it("maps nested colors to tokens and updates them when the mode changes", () => {
        const themes = {
            "1": {
                colors: {
                    default: { text: { disabled: { dark: "gray", light: "gray" } } },
                    primary: {
                        background: { hover: { dark: "navy", light: "blue" } },
                        foreground: { dark: "white", light: "white" },
                    },
                    text: { muted: { dark: "silver", light: "black" } },
                    warning: { background: { rest: { dark: "gold", light: "orange" } }, futureField: "ignored" },
                },
                version: 1,
            },
        };
        const { rerender } = render(
            <ThemeProvider isDarkMode={false} themesByVersion={themes}>
                <TokensConsumer />
            </ThemeProvider>,
        );
        const root = screen.getByTestId("root");
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("blue");
        expect(root.style.getPropertyValue("--bp-intent-primary-foreground")).toBe("white");
        expect(root.style.getPropertyValue("--bp-typography-color-default-disabled")).toBe("gray");
        expect(root.style.getPropertyValue("--bp-typography-color-muted")).toBe("black");
        expect(root.style.getPropertyValue("--bp-intent-warning-rest")).toBe("orange");
        expect(root.style.getPropertyValue("--bp6-button-warning-rest")).toBe("orange");

        rerender(
            <ThemeProvider isDarkMode={true} themesByVersion={themes}>
                <TokensConsumer />
            </ThemeProvider>,
        );
        expect(screen.getByTestId("root")).toBe(root);
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("navy");
        expect(root.style.getPropertyValue("--bp-intent-primary-foreground")).toBe("white");
        expect(root.style.getPropertyValue("--bp-typography-color-default-disabled")).toBe("gray");
        expect(root.style.getPropertyValue("--bp-typography-color-muted")).toBe("silver");
        expect(root.style.getPropertyValue("--bp6-button-warning-rest")).toBe("gold");
    });

    it("applies, replaces and clears background overrides for direct and versioned themes in both modes", () => {
        const backgrounds = {
            app: { dark: "#101010", light: "#fafafa" },
            container: { dark: "#202020", light: "#ffffff" },
            panel: { dark: "#303030", light: "#f0f0f0" },
        };
        const existingTheme = { borderRadius: "6px", colors: { text: { muted: { dark: "silver", light: "black" } } } };
        const versionedTheme = {
            ...existingTheme,
            colors: { ...existingTheme.colors, background: backgrounds },
            futureField: true,
            version: 1,
        };
        let props: ThemeProviderProps = { themesByVersion: { "1": versionedTheme } };
        const { result, rerender } = renderHook(
            () => ({ theme: useBlueprintThemeValue(), tokens: useBlueprintThemeTokens() }),
            { wrapper: ({ children }) => <ThemeProvider {...props}>{children}</ThemeProvider> },
        );
        const update = (nextProps: ThemeProviderProps) => {
            props = nextProps;
            rerender();
        };
        expect(result.current.theme).toBe(versionedTheme);
        expect(result.current.tokens).toEqual({
            "--bp-surface-app-background-color": "#fafafa",
            "--bp-surface-border-radius": "6px",
            "--bp-surface-container-background-color": "#ffffff",
            "--bp-surface-panel-background-color": "#f0f0f0",
            "--bp-typography-color-muted": "black",
        });

        update({ isDarkMode: true, themesByVersion: { "1": versionedTheme } });
        expect(result.current.tokens).toEqual({
            "--bp-surface-app-background-color": "#101010",
            "--bp-surface-border-radius": "6px",
            "--bp-surface-container-background-color": "#202020",
            "--bp-surface-panel-background-color": "#303030",
            "--bp-typography-color-muted": "silver",
        });

        const directTheme: ThemeAPI = {
            colors: { background: { panel: { dark: "#404040", light: "#e0e0e0" } } },
            version: 1,
        };
        update({ isDarkMode: true, theme: directTheme, themesByVersion: { "1": versionedTheme } });
        expect(result.current.theme).toBe(directTheme);
        expect(result.current.tokens).toEqual({ "--bp-surface-panel-background-color": "#404040" });

        update({ isDarkMode: false, theme: directTheme, themesByVersion: { "1": versionedTheme } });
        expect(result.current.tokens).toEqual({ "--bp-surface-panel-background-color": "#e0e0e0" });

        update({ isDarkMode: false, theme: { ...existingTheme, version: 1 } });
        expect(result.current.tokens).toEqual({
            "--bp-surface-border-radius": "6px",
            "--bp-typography-color-muted": "black",
        });

        update({});
        expect(result.current).toEqual({ theme: undefined, tokens: undefined });
    });

    it("applies, replaces and clears chart palette colors for direct and versioned themes in both modes", () => {
        const red = { dark: "#ff6b6b", light: "#fc0035" };
        const teal = { dark: "#33c2b4", light: "#00a694" };
        const versionedTheme = { colors: { chart: { categorical: Array(11).fill(red) } }, version: 1 };
        let props: ThemeProviderProps = { themesByVersion: { "1": versionedTheme } };
        const { result, rerender } = renderHook(
            () => ({ theme: useBlueprintThemeValue(), tokens: useBlueprintThemeTokens() }),
            { wrapper: ({ children }) => <ThemeProvider {...props}>{children}</ThemeProvider> },
        );
        const update = (nextProps: ThemeProviderProps) => {
            props = nextProps;
            rerender();
        };
        const chartTokens = (colors: readonly string[]) =>
            Object.fromEntries(colors.map((value, index) => [`--bp-chart-categorical-${index + 1}`, value]));

        expect(result.current.theme).toBe(versionedTheme);
        expect(result.current.tokens).toEqual(chartTokens(Array(11).fill(red.light)));

        update({ isDarkMode: true, themesByVersion: { "1": versionedTheme } });
        expect(result.current.tokens).toEqual(chartTokens(Array(11).fill(red.dark)));

        // A shorter direct palette sets only its own positions; the rest keep their CSS defaults.
        const directTheme: ThemeAPI = { colors: { chart: { categorical: [red, teal] } }, version: 1 };
        update({ isDarkMode: true, theme: directTheme, themesByVersion: { "1": versionedTheme } });
        expect(result.current.theme).toBe(directTheme);
        expect(result.current.tokens).toEqual(chartTokens([red.dark, teal.dark]));

        update({ isDarkMode: false, theme: directTheme });
        expect(result.current.tokens).toEqual(chartTokens([red.light, teal.light]));

        update({ theme: { colors: { chart: { categorical: [] } }, version: 1 } });
        expect(result.current.tokens).toEqual({});

        update({});
        expect(result.current).toEqual({ theme: undefined, tokens: undefined });
    });

    describe("shadow", () => {
        const classNameWith = (theme: ThemeAPI | undefined, nestedTheme?: ThemeAPI) =>
            renderHook(() => useBlueprintThemeClassName(), {
                wrapper: ({ children }) => (
                    <ThemeProvider theme={theme}>
                        {nestedTheme === undefined ? (
                            children
                        ) : (
                            <ThemeProvider theme={nestedTheme}>{children}</ThemeProvider>
                        )}
                    </ThemeProvider>
                ),
            }).result.current;

        it("names only the theme root class without a shadow field", () => {
            expect(classNameWith(undefined)).toBe(Classes.THEME_ROOT);
            expect(classNameWith({ borderRadius: "8px", version: 1 })).toBe(Classes.THEME_ROOT);
            expect(classNameWith({ shadow: { opacity: "high" }, version: 1 } as unknown as ThemeAPI)).toBe(
                Classes.THEME_ROOT,
            );
        });

        it.each([{}, { opacity: 0.5 }])("adds the next class when the theme sets shadow %j", shadow => {
            expect(classNameWith({ shadow, version: 1 }).split(" ")).toEqual([Classes.THEME_ROOT, Classes.NEXT]);
        });

        it.each([{}, { button: {} }, { button: { bordered: false } }, { button: { shadow: "none" as const } }])(
            "adds the next class when the theme sets only components %j",
            components => {
                expect(classNameWith({ components, version: 1 }).split(" ")).toEqual([
                    Classes.THEME_ROOT,
                    Classes.NEXT,
                ]);
            },
        );

        it("ignores unknown component fields", () => {
            const theme = { components: { button: { future: 1 }, tooltip: {} }, version: 1 } as unknown as ThemeAPI;
            expect(classNameWith(theme)).toContain(Classes.NEXT);
        });

        it("keeps the next class for a nested theme without a shadow field", () => {
            expect(classNameWith({ shadow: {}, version: 1 }, { borderRadius: "2px", version: 1 })).toContain(
                Classes.NEXT,
            );
            expect(classNameWith({ version: 1 }, { shadow: {}, version: 1 })).toContain(Classes.NEXT);
        });

        it("accepts unknown level names and ignores them", () => {
            const { result } = renderHook(() => useBlueprintThemeTokens(), {
                wrapper: ({ children }) => (
                    <ThemeProvider theme={{ shadow: { levels: { "2xl": "huge" } }, version: 1 } as unknown as ThemeAPI}>
                        {children}
                    </ThemeProvider>
                ),
            });
            expect(result.current).toEqual({});
        });

        it("adds and removes the next class on a portal without remounting its children", () => {
            const mounted = vi.fn();
            const view = (value?: ThemeAPI, isDarkMode = false) => (
                <BlueprintProvider isDarkMode={isDarkMode} theme={value}>
                    <Portal onChildrenMount={mounted}>
                        <span>Portal</span>
                    </Portal>
                </BlueprintProvider>
            );
            const shadowTheme: ThemeAPI = {
                components: { button: { shadow: "none" } },
                shadow: { levels: { lg: { dark: "dark", light: "light" } } },
                version: 1,
            };
            const { rerender } = render(view(shadowTheme));
            const root = screen.getByText("Portal").parentElement!;
            expect(root).toHaveClass(Classes.PORTAL, Classes.THEME_ROOT, Classes.NEXT);
            expect(root.style.getPropertyValue("--bp-button-shadow-rest")).toBe("0 0 #0000");
            expect(root.style.getPropertyValue("--bp-surface-shadow-lg")).toBe("light");

            rerender(view(shadowTheme, true));
            expect(root.style.getPropertyValue("--bp-surface-shadow-lg")).toBe("dark");

            rerender(view({ borderRadius: "4px", version: 1 }));
            expect(screen.getByText("Portal").parentElement).toBe(root);
            expect(root).toHaveClass(Classes.PORTAL, Classes.THEME_ROOT);
            expect(root).not.toHaveClass(Classes.NEXT);
            expect(root.style.getPropertyValue("--bp-button-shadow-rest")).toBe("");
            expect(mounted).toHaveBeenCalledOnce();
        });

        it("applies a bridged PortalContext theme class when no theme provider is present", () => {
            render(
                <PortalContext.Provider
                    value={{ portalTheme: {}, portalThemeClassName: `${Classes.THEME_ROOT} ${Classes.NEXT}` }}
                >
                    <Portal>
                        <span>Bridged</span>
                    </Portal>
                </PortalContext.Provider>,
            );
            expect(screen.getByText("Bridged").parentElement).toHaveClass(Classes.THEME_ROOT, Classes.NEXT);
        });
    });
});

function radiusOf(element: HTMLElement) {
    return element.style.getPropertyValue("--bp-surface-border-radius");
}

function TokensConsumer() {
    const tokens = useBlueprintThemeTokens();
    return <div data-testid="root" style={tokens} />;
}
