/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useMemo } from "react";

import type { ThemeAPI } from "../../theme/themeApi";

import { customThemeToBlueprintTokens, isRecord, isThemeColor } from "./customThemeToBlueprintTokens";
import { BlueprintThemeContext, type BlueprintThemeTokens, type ThemeToken } from "./themeContext";
import { getDarkThemeAlias, THEME_COLOR_TOKEN_NAMES, THEME_TOKEN_MAP, type TokenMap } from "./themeTokenMap";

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
    /** Selects color values for the outer theme root; nested dark roots use dark values automatically. */
    isDarkMode?: boolean;
}

const THEME_API_VERSION = 1 satisfies ThemeAPI["version"];

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * Supplies converted Blueprint tokens without adding DOM elements. Consumers apply them to their existing roots.
 * Nested dark scopes receive the theme's dark colors without reapplying the tokens.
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
}: React.PropsWithChildren<ThemeProviderProps>) {
    const contextValue = useMemo(() => {
        const selectedTheme = theme === undefined ? themesByVersion?.[THEME_API_VERSION] : theme;
        const validTheme = isThemeValid(selectedTheme) ? selectedTheme : undefined;
        return {
            theme: validTheme,
            tokens: validTheme == null ? undefined : getThemeTokens(validTheme, isDarkMode),
        };
    }, [theme, themesByVersion, isDarkMode]);

    return <BlueprintThemeContext.Provider value={contextValue}>{children}</BlueprintThemeContext.Provider>;
}

function getThemeTokens(theme: ThemeAPI, isDarkMode: boolean): BlueprintThemeTokens {
    const darkTokens = customThemeToBlueprintTokens(theme, "dark");
    const tokens: Record<ThemeToken, string> = {
        ...(isDarkMode ? darkTokens : customThemeToBlueprintTokens(theme, "light")),
    };
    // Dark roots redeclare some tokens and can choose a different mode from the outer root.
    for (const [token, value] of Object.entries(darkTokens)) {
        if (THEME_COLOR_TOKEN_NAMES.has(token)) {
            tokens[getDarkThemeAlias(token)] = value;
        }
    }
    return tokens;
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
