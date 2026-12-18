/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { ThemeAPI, ThemeChartColors, ThemeColor, ThemeMode } from "../../theme/themeApi";

import type { BlueprintThemeTokens, ThemeToken } from "./themeContext";
import { shadowTokens } from "./themeShadowTokens";
import { THEME_TOKEN_MAP, type ThemeTokenFields, type TokenMap } from "./themeTokenMap";

/** The warning button reads its own token, which `:root` derives once from the warning intent token. */
const WARNING_BUTTON_REST_TOKEN = "--bp6-button-warning-rest";

/**
 * The focus color derives from primary text, but the default derivation on `:root` or the outermost dark element
 * resolves there, ignoring a nested override. Repeating it next to the override resolves it against the local value.
 * Matches `emphasis.focus-color` in the emphasis token sources.
 */
const PRIMARY_TEXT_REST_TOKEN = "--bp-typography-color-primary-rest";
const FOCUS_COLOR_TOKEN = "--bp-emphasis-focus-color";
const FOCUS_COLOR = `color-mix(in srgb, var(${PRIMARY_TEXT_REST_TOKEN}) 75.2%, transparent)`;

/**
 * Code chips inside links default to their own color, but follow a themed link color so the link reads as one color.
 */
const LINK_TOKEN = "--bp-typography-color-link";
const LINK_CODE_TOKEN = "--bp-typography-color-link-code";

export function customThemeToBlueprintTokens(theme: ThemeAPI, mode: ThemeMode): BlueprintThemeTokens {
    const { version: _version, colors, components: _components, shadow: _shadow, ...otherFields } = theme;
    const themeFields: ThemeTokenFields = {
        ...otherFields,
        colors: colors && { ...colors, chart: chartColorsByPosition(colors.chart) },
    };
    const tokens = { ...collectTokens(THEME_TOKEN_MAP, themeFields, mode), ...shadowTokens(theme, mode) };

    const warningRestColor = tokens["--bp-intent-warning-rest"];
    if (warningRestColor !== undefined) {
        tokens[WARNING_BUTTON_REST_TOKEN] = warningRestColor;
    }
    const linkColor = tokens[LINK_TOKEN];
    if (linkColor !== undefined) {
        tokens[LINK_CODE_TOKEN] = linkColor;
    }
    if (tokens[PRIMARY_TEXT_REST_TOKEN] !== undefined) {
        tokens[FOCUS_COLOR_TOKEN] = FOCUS_COLOR;
    }
    return tokens;
}

/** Keys each palette color by its position, starting at 1, so the token map can look it up. */
function chartColorsByPosition(chart: ThemeChartColors | undefined) {
    return Object.fromEntries((chart?.categorical ?? []).map((color, index) => [index + 1, color]));
}

/** Each value type a theme field can hold, such as a `ThemeColor`, derived from `ThemeTokenFields`. */
type ThemeValue<T = ThemeTokenFields> = {
    [Field in keyof T]-?: NonNullable<T[Field]> extends string | ThemeColor
        ? NonNullable<T[Field]>
        : ThemeValue<NonNullable<T[Field]>>;
}[keyof T];

/**
 * `ThemeTokenFields` or any part of it, indexed by field name so it can be walked alongside a `TokenMap`.
 *
 * `collectTokens` recurses into the theme one field at a time, so each call receives a different part:
 * ```ts
 * // THEME_TOKEN_MAP                     ↔ { borderRadius: "4px", colors: { primary: { … } } }
 * // THEME_TOKEN_MAP.colors              ↔ { primary: { background: { hover: { light, dark } } } }
 * // THEME_TOKEN_MAP.colors.primary      ↔ { background: { hover: { light, dark } } }
 * // ….colors.primary.background         ↔ { hover: { light: "blue", dark: "navy" } }
 * // ….colors.primary.background.hover   = "--bp-intent-primary-hover" → "blue" in light mode
 * ```
 */
interface ThemeFieldsPart {
    readonly [field: string]: ThemeValue | ThemeFieldsPart | undefined;
}

/** Returns the token for each value in `themeFields` that `tokenMap` names. */
function collectTokens(
    tokenMap: TokenMap,
    themeFields: ThemeFieldsPart | undefined,
    mode: ThemeMode,
): Record<ThemeToken, string> {
    const tokens: Record<ThemeToken, string> = {};
    for (const [field, tokenOrMap] of Object.entries(tokenMap)) {
        const themeValue = themeFields?.[field];
        if (typeof tokenOrMap !== "string") {
            Object.assign(
                tokens,
                collectTokens(tokenOrMap, typeof themeValue === "object" ? themeValue : undefined, mode),
            );
        } else if (typeof themeValue === "string") {
            tokens[tokenOrMap] = themeValue;
        } else if (isThemeColor(themeValue)) {
            tokens[tokenOrMap] = themeValue[mode];
        }
    }
    return tokens;
}

export function isThemeColor(value: unknown): value is ThemeColor {
    return isRecord(value) && typeof value.light === "string" && typeof value.dark === "string";
}

export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
