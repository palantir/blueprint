/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { Intent } from "../common/intent";

/** Internal: the provider builds its token map from this list. Theme tokens name the `Intent.NONE` intent `default`. */
export const THEME_INTENTS = ["default", Intent.PRIMARY, Intent.SUCCESS, Intent.WARNING, Intent.DANGER] as const;

export type ThemeIntent = (typeof THEME_INTENTS)[number];

/** Internal: the provider builds its token map from this list. */
export const THEME_INTENT_STATES = ["rest", "hover", "active", "disabled"] as const;

export type ThemeIntentState = (typeof THEME_INTENT_STATES)[number];

/** A CSS color for each mode. A mode-independent color repeats the same value for light and dark. */
export type ThemeColor = {
    light: string;
    dark: string;
};

/** Selects which value of each `ThemeColor` pair applies. */
export type ThemeMode = keyof ThemeColor;

export type ThemeStateColors = Partial<Record<ThemeIntentState, ThemeColor>>;

export type ThemeIntentColors = {
    /** Background color of filled intent elements, such as buttons, for each state. */
    background?: ThemeStateColors;
    /** Text and icon color shown on the filled intent background. */
    foreground?: ThemeColor;
    /** Intent-colored text and icons, such as minimal buttons and links, for each state. */
    text?: ThemeStateColors;
};

export type ThemeColors = Partial<Record<ThemeIntent, ThemeIntentColors>> & {
    /** Text colors that are not tied to an intent. */
    text?: { muted?: ThemeColor };
};

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * A versioned theme covering both color modes. Consumers set `Classes.THEME_ROOT` and `data-bp-color-scheme` on each content root
 * to select a color; `isDarkMode` selects the mode for portals created by the provider.
 */
export interface ThemeAPI {
    version: 1;
    borderRadius?: string;
    fontFamily?: string;
    colors?: ThemeColors;
}
