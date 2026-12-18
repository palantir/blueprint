/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import {
    THEME_CHART_POSITIONS,
    THEME_INTENT_STATES,
    THEME_INTENTS,
    THEME_SHADOW_LEVELS,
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

/**
 * The `ThemeAPI` color and string fields, with the chart palette keyed by position instead of listed in order.
 * `shadow` and `components` compute their tokens instead, from `THEME_SHADOW_TOKEN_MAP` and `THEME_BUTTON_TOKEN_MAP`.
 */
export type ThemeTokenFields = Omit<ThemeAPI, "version" | "colors" | "shadow" | "components"> & {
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
        text: { link: "--bp-typography-color-link", muted: "--bp-typography-color-muted" },
    },
    fontFamily: "--bp-typography-family-default",
} as const satisfies ThemeTokenMap<ThemeTokenFields>;

/** The tokens the `ThemeAPI` `shadow` field sets. */
export const THEME_SHADOW_TOKEN_MAP = {
    levels: fromKeys(THEME_SHADOW_LEVELS, level => `--bp-surface-shadow-${level}` as const),
} as const satisfies { levels: Record<string, ThemeToken> };

/**
 * The tokens `components.button` sets. Buttons inside a `Classes.NEXT` root fall back to their default ring and drop
 * shadow for each unset token.
 */
export const THEME_BUTTON_TOKEN_MAP = {
    bordered: {
        /** The ring of default buttons. */
        default: "--bp-button-ring",
        /** The ring of solid intent buttons. */
        intent: "--bp-button-intent-ring",
    },
    shadow: {
        /** The drop shadow of hovered dark intent buttons, which otherwise keep their rest shadow. */
        darkIntentHover: "--bp-button-shadow-hover-dark-intent",
        /** The drop shadow when hovered or pressed. Also set when the `shadow` field changes the `xs` level. */
        hover: "--bp-button-shadow-hover",
        /** The drop shadow at rest. */
        rest: "--bp-button-shadow-rest",
    },
} as const satisfies Record<string, Record<string, ThemeToken>>;

function fromKeys<Key extends PropertyKey, T>(keys: readonly Key[], createValue: (key: Key) => T): Record<Key, T> {
    // Every key receives a value, so the record is complete.
    return Object.fromEntries(keys.map(key => [key, createValue(key)])) as Record<Key, T>;
}
