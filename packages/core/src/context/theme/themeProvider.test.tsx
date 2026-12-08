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

    it("selects light and dark overrides for nested sections from one provider", () => {
        const theme: ThemeAPI = {
            colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } },
            version: 1,
        };
        function Section({ mode, children }: React.PropsWithChildren<{ mode: "light" | "dark" }>) {
            const tokens = useBlueprintThemeTokens(mode);
            return (
                <div data-bp-color-scheme={mode} style={tokens}>
                    {children}
                </div>
            );
        }
        const { container } = render(
            <ThemeProvider isDarkMode={true} theme={theme}>
                <Section mode="dark">
                    <Section mode="light">
                        <Section mode="dark">Nested dark</Section>
                    </Section>
                </Section>
            </ThemeProvider>,
        );
        const sections = container.querySelectorAll<HTMLElement>("[data-bp-color-scheme]");
        expect(
            Array.from(sections, section => section.style.getPropertyValue("--bp-typography-color-primary-rest")),
        ).toEqual(["navy", "blue", "navy"]);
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
        expect(root).not.toHaveAttribute("data-bp-color-scheme");
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
        expect(root.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
    });

    it("keeps the existing content root mounted as its color scheme changes", () => {
        const view = (isDarkMode: boolean) => (
            <ThemeProvider
                isDarkMode={isDarkMode}
                theme={{ colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } }, version: 1 }}
            >
                <span data-bp-color-scheme={isDarkMode ? "dark" : "light"} data-testid="content">
                    Content
                </span>
            </ThemeProvider>
        );
        const { container, rerender } = render(view(false));
        const content = screen.getByTestId("content");
        expect(container.firstElementChild).toBe(content);
        expect(content).toHaveAttribute("data-bp-color-scheme", "light");
        rerender(view(true));
        expect(container.firstElementChild).toBe(content);
        expect(content).toHaveAttribute("data-bp-color-scheme", "dark");
        expect(screen.getByTestId("content")).toBe(content);

        rerender(
            <ThemeProvider isDarkMode={true}>
                <span data-bp-color-scheme="dark" data-testid="content">
                    Content
                </span>
            </ThemeProvider>,
        );
        expect(container.firstElementChild).toBe(content);
        expect(content).toHaveAttribute("data-bp-color-scheme", "dark");
        expect(screen.getByTestId("content")).toBe(content);
    });

    it("keeps a non-color theme from changing a dark body's portal color scheme", () => {
        document.body.classList.add(Classes.DARK);
        const view = (isDarkMode: boolean) => (
            <BlueprintProvider isDarkMode={isDarkMode} theme={{ borderRadius: "8px", version: 1 }}>
                <Portal>
                    <span>Portal color scheme</span>
                </Portal>
            </BlueprintProvider>
        );
        try {
            const { rerender } = render(view(false));
            const root = screen.getByText("Portal color scheme").parentElement!;
            expect(root).not.toHaveAttribute("data-bp-color-scheme");
            expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");

            rerender(view(true));
            expect(screen.getByText("Portal color scheme").parentElement).toBe(root);
            expect(root).not.toHaveAttribute("data-bp-color-scheme");
        } finally {
            document.body.classList.remove(Classes.DARK);
        }
    });

    it("leaves an unthemed class-only portal outside attribute token mode", () => {
        render(
            <BlueprintProvider portalClassName={Classes.DARK}>
                <Portal>
                    <span>Legacy dark portal</span>
                </Portal>
            </BlueprintProvider>,
        );
        const root = screen.getByText("Legacy dark portal").parentElement!;
        expect(root).toHaveClass(Classes.DARK);
        expect(root).not.toHaveAttribute("data-bp-color-scheme");
    });

    it("preserves an explicitly dark portal under a light non-color theme", () => {
        render(
            <BlueprintProvider
                isDarkMode={false}
                portalClassName={Classes.DARK}
                theme={{ borderRadius: "8px", version: 1 }}
            >
                <Portal>
                    <span>Dark portal with radius</span>
                </Portal>
            </BlueprintProvider>,
        );
        const root = screen.getByText("Dark portal with radius").parentElement!;
        expect(root).toHaveClass(Classes.DARK);
        expect(root).not.toHaveAttribute("data-bp-color-scheme");
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
    });

    it("selects custom dark colors for an explicitly dark portal under a light theme", () => {
        const theme: ThemeAPI = {
            colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } },
            version: 1,
        };
        render(
            <BlueprintProvider isDarkMode={false} theme={theme}>
                <Portal className={Classes.DARK}>
                    <span>Dark themed portal</span>
                </Portal>
            </BlueprintProvider>,
        );
        const root = screen.getByText("Dark themed portal").parentElement!;
        expect(root).toHaveAttribute("data-bp-color-scheme", "dark");
        expect(root.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("navy");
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
        const { rerender } = render(
            view({
                "1": {
                    borderRadius: "8px",
                    colors: { primary: { text: { rest: { dark: "navy", light: "blue" } } } },
                    fontFamily: "Arial",
                    version: 1,
                },
            }),
        );
        const input = screen.getByRole("textbox");
        const root = input.parentElement!;
        expect(root).toHaveAttribute("data-bp-color-scheme", "light");
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("8px");
        expect(root.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("blue");
        expect(root).toHaveClass(Classes.THEME_ROOT);
        expect(root.style.getPropertyValue("--bp-typography-family-default")).toBe("Arial");
        expect(document.body.style.getPropertyValue("--bp-surface-border-radius")).toBe("");
        root.style.setProperty("--unrelated", "keep");

        rerender(view({ "1": { borderRadius: "0px", version: 1 } }));
        expect(screen.getByRole("textbox")).toBe(input);
        expect(root).not.toHaveAttribute("data-bp-color-scheme");
        expect(root.style.getPropertyValue("--bp-surface-border-radius")).toBe("0px");
        expect(root.style.getPropertyValue("--bp-typography-color-primary-rest")).toBe("");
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

function TokensConsumer() {
    const tokens = useBlueprintThemeTokens();
    return <div data-testid="root" style={tokens} />;
}
