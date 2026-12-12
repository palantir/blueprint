/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { render, renderHook, screen } from "@testing-library/react";

import { describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import { Classes } from "../../common";
import { Portal } from "../../components/portal/portal";
import type { ThemeAPI } from "../../theme";
import { BlueprintProvider } from "../blueprintProvider";

import { areColorsValid, ThemeProvider, type ThemeRepresentations } from "./themeProvider";
import { THEME_TOKEN_MAP } from "./themeTokenMap";
import { useBlueprintThemeTokens, useBlueprintThemeValue } from "./useBlueprintTheme";

describe("areColorsValid", () => {
    it.each([
        undefined,
        {},
        { primary: {} },
        { primary: { background: {} } },
        { primary: { background: { hover: { dark: "navy", light: "blue" } } } },
        { primary: { foreground: { dark: "white", light: "white" } } },
        { text: { muted: { dark: "silver", light: "black" } } },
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
        { borderRadius: "8px", colors: { warning: { text: "red" } }, version: 1 },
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
        expect(root.style.colorScheme).toBe("");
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
        expect(root.style.colorScheme).toBe("");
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

    it.each([false, true])(
        "applies the provider color scheme to portal roots when light-dark() support is %s",
        supports => {
            vi.stubGlobal("CSS", { supports: () => supports });
            const view = (isDarkMode: boolean) => (
                <BlueprintProvider
                    isDarkMode={isDarkMode}
                    theme={{ colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } }, version: 1 }}
                >
                    <Portal>
                        <span>Portal color scheme</span>
                    </Portal>
                </BlueprintProvider>
            );
            try {
                const { rerender } = render(view(true));
                const root = screen.getByText("Portal color scheme").parentElement!;
                expect(root.style.colorScheme).toBe("dark");

                rerender(view(false));
                expect(screen.getByText("Portal color scheme").parentElement).toBe(root);
                expect(root.style.colorScheme).toBe("light");
            } finally {
                vi.unstubAllGlobals();
            }
        },
    );

    it("leaves the portal color scheme to its dark class without custom colors", () => {
        render(
            <BlueprintProvider portalClassName={Classes.DARK}>
                <Portal>
                    <span>Default portal</span>
                </Portal>
            </BlueprintProvider>,
        );
        const root = screen.getByText("Default portal").parentElement;
        expect(root).toHaveClass(Classes.DARK);
        expect(root?.style.colorScheme).toBe("");
    });

    it("lets the dark class select the color scheme for a dark portal", () => {
        vi.stubGlobal("CSS", { supports: () => true });
        try {
            render(
                <BlueprintProvider
                    isDarkMode={false}
                    portalClassName={Classes.DARK}
                    theme={{ colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } }, version: 1 }}
                >
                    <Portal>
                        <span>Dark portal</span>
                    </Portal>
                </BlueprintProvider>,
            );
            const root = screen.getByText("Dark portal").parentElement;
            expect(root).toHaveClass(Classes.DARK);
            expect(root?.style.colorScheme).toBe("");
            expect(root?.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("light-dark(blue, navy)");
        } finally {
            vi.unstubAllGlobals();
        }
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
        expect(root.style.colorScheme).toBe("");
        expect(root.style.getPropertyValue("--bp-intent-primary-hover")).toBe("navy");
        expect(root.style.getPropertyValue("--bp-intent-primary-foreground")).toBe("white");
        expect(root.style.getPropertyValue("--bp-typography-color-default-disabled")).toBe("gray");
        expect(root.style.getPropertyValue("--bp-typography-color-muted")).toBe("silver");
        expect(root.style.getPropertyValue("--bp6-button-warning-rest")).toBe("gold");
    });

    it("uses color-scheme-aware values in browsers that support light-dark()", () => {
        vi.stubGlobal("CSS", { supports: () => true });
        try {
            const { container, rerender } = render(
                <ThemeProvider
                    theme={{ colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } }, version: 1 }}
                >
                    <TokensConsumer colorScheme="light" />
                </ThemeProvider>,
            );
            const root = screen.getByTestId("root");
            expect(container.firstElementChild).toBe(root);
            expect(root.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("light-dark(blue, navy)");
            expect(root.style.colorScheme).toBe("light");

            rerender(
                <ThemeProvider
                    isDarkMode={true}
                    theme={{ colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } }, version: 1 }}
                >
                    <TokensConsumer colorScheme="dark" />
                </ThemeProvider>,
            );
            expect(screen.getByTestId("root")).toBe(root);
            expect(root).toHaveClass(Classes.DARK);
            expect(root.style.colorScheme).toBe("");
            expect(root.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("light-dark(blue, navy)");
        } finally {
            vi.unstubAllGlobals();
        }
    });
});

function TokensConsumer({ colorScheme }: { colorScheme?: "dark" | "light" }) {
    const tokens = useBlueprintThemeTokens();
    return (
        <div
            className={colorScheme === "dark" ? Classes.DARK : undefined}
            data-testid="root"
            style={{ ...tokens, colorScheme: colorScheme === "light" ? "light" : undefined }}
        />
    );
}
