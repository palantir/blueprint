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
    text?: {
        muted?: ThemeColor;
        /** Text links, at rest and hovered. */
        link?: ThemeColor;
    };
};

/** Internal: the provider builds its shadow tokens from this list. Each sets `--bp-surface-shadow-{level}`. */
export const THEME_SHADOW_LEVELS = ["2xs", "xs", "sm", "md", "lg", "xl"] as const;

/**
 * A drop shadow level, from lightest to heaviest, without the 1px ring that components draw from the border tokens:
 *
 * - `2xs`: elevation 0, such as a default card
 * - `xs`: buttons at rest by default; hovered and pressed buttons double its opacity
 * - `sm`: elevation 1, such as a pressed interactive card
 * - `md`: elevation 2
 * - `lg`: elevation 3, such as dialogs, popovers, menus, dark drawers and hovered interactive cards
 * - `xl`: elevation 4, such as light drawers
 */
export type ThemeShadowLevel = (typeof THEME_SHADOW_LEVELS)[number];

/** A complete CSS `box-shadow` value for each mode, such as `0 2px 2px #0000000a`. */
export type ThemeShadowValue = {
    light: string;
    dark: string;
};

/**
 * Shadows apply to components inside a theme root that carries the class from `useBlueprintThemeClassName()`, which
 * includes `Classes.NEXT` whenever a theme sets this field or `components`. Without `color`, `opacity`, `size` and `levels`, every
 * level keeps Blueprint's default.
 */
export type ThemeShadow = {
    /** Replaces the color of every default shadow layer. The color's own alpha multiplies each layer's opacity. */
    color?: ThemeColor;
    /** Multiplies the opacity of every default shadow layer. `1` keeps it unchanged. */
    opacity?: number;
    /** Multiplies the offsets, blur and spread of every default shadow layer. `1` keeps it unchanged. */
    size?: number;
    /**
     * Replaces a level's value outright, ignoring `color`, `opacity` and `size` for that level. Unless
     * `components.button.shadow` is set, hovered and pressed buttons repeat an `xs` override twice, since its opacity
     * can't be doubled.
     */
    levels?: Partial<Record<ThemeShadowLevel, ThemeShadowValue>>;
};

export type ThemeButton = {
    /**
     * The shadow level of a button at rest; hovered and pressed buttons use the next level up, up to `xl`. `"none"`
     * removes the drop shadow in every state. Unset, buttons use `xs` at rest and `xs` at double opacity when hovered.
     */
    shadow?: "none" | ThemeShadowLevel;
    /**
     * `false` removes the inset ring of solid intent buttons and draws default buttons with the lighter default border
     * color. Defaults to `true`.
     */
    bordered?: boolean;
};

/** Per-component options. They apply inside a theme root with `Classes.NEXT`, which setting this field adds. */
export type ThemeComponents = {
    button?: ThemeButton;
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
    shadow?: ThemeShadow;
    components?: ThemeComponents;
}
