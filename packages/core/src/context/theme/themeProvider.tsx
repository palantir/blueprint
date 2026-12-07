/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useId, useInsertionEffect, useMemo } from "react";

import type { ThemeAPI } from "../../theme/themeApi";

import {
    customThemeToBlueprintTokens,
    isRecord,
    isThemeColor,
    themeColorsToBlueprintTokens,
} from "./customThemeToBlueprintTokens";
import { BlueprintThemeContext, type BlueprintThemeContextValue } from "./themeContext";
import { THEME_TOKEN_MAP, type TokenMap } from "./themeTokenMap";

export type ThemeRepresentations = Readonly<Record<string, unknown>>;

export interface ThemeProviderProps {
    /**
     * Use when authoring overrides against the ThemeAPI type exported by your installed Blueprint version.
     * When both inputs are present, theme takes precedence over themesByVersion. An invalid theme clears
     * overrides; themesByVersion is used only when theme is undefined.
     */
    theme?: ThemeAPI;
    /**
     * Use when the receiving Blueprint instance's supported Theme API version is unknown. Provide the available
     * representations keyed by schema version; the receiving provider selects the version it supports.
     */
    themesByVersion?: ThemeRepresentations;
    /** Selects the `dark` value of each light and dark color pair instead of the `light` value. */
    isDarkMode?: boolean;
    /** CSP nonce for the stylesheet which applies dark color overrides within this provider. */
    styleNonce?: string;
}

const THEME_API_VERSION = 1 satisfies ThemeAPI["version"];

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * Supplies converted Blueprint tokens and scopes dark color overrides to its DOM subtree.
 * Consumers apply the tokens to their existing content roots; portals receive them automatically.
 *
 * Use `theme` when authoring overrides against the `ThemeAPI` type exported by your installed Blueprint version.
 * Use `themesByVersion` when the receiving Blueprint instance's supported Theme API version is unknown,
 * such as when a host forwards overrides to an independently deployed widget. Provide representations keyed
 * by schema version; the receiving provider selects the version it supports.
 * When `theme` is defined, it is used exclusively; an invalid value clears overrides. The matching
 * `themesByVersion` entry is used only when `theme` is undefined. Omitting both clears overrides.
 */
export function ThemeProvider({
    children,
    theme,
    themesByVersion,
    isDarkMode = false,
    styleNonce,
}: React.PropsWithChildren<ThemeProviderProps>) {
    const scopeId = useId();
    const contextValue = useMemo<BlueprintThemeContextValue>(() => {
        const selectedTheme = theme === undefined ? themesByVersion?.[THEME_API_VERSION] : theme;
        const validTheme = isThemeValid(selectedTheme) ? selectedTheme : undefined;
        const convertedDarkTokens = validTheme == null ? undefined : themeColorsToBlueprintTokens(validTheme, "dark");
        const hasColorOverrides = convertedDarkTokens != null && Object.keys(convertedDarkTokens).length > 0;
        return {
            darkColorTokens: convertedDarkTokens,
            mode: hasColorOverrides ? (isDarkMode ? "dark" : "light") : undefined,
            scopeId,
            theme: validTheme,
            tokens:
                validTheme == null
                    ? undefined
                    : customThemeToBlueprintTokens(validTheme, isDarkMode ? "dark" : "light"),
        };
    }, [theme, themesByVersion, isDarkMode, scopeId]);

    const { darkColorTokens } = contextValue;

    useInsertionEffect(() => {
        if (darkColorTokens == null || Object.keys(darkColorTokens).length === 0) {
            return;
        }

        const style = document.createElement("style");
        if (styleNonce != null) {
            style.nonce = styleNonce;
        }
        style.setAttribute("data-bp-theme-style", scopeId);
        document.head.appendChild(style);

        const scope = `[data-bp-theme-scope="${scopeId}"]`;
        const darkRoot = ':is(.bp6-dark, [data-bp-color-scheme="dark"])';
        // A nested provider owns its dark roots, even when its portal is mounted inside this scope.
        const nestedScope = `${scope} [data-bp-theme-scope]:not(${scope})`;
        const selector = `${scope}${darkRoot}, ${scope} ${darkRoot}:not(${nestedScope}${darkRoot}, ${nestedScope} ${darkRoot})`;
        const sheet = style.sheet;
        if (sheet != null) {
            const index = sheet.insertRule(`${selector} {}`, 0);
            const rule = sheet.cssRules[index] as CSSStyleRule;
            // Theme API colors are arbitrary strings, so keep them out of the selector's CSS text.
            for (const [name, value] of Object.entries(darkColorTokens)) {
                rule.style.setProperty(name, value);
            }
        }

        return () => style.remove();
    }, [darkColorTokens, scopeId, styleNonce]);

    return (
        <BlueprintThemeContext.Provider value={contextValue}>
            <div data-bp-color-scheme={contextValue.mode} data-bp-theme-scope={scopeId} style={{ display: "contents" }}>
                {children}
            </div>
        </BlueprintThemeContext.Provider>
    );
}

function isThemeValid(value: unknown): value is ThemeAPI {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
    }

    const theme = value as Record<string, unknown>;
    return (
        theme.version === THEME_API_VERSION &&
        areColorsValid(THEME_TOKEN_MAP.colors, theme.colors) &&
        (theme.borderRadius === undefined || isPixelString(theme.borderRadius)) &&
        (theme.fontFamily === undefined || typeof theme.fontFamily === "string")
    );
}

function isPixelString(value: unknown): value is string {
    return typeof value === "string" && /^(?:0|[1-9]\d*)(?:\.\d+)?px$/.test(value);
}

/** Requires each known field to be absent or well formed; unknown fields are ignored. */
export function areColorsValid(tokenMap: TokenMap, value: unknown): boolean {
    if (value === undefined) {
        return true;
    }
    if (!isRecord(value)) {
        return false;
    }
    return Object.entries(tokenMap).every(([field, tokenOrMap]) =>
        typeof tokenOrMap === "string"
            ? value[field] === undefined || isThemeColor(value[field])
            : areColorsValid(tokenOrMap, value[field]),
    );
}
