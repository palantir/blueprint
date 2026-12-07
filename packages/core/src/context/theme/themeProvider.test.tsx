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

    it("exposes v1 tokens within a color-scheme wrapper without inspecting future versions", () => {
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
        const wrapper = container.firstElementChild as HTMLElement;
        expect(wrapper).not.toHaveAttribute("data-bp-color-scheme");
        expect(wrapper).toHaveStyle({ display: "contents" });
        expect(wrapper).toContainElement(root);
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
        expect(root.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
    });

    it("scopes dark Theme API colors to dark roots and updates the stylesheet", () => {
        const view = (darkColor: string) => (
            <ThemeProvider
                styleNonce="test-nonce"
                theme={{
                    colors: {
                        primary: { text: { rest: { dark: darkColor, light: "pink" } } },
                        warning: { background: { rest: { dark: "gold", light: "orange" } } },
                    },
                    version: 1,
                }}
            >
                <div className={Classes.DARK} data-testid="class-dark" />
                <div data-bp-color-scheme="dark" data-testid="attribute-dark" />
            </ThemeProvider>
        );
        const { container, rerender, unmount } = render(view("cyan"));
        const scopeId = (container.firstElementChild as HTMLElement).getAttribute("data-bp-theme-scope")!;
        const style = document.head.querySelector<HTMLStyleElement>(`style[data-bp-theme-style="${scopeId}"]`)!;
        const rule = style.sheet!.cssRules[0] as CSSStyleRule;

        expect(style.nonce).toBe("test-nonce");
        expect(rule.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("cyan");
        expect(rule.style.getPropertyValue("--bp-intent-warning-rest")).toBe("gold");
        expect(rule.style.getPropertyValue("--bp6-button-warning-rest")).toBe("");
        expect(document.querySelectorAll(rule.selectorText)).toContain(screen.getByTestId("class-dark"));
        expect(document.querySelectorAll(rule.selectorText)).toContain(screen.getByTestId("attribute-dark"));

        rerender(view("skyblue"));
        const updatedStyle = document.head.querySelector<HTMLStyleElement>(`style[data-bp-theme-style="${scopeId}"]`)!;
        expect(
            (updatedStyle.sheet!.cssRules[0] as CSSStyleRule).style.getPropertyValue(
                "--bp-typography-color-primary-rest",
            ),
        ).toBe("skyblue");
        unmount();
        expect(document.head.querySelector(`style[data-bp-theme-style="${scopeId}"]`)).toBeNull();
    });

    it("does not apply an outer provider's dark rule inside a nested provider", () => {
        const { container } = render(
            <ThemeProvider theme={{ colors: { text: { muted: { dark: "outer", light: "outer" } } }, version: 1 }}>
                <div className={Classes.DARK} data-testid="outer-dark" />
                <ThemeProvider theme={{ colors: { text: { muted: { dark: "inner", light: "inner" } } }, version: 1 }}>
                    <div className={Classes.DARK} data-testid="inner-dark" />
                </ThemeProvider>
            </ThemeProvider>,
        );
        const scopeId = (container.firstElementChild as HTMLElement).getAttribute("data-bp-theme-scope")!;
        const style = document.head.querySelector<HTMLStyleElement>(`style[data-bp-theme-style="${scopeId}"]`)!;
        const rule = style.sheet!.cssRules[0] as CSSStyleRule;
        const matches = document.querySelectorAll(rule.selectorText);
        expect(matches).toContain(screen.getByTestId("outer-dark"));
        expect(matches).not.toContain(screen.getByTestId("inner-dark"));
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

    it("uses dark Theme API colors on a dark portal root and tracks mode changes", () => {
        const theme: ThemeAPI = {
            colors: {
                primary: { text: { rest: { dark: "navy", light: "blue" } } },
                warning: { background: { rest: { dark: "gold", light: "orange" } } },
            },
            version: 1,
        };
        const view = (isDarkMode: boolean, portalClassName?: string) => (
            <BlueprintProvider isDarkMode={isDarkMode} theme={theme}>
                <Portal className={portalClassName}>
                    <span>Portal theme</span>
                    <div className={Classes.DARK} data-testid="portal-nested-dark" />
                </Portal>
            </BlueprintProvider>
        );
        const { container, rerender } = render(view(false));
        const scopeId = (container.firstElementChild as HTMLElement).getAttribute("data-bp-theme-scope");
        const root = screen.getByText("Portal theme").parentElement!;
        const style = document.head.querySelector<HTMLStyleElement>(`style[data-bp-theme-style="${scopeId}"]`)!;
        const rule = style.sheet!.cssRules[0] as CSSStyleRule;
        expect(root.getAttribute("data-bp-theme-scope")).toBe(scopeId);
        expect(root.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("blue");
        expect(document.querySelectorAll(rule.selectorText)).toContain(screen.getByTestId("portal-nested-dark"));

        rerender(view(false, Classes.DARK));
        const darkRoot = screen.getByText("Portal theme").parentElement!;
        expect(darkRoot.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("navy");
        expect(darkRoot.style.getPropertyValue("--bp6-button-warning-rest")).toBe("orange");
        expect(darkRoot).toHaveAttribute("data-bp-color-scheme", "dark");

        rerender(view(false));
        const lightRoot = screen.getByText("Portal theme").parentElement!;
        rerender(view(true));
        const modeRoot = screen.getByText("Portal theme").parentElement!;
        expect(modeRoot).toBe(lightRoot);
        expect(modeRoot.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("navy");
        expect(modeRoot).toHaveAttribute("data-bp-color-scheme", "dark");
    });

    it("leaves portal color mode to existing dark classes without custom colors", () => {
        render(
            <BlueprintProvider isDarkMode={true}>
                <Portal>
                    <span>Default portal colors</span>
                </Portal>
            </BlueprintProvider>,
        );
        expect(screen.getByText("Default portal colors").parentElement).not.toHaveAttribute("data-bp-color-scheme");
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

function TokensConsumer() {
    const tokens = useBlueprintThemeTokens();
    return <div data-testid="root" style={tokens} />;
}
