/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useContext, useMemo } from "react";

import { THEME_CHART_POSITIONS, THEME_SHADOW_LEVELS, type ThemeAPI } from "../../theme/themeApi";

import { customThemeToBlueprintTokens, isRecord, isThemeColor } from "./customThemeToBlueprintTokens";
import { BlueprintThemeContext } from "./themeContext";
import { THEME_TOKEN_MAP, type TokenMap } from "./themeTokenMap";

export type ThemeRepresentations = Readonly<Record<string, unknown>>;

export interface ThemeProviderProps {
    /**
     * Use when authoring overrides against the ThemeAPI type exported by your installed Blueprint version.
     * When both inputs are present, theme takes precedence over themesByVersion. An invalid theme clears
     * this provider's overrides; themesByVersion is used only when theme is undefined.
     */
    theme?: ThemeAPI;
    /**
     * Use when the receiving Blueprint instance's supported Theme API version is unknown. Provide the available
     * representations keyed by schema version; the receiving provider selects the version it supports.
     */
    themesByVersion?: ThemeRepresentations;
    /**
     * Selects the `dark` value of each light and dark color pair instead of the `light` value.
     * Inherited from the enclosing provider when omitted; otherwise defaults to `false`.
     */
    isDarkMode?: boolean;
}

const THEME_API_VERSION = 1 satisfies ThemeAPI["version"];

/** The chart map is keyed by position, not by the `ThemeChartColors` list, so `isChartValid` checks the list. */
const { chart: _chartTokenMap, ...NON_CHART_COLOR_TOKEN_MAP } = THEME_TOKEN_MAP.colors;

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * Supplies converted Blueprint tokens without adding DOM elements. Consumers apply them to their existing roots.
 *
 * Use `theme` when authoring overrides against the `ThemeAPI` type exported by your installed Blueprint version.
 * Use `themesByVersion` when the receiving Blueprint instance's supported Theme API version is unknown,
 * such as when a host forwards overrides to an independently deployed widget. Provide representations keyed
 * by schema version; the receiving provider selects the version it supports.
 * When `theme` is defined, it is used exclusively; an invalid value clears this provider's overrides. The matching
 * `themesByVersion` entry is used only when `theme` is undefined. Omitting both clears this provider's overrides.
 * Tokens from an enclosing `ThemeProvider` still apply wherever this provider does not override them.
 */
export function ThemeProvider({
    children,
    theme,
    themesByVersion,
    isDarkMode: isDarkModeProp,
}: React.PropsWithChildren<ThemeProviderProps>) {
    const parent = useContext(BlueprintThemeContext);
    const parentTokens = parent.tokens;
    const parentUsesNextStyles = parent.usesNextStyles;
    const isDarkMode = isDarkModeProp ?? parent.isDarkMode;
    const contextValue = useMemo(() => {
        const selectedTheme = theme === undefined ? themesByVersion?.[THEME_API_VERSION] : theme;
        const validTheme = isThemeValid(selectedTheme) ? selectedTheme : undefined;
        const ownTokens =
            validTheme == null ? undefined : customThemeToBlueprintTokens(validTheme, isDarkMode ? "dark" : "light");
        return {
            isDarkMode,
            theme: validTheme,
            tokens: ownTokens == null ? parentTokens : { ...parentTokens, ...ownTokens },
            usesNextStyles:
                validTheme?.shadow !== undefined || validTheme?.components !== undefined || parentUsesNextStyles,
        };
    }, [theme, themesByVersion, isDarkMode, parentTokens, parentUsesNextStyles]);

    return <BlueprintThemeContext.Provider value={contextValue}>{children}</BlueprintThemeContext.Provider>;
}

function isThemeValid(value: unknown): value is ThemeAPI {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
    }

    const theme = value as Record<string, unknown>;
    return (
        theme.version === THEME_API_VERSION &&
        areColorsValid(NON_CHART_COLOR_TOKEN_MAP, theme.colors) &&
        isChartValid(isRecord(theme.colors) ? theme.colors.chart : undefined) &&
        (theme.borderRadius === undefined || isPixelString(theme.borderRadius)) &&
        (theme.fontFamily === undefined || typeof theme.fontFamily === "string") &&
        isShadowValid(theme.shadow) &&
        areComponentsValid(theme.components)
    );
}

function isShadowValid(shadow: unknown): boolean {
    if (shadow === undefined) {
        return true;
    }
    if (!isRecord(shadow)) {
        return false;
    }
    const { color, levels, opacity, size } = shadow;
    return (
        (color === undefined || isThemeColor(color)) &&
        (opacity === undefined || isNonNegativeNumber(opacity)) &&
        (size === undefined || isNonNegativeNumber(size)) &&
        (levels === undefined ||
            (isRecord(levels) &&
                THEME_SHADOW_LEVELS.every(level => levels[level] === undefined || isThemeColor(levels[level]))))
    );
}

function areComponentsValid(components: unknown): boolean {
    if (components === undefined) {
        return true;
    }
    if (!isRecord(components)) {
        return false;
    }
    const { button } = components;
    if (button === undefined) {
        return true;
    }
    if (!isRecord(button)) {
        return false;
    }
    const { bordered, shadow } = button;
    return (
        (bordered === undefined || typeof bordered === "boolean") &&
        (shadow === undefined || shadow === "none" || THEME_SHADOW_LEVELS.some(level => level === shadow))
    );
}

function isNonNegativeNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPixelString(value: unknown): value is string {
    return typeof value === "string" && /^(?:0|[1-9]\d*)(?:\.\d+)?px$/.test(value);
}

/** A palette longer than the number of positions is invalid rather than truncated, so the author sees the mistake. */
function isChartValid(chart: unknown): boolean {
    if (chart === undefined) {
        return true;
    }
    if (!isRecord(chart)) {
        return false;
    }
    const { categorical } = chart;
    return (
        categorical === undefined ||
        (Array.isArray(categorical) &&
            categorical.length <= THEME_CHART_POSITIONS.length &&
            categorical.every(isThemeColor))
    );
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
