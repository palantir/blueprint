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
}

export const BlueprintThemeContext = createContext<BlueprintThemeContextValue>({
    isDarkMode: false,
    theme: undefined,
    tokens: undefined,
});
