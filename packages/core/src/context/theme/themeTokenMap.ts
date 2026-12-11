/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import {
    THEME_INTENT_STATES,
    THEME_INTENTS,
    type ThemeAPI,
    type ThemeColor,
    type ThemeIntentColors,
    type ThemeMode,
} from "../../theme/themeApi";

import type { ThemeToken } from "./themeContext";

/** Names the token each theme field sets, so adding a field without a token fails to compile. */
type ThemeTokenMap<T> = {
    readonly [Key in keyof T]-?: NonNullable<T[Key]> extends ThemeColor
        ? ThemeToken
        : ThemeTokenMap<NonNullable<T[Key]>>;
};

/** `THEME_TOKEN_MAP`, or any part of it: each field holds a token or another map. */
export interface TokenMap {
    readonly [field: string]: ThemeToken | TokenMap;
}

/** The Blueprint token each `ThemeAPI` field sets, in the same shape as `ThemeAPI`. */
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
        text: { muted: "--bp-typography-color-muted" },
    },
    fontFamily: "--bp-typography-family-default",
} as const satisfies ThemeTokenMap<Omit<ThemeAPI, "version">>;

export function themeColorVariable(token: ThemeToken, mode: ThemeMode): `--bp6-theme-${string}` {
    return `--bp6-theme-${token.slice(5)}-${mode}`;
}

function fromKeys<Key extends string, T>(keys: readonly Key[], createValue: (key: Key) => T): Record<Key, T> {
    // Every key receives a value, so the record is complete.
    return Object.fromEntries(keys.map(key => [key, createValue(key)])) as Record<Key, T>;
}
