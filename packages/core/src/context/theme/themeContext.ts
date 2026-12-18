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
    isDarkMode: boolean;
    /** Whether this or an enclosing theme sets `shadow` or `components`, which need the `Classes.NEXT` styles. */
    usesNextStyles: boolean;
}

export const BlueprintThemeContext = createContext<BlueprintThemeContextValue>({
    isDarkMode: false,
    theme: undefined,
    tokens: undefined,
    usesNextStyles: false,
});
