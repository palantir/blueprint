/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { createContext } from "react";

import type { ThemeAPI } from "../../theme/themeApi";

export type ThemeToken = `--bp-${string}` | `--bp6-${string}`;

export type BlueprintThemeTokens = Readonly<Record<ThemeToken, string>>;

export interface BlueprintThemeContextValue {
    tokens: BlueprintThemeTokens | undefined;
    theme: ThemeAPI | undefined;
    /** Whether the subtree resolves `{ light, dark }` colors to their dark values. */
    isDarkMode: boolean;
    /** Whether the subtree is dark and sits inside a theme root applied via `asThemeRoot`. */
    hasDarkThemeRoot: boolean;
}

export const BlueprintThemeContext = createContext<BlueprintThemeContextValue>({
    hasDarkThemeRoot: false,
    isDarkMode: false,
    theme: undefined,
    tokens: undefined,
});
