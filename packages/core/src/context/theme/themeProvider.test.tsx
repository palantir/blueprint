/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { render, renderHook, screen } from "@testing-library/react";
import { createRef } from "react";

import { describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import { Classes } from "../../common";
import { THEME_PROVIDER_AS_THEME_ROOT_REQUIRES_ELEMENT } from "../../common/errors";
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
});

describe("ThemeProvider asThemeRoot", () => {
    it("applies the theme root to the child element without adding a DOM element", () => {
        const ref = createRef<HTMLElement>();
        const { container } = render(
            <ThemeProvider asThemeRoot={true} theme={{ borderRadius: "8px", version: 1 }}>
                <main
                    className="app"
                    data-testid="root"
                    ref={ref}
                    style={{ "--bp-surface-border-radius": "1px", color: "red" } as React.CSSProperties}
                />
            </ThemeProvider>,
        );
        const root = screen.getByTestId("root");
        expect(container.firstElementChild).toBe(root);
        expect(ref.current).toBe(root);
        expect(root).toHaveClass(Classes.THEME_ROOT, "app");
        expect(root).not.toHaveClass(Classes.DARK);
        expect(root.style.color).toBe("red");
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
    });

    it("adds the dark class in dark mode through BlueprintProvider", () => {
        const { container } = render(
            <BlueprintProvider asThemeRoot={true} isDarkMode={true} theme={{ borderRadius: "8px", version: 1 }}>
                <main data-testid="root" />
            </BlueprintProvider>,
        );
        const root = screen.getByTestId("root");
        expect(container.firstElementChild).toBe(root);
        expect(root).toHaveClass(Classes.THEME_ROOT, Classes.DARK);
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
    });

    it.each<[string, React.ReactNode]>([
        ["text", "Plain text"],
        ["multiple elements", [<span key="first">Plain text</span>, <span key="second">More text</span>]],
    ])("renders %s children unchanged and warns", (_name, children) => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const { container } = render(
            <ThemeProvider asThemeRoot={true} theme={{ borderRadius: "8px", version: 1 }}>
                {children}
            </ThemeProvider>,
        );
        expect(screen.getByText("Plain text")).toBeInTheDocument();
        expect(container.querySelector(`.${Classes.THEME_ROOT}`)).toBeNull();
        expect(warn).toHaveBeenCalledWith(THEME_PROVIDER_AS_THEME_ROOT_REQUIRES_ELEMENT);
        warn.mockRestore();
    });

    it("adds the dark class and merged tokens to portals inside a dark theme root", () => {
        render(
            <BlueprintProvider theme={{ fontFamily: "Arial", version: 1 }}>
                <BlueprintProvider asThemeRoot={true} isDarkMode={true} theme={{ borderRadius: "8px", version: 1 }}>
                    <main>
                        <Portal>
                            <span>Portal content</span>
                        </Portal>
                    </main>
                </BlueprintProvider>
            </BlueprintProvider>,
        );
        const portalRoot = screen.getByText("Portal content").parentElement!;
        expect(portalRoot).toHaveClass(Classes.PORTAL, Classes.THEME_ROOT, Classes.DARK);
        expect(portalRoot.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
        expect(portalRoot.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
    });

    it("adds the dark class to portals under a nested provider without asThemeRoot inside a dark theme root", () => {
        render(
            <BlueprintProvider asThemeRoot={true} isDarkMode={true}>
                <main>
                    <BlueprintProvider theme={{ borderRadius: "8px", version: 1 }}>
                        <Portal>
                            <span>Portal content</span>
                        </Portal>
                    </BlueprintProvider>
                </main>
            </BlueprintProvider>,
        );
        const portalRoot = screen.getByText("Portal content").parentElement!;
        expect(portalRoot).toHaveClass(Classes.THEME_ROOT, Classes.DARK);
    });

    it("does not add the dark class to portals without asThemeRoot", () => {
        render(
            <BlueprintProvider isDarkMode={true} theme={{ borderRadius: "8px", version: 1 }}>
                <Portal>
                    <span>Portal content</span>
                </Portal>
            </BlueprintProvider>,
        );
        const portalRoot = screen.getByText("Portal content").parentElement!;
        expect(portalRoot).toHaveClass(Classes.THEME_ROOT);
        expect(portalRoot).not.toHaveClass(Classes.DARK);
    });
});

describe("nested ThemeProvider", () => {
    const outerTheme = {
        borderRadius: "4px",
        colors: { primary: { background: { rest: { dark: "navy", light: "blue" } } } },
        fontFamily: "Arial",
        version: 1,
    } satisfies ThemeAPI;

    it("inherits the fields the inner theme omits and overrides the fields it sets", () => {
        render(
            <ThemeProvider theme={outerTheme}>
                <ThemeProvider theme={{ borderRadius: "8px", version: 1 }}>
                    <TokensConsumer />
                </ThemeProvider>
            </ThemeProvider>,
        );
        const root = screen.getByTestId("root");
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
        expect(root.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
        expect(root.style.getPropertyValue("--bp-intent-primary-rest")).toBe("blue");
    });

    it("inherits dark mode when the inner provider omits isDarkMode", () => {
        render(
            <ThemeProvider isDarkMode={true} theme={outerTheme}>
                <ThemeProvider asThemeRoot={true} theme={{ borderRadius: "8px", version: 1 }}>
                    <main data-testid="root" />
                </ThemeProvider>
            </ThemeProvider>,
        );
        const root = screen.getByTestId("root");
        expect(root).toHaveClass(Classes.DARK);
        expect(root.style.getPropertyValue("--bp-intent-primary-rest")).toBe("navy");
    });

    it("resolves inherited colors in the inner provider's mode", () => {
        render(
            <ThemeProvider isDarkMode={false} theme={outerTheme}>
                <ThemeProvider isDarkMode={true}>
                    <TokensConsumer />
                </ThemeProvider>
            </ThemeProvider>,
        );
        expect(screen.getByTestId("root").style.getPropertyValue("--bp-intent-primary-rest")).toBe("navy");
    });

    it("keeps the parent theme when the inner theme is invalid", () => {
        const { result } = renderHook(() => ({ theme: useBlueprintThemeValue(), tokens: useBlueprintThemeTokens() }), {
            wrapper: ({ children }) => (
                <ThemeProvider theme={outerTheme}>
                    <ThemeProvider theme={{ borderRadius: "SQUARE", version: 1 }}>{children}</ThemeProvider>
                </ThemeProvider>
            ),
        });
        expect(result.current.theme).toBe(outerTheme);
        expect(result.current.tokens).toEqual({
            "--bp-intent-primary-rest": "blue",
            "--bp-surface-border-radius": "4px",
            "--bp-typography-family-default": "Arial",
        });
    });
});

function TokensConsumer() {
    const tokens = useBlueprintThemeTokens();
    return <div data-testid="root" style={tokens} />;
}
