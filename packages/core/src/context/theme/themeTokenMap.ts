/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import {
    THEME_CHART_POSITIONS,
    THEME_INTENT_STATES,
    THEME_INTENTS,
    type ThemeAPI,
    type ThemeChartPosition,
    type ThemeColor,
    type ThemeColors,
    type ThemeIntentColors,
} from "../../theme/themeApi";

import type { ThemeToken } from "./themeContext";

/** Names the token each theme field sets, so adding a field without a token fails to compile. */
type ThemeTokenMap<T> = {
    readonly [Key in keyof T]-?: NonNullable<T[Key]> extends ThemeColor
        ? ThemeToken
        : ThemeTokenMap<NonNullable<T[Key]>>;
};

/** The `ThemeAPI` fields that set tokens, with the chart palette keyed by position instead of listed in order. */
export type ThemeTokenFields = Omit<ThemeAPI, "version" | "colors"> & {
    colors?: Omit<ThemeColors, "chart"> & { chart?: Partial<Record<ThemeChartPosition, ThemeColor>> };
};

/** `THEME_TOKEN_MAP`, or any part of it: each field holds a token or another map. */
export interface TokenMap {
    readonly [field: string]: ThemeToken | TokenMap;
}

/** The Blueprint token each `ThemeAPI` field sets, in the same shape as `ThemeTokenFields`. */
export const THEME_TOKEN_MAP = {
    borderRadius: "--bp-surface-border-radius",
    colors: {
        ...fromKeys(
            THEME_INTENTS,
            (intent): ThemeTokenMap<ThemeIntentColors> => ({
                background: fromKeys(THEME_INTENT_STATES, state => `--bp-intent-${intent}-${state}` as const),
                foreground: `--bp-intent-${intent}-foreground`,
                text: fromKeys(THEME_INTENT_STATES, state => `--bp-typography-color-${intent}-${state}` as const),
            }),
        ),
        background: {
            app: "--bp-surface-app-background-color",
            container: "--bp-surface-container-background-color",
            panel: "--bp-surface-panel-background-color",
        },
        chart: fromKeys(THEME_CHART_POSITIONS, position => `--bp-chart-categorical-${position}` as const),
        text: { muted: "--bp-typography-color-muted" },
    },
    fontFamily: "--bp-typography-family-default",
} as const satisfies ThemeTokenMap<ThemeTokenFields>;

function fromKeys<Key extends PropertyKey, T>(keys: readonly Key[], createValue: (key: Key) => T): Record<Key, T> {
    // Every key receives a value, so the record is complete.
    return Object.fromEntries(keys.map(key => [key, createValue(key)])) as Record<Key, T>;
}
