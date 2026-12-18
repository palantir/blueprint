/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import {
    THEME_SHADOW_LEVELS,
    type ThemeAPI,
    type ThemeMode,
    type ThemeShadow,
    type ThemeShadowLevel,
} from "../../theme/themeApi";

import type { ThemeToken } from "./themeContext";
import { THEME_BUTTON_TOKEN_MAP, THEME_SHADOW_TOKEN_MAP } from "./themeTokenMap";

/** One drop shadow layer; lengths are in pixels and `alpha` scales `color`. */
export interface ShadowLayer {
    x: number;
    y: number;
    blur: number;
    spread: number;
    color: string;
    alpha: number;
}

const BLACK = "#111418";
const PURE_BLACK = "#000000";

const layer = (y: number, blur: number, spread: number, alpha: number, color = PURE_BLACK): ShadowLayer => ({
    alpha,
    blur,
    color,
    spread,
    x: 0,
    y,
});

/**
 * The default value of each level, which `color`, `opacity` and `size` scale. Must match `surface.shadow.{level}` in
 * the light and dark surface token sources, which declare the same defaults in CSS.
 */
export const DEFAULT_SHADOW_LEVELS: Readonly<Record<ThemeShadowLevel, Record<ThemeMode, readonly ShadowLayer[]>>> = {
    "2xs": { dark: [layer(0, 10, 0, 0.2)], light: [layer(0, 5, 0, 0.02)] },
    lg: {
        dark: [layer(20, 25, -5, 0.3), layer(10, 30, -5, 0.3)],
        light: [layer(20, 25, -5, 0.1), layer(10, 15, -3, 0.1)],
    },
    md: {
        dark: [layer(4, 6, -4, 0.5), layer(10, 30, -5, 0.5)],
        light: [layer(4, 6, -4, 0.1), layer(10, 15, -3, 0.1)],
    },
    sm: {
        dark: [layer(1, 10, 0, 0.2), layer(1, 10, -1, 0.2)],
        light: [layer(1, 3, 0, 0.1), layer(1, 2, -1, 0.1)],
    },
    xl: { dark: [layer(25, 60, -12, 0.85)], light: [layer(25, 50, -12, 0.3)] },
    xs: { dark: [layer(1, 2, 0, 0.2, BLACK)], light: [layer(1, 2, 0, 0.1, BLACK)] },
};

/** Unless the theme picks a button level, hovered and pressed buttons show `xs` at this multiple of its opacity. */
const BUTTON_HOVER_OPACITY = 2;

/** A transparent shadow that keeps a `box-shadow` list valid where a part draws nothing. */
const NO_SHADOW = "0 0 #0000";

/**
 * Default buttons without the default ring use the default border color, which follows the theme. Dark mode mixes it
 * further toward transparent than the default dark ring (50%), so the unbordered ring stays lighter there too.
 */
const UNBORDERED_BUTTON_RING: Record<ThemeMode, string> = {
    dark: "inset 0 0 0 var(--bp-surface-border-width) color-mix(in srgb, var(--bp-surface-border-color-default) 35%, transparent)",
    light: "inset 0 0 0 var(--bp-surface-border-width) var(--bp-surface-border-color-default)",
};

/**
 * Computes the shadow level tokens and the button ring and shadow tokens for `mode`. A level is emitted only when the
 * theme changes it, so the CSS defaults apply otherwise.
 */
export function shadowTokens({ components, shadow }: ThemeAPI, mode: ThemeMode): Record<ThemeToken, string> {
    const tokens: Record<ThemeToken, string> = {};
    for (const level of THEME_SHADOW_LEVELS) {
        if (changesLevel(shadow, level)) {
            tokens[THEME_SHADOW_TOKEN_MAP.levels[level]] = levelValue(shadow, level, mode);
        }
    }

    const buttonTokens = THEME_BUTTON_TOKEN_MAP.shadow;
    const buttonShadow = components?.button?.shadow;
    if (buttonShadow === "none") {
        tokens[buttonTokens.rest] = NO_SHADOW;
        tokens[buttonTokens.hover] = NO_SHADOW;
        tokens[buttonTokens.darkIntentHover] = NO_SHADOW;
    } else if (buttonShadow !== undefined) {
        const hoverLevel = THEME_SHADOW_LEVELS[THEME_SHADOW_LEVELS.indexOf(buttonShadow) + 1] ?? buttonShadow;
        tokens[buttonTokens.rest] = levelValue(shadow, buttonShadow, mode);
        tokens[buttonTokens.hover] = levelValue(shadow, hoverLevel, mode);
        tokens[buttonTokens.darkIntentHover] = tokens[buttonTokens.hover];
    } else if (changesLevel(shadow, "xs")) {
        const xsOverride = shadow?.levels?.xs?.[mode];
        // An arbitrary value can't have its opacity doubled; stacking it twice comes close for faint shadows.
        tokens[buttonTokens.hover] =
            xsOverride === undefined
                ? scaledLevel(shadow, "xs", mode, BUTTON_HOVER_OPACITY)
                : `${xsOverride}, ${xsOverride}`;
    }

    if (components?.button?.bordered === false) {
        tokens[THEME_BUTTON_TOKEN_MAP.bordered.default] = UNBORDERED_BUTTON_RING[mode];
        tokens[THEME_BUTTON_TOKEN_MAP.bordered.intent] = NO_SHADOW;
    }
    return tokens;
}

function changesLevel(shadow: ThemeShadow | undefined, level: ThemeShadowLevel) {
    if (shadow === undefined) {
        return false;
    }
    const { color, levels, opacity = 1, size = 1 } = shadow;
    return levels?.[level] !== undefined || color !== undefined || opacity !== 1 || size !== 1;
}

/** The value of `level` in `mode`: the theme's override, or the default scaled by `color`, `opacity` and `size`. */
function levelValue(shadow: ThemeShadow | undefined, level: ThemeShadowLevel, mode: ThemeMode) {
    return shadow?.levels?.[level]?.[mode] ?? scaledLevel(shadow, level, mode);
}

function scaledLevel(shadow: ThemeShadow | undefined, level: ThemeShadowLevel, mode: ThemeMode, opacityFactor = 1) {
    const { color, opacity = 1, size = 1 } = shadow ?? {};
    return DEFAULT_SHADOW_LEVELS[level][mode]
        .map(({ alpha, blur, spread, x, y, ...defaultLayer }) => {
            const lengths = [x, y, blur, spread].map(length => `${round(length * size)}px`).join(" ");
            const percent = round(Math.min(alpha * opacity * opacityFactor, 1) * 100);
            return `${lengths} color-mix(in srgb, ${color?.[mode] ?? defaultLayer.color} ${percent}%, transparent)`;
        })
        .join(", ");
}

/** Drops floating-point noise such as `1.2000000000000002`. */
function round(value: number) {
    return Number(value.toFixed(3));
}
