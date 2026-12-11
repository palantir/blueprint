/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useMemo } from "react";

import type { ThemeAPI, ThemeMode } from "../../theme/themeApi";

import { customThemeToBlueprintTokens, isRecord, isThemeColor } from "./customThemeToBlueprintTokens";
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
    /** Sets the portal's token mode. Set `Classes.THEME_ROOT` and the matching `data-bp-color-scheme` on the content root. */
    isDarkMode?: boolean;
}

const THEME_API_VERSION = 1 satisfies ThemeAPI["version"];

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * Supplies both values of each color pair without adding DOM elements. Consumers apply them to their existing roots.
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
    const contextValue = useMemo<BlueprintThemeContextValue>(() => {
        const selectedTheme = theme === undefined ? themesByVersion?.[THEME_API_VERSION] : theme;
        const validTheme = isThemeValid(selectedTheme) ? selectedTheme : undefined;
        const mode: ThemeMode = isDarkMode ? "dark" : "light";
        const tokens = validTheme == null ? undefined : customThemeToBlueprintTokens(validTheme, mode);
        const hasCustomColors = tokens != null && Object.keys(tokens).some(name => name.startsWith("--bp6-theme-"));
        return {
            mode: hasCustomColors ? mode : undefined,
            theme: validTheme,
            tokens,
        };
    }, [theme, themesByVersion, isDarkMode]);

    return <BlueprintThemeContext.Provider value={contextValue}>{children}</BlueprintThemeContext.Provider>;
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
