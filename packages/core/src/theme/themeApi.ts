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

export type ThemeBackgroundColors = {
    /** The base canvas content sits on, such as the dialog body. */
    app?: ThemeColor;
    /** An in-flow surface that groups content, such as a card. */
    container?: ThemeColor;
    /** A surface that floats above the canvas, such as a menu or popover. */
    panel?: ThemeColor;
};

/** Internal: the chart palette positions, in order. Each sets `--bp-chart-categorical-{position}`. */
export const THEME_CHART_POSITIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

export type ThemeChartPosition = (typeof THEME_CHART_POSITIONS)[number];

export type ThemeChartColors = {
    /**
     * Ordered categorical series colors, at most 11. Entry `i` sets `--bp-chart-categorical-{i + 1}`; positions
     * past the end of the list keep their defaults.
     */
    categorical?: readonly ThemeColor[];
};

export type ThemeColors = Partial<Record<ThemeIntent, ThemeIntentColors>> & {
    /** Surface backgrounds by role. */
    background?: ThemeBackgroundColors;
    /** Chart series colors. */
    chart?: ThemeChartColors;
    /** Text colors that are not tied to an intent. */
    text?: { muted?: ThemeColor };
};

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * A versioned theme covering both color modes. The provider's `isDarkMode` selects each color's `light` or `dark`
 * value.
 */
export interface ThemeAPI {
    version: 1;
    borderRadius?: string;
    fontFamily?: string;
    colors?: ThemeColors;
}
