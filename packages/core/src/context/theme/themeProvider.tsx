/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useMemo, useSyncExternalStore } from "react";

import type { ThemeAPI } from "../../theme/themeApi";

import {
    customThemeToBlueprintLightDarkTokens,
    hasThemeColorOverrides,
    isRecord,
    isThemeColor,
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
    /** Sets the default color scheme; nested dark roots select dark colors in browsers supporting `light-dark()`. */
    isDarkMode?: boolean;
}

const THEME_API_VERSION = 1 satisfies ThemeAPI["version"];
// Browser feature support is fixed for the lifetime of the page.
const subscribeToBrowserSupport = () => () => undefined;
const getBrowserLightDarkSupport = () =>
    typeof CSS !== "undefined" && CSS.supports?.("color", "light-dark(black, white)") === true;
const getServerLightDarkSupport = () => false;

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * Supplies color-scheme-aware Blueprint tokens within a display: contents wrapper.
 * Consumers apply the tokens to their existing roots.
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
    const supportsLightDark = useSyncExternalStore(
        subscribeToBrowserSupport,
        getBrowserLightDarkSupport,
        getServerLightDarkSupport,
    );
    const contextValue = useMemo<BlueprintThemeContextValue>(() => {
        const selectedTheme = theme === undefined ? themesByVersion?.[THEME_API_VERSION] : theme;
        const validTheme = isThemeValid(selectedTheme) ? selectedTheme : undefined;
        const mode = isDarkMode ? "dark" : "light";
        const hasSchemeAwareColors = supportsLightDark && validTheme != null && hasThemeColorOverrides(validTheme);
        return {
            mode: hasSchemeAwareColors ? mode : undefined,
            theme: validTheme,
            tokens:
                validTheme == null
                    ? undefined
                    : customThemeToBlueprintLightDarkTokens(validTheme, mode, supportsLightDark),
        };
    }, [theme, themesByVersion, isDarkMode, supportsLightDark]);

    return (
        <BlueprintThemeContext.Provider value={contextValue}>
            <div data-bp-color-scheme={contextValue.mode} style={{ display: "contents" }}>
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
