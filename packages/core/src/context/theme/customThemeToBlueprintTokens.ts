/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { ThemeAPI, ThemeColor, ThemeMode } from "../../theme/themeApi";

import type { BlueprintThemeTokens, ThemeToken } from "./themeContext";
import { THEME_TOKEN_MAP, type TokenMap } from "./themeTokenMap";

/** The warning button reads its own token, which `:root` derives once from the warning intent token. */
const WARNING_BUTTON_REST_TOKEN = "--bp6-button-warning-rest";

export function customThemeToBlueprintTokens(theme: ThemeAPI, mode: ThemeMode): BlueprintThemeTokens {
    const { version: _version, ...themeFields } = theme;
    const tokens = collectTokens(THEME_TOKEN_MAP, themeFields, mode);

    const warningRestColor = tokens["--bp-intent-warning-rest"];
    if (warningRestColor !== undefined) {
        tokens[WARNING_BUTTON_REST_TOKEN] = warningRestColor;
    }
    return tokens;
}

export function customThemeToBlueprintLightDarkTokens(
    theme: ThemeAPI,
    mode: ThemeMode,
    supportsLightDark: boolean,
): BlueprintThemeTokens {
    const { version: _version, ...themeFields } = theme;
    const tokens = collectTokens(THEME_TOKEN_MAP, themeFields, supportsLightDark ? "light-dark" : mode);

    const warningRestColor = theme.colors?.warning?.background?.rest?.[mode];
    if (warningRestColor !== undefined) {
        tokens[WARNING_BUTTON_REST_TOKEN] = warningRestColor;
    }
    return tokens;
}

export function hasThemeColorOverrides(theme: ThemeAPI): boolean {
    return Object.keys(collectTokens(THEME_TOKEN_MAP.colors, theme.colors, "light")).length > 0;
}

/** Each value type a theme field can hold, such as a `ThemeColor`, derived from `ThemeAPI`. */
type ThemeValue<T = Omit<ThemeAPI, "version">> = {
    [Field in keyof T]-?: NonNullable<T[Field]> extends string | ThemeColor
        ? NonNullable<T[Field]>
        : ThemeValue<NonNullable<T[Field]>>;
}[keyof T];

/**
 * `ThemeFields` or any part of it, indexed by field name so it can be walked alongside a `TokenMap`.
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
    mode: ThemeMode | "light-dark",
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
            tokens[tokenOrMap] =
                mode === "light-dark"
                    ? "light-dark(" + themeValue.light + ", " + themeValue.dark + ")"
                    : themeValue[mode];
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
