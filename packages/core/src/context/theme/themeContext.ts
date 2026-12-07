/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { createContext } from "react";

import type { ThemeAPI, ThemeMode } from "../../theme/themeApi";

export type ThemeToken = `--bp-${string}` | `--bp6-${string}`;

export type BlueprintThemeTokens = Readonly<Record<ThemeToken, string>>;

export interface BlueprintThemeContextValue {
    tokens: BlueprintThemeTokens | undefined;
    darkColorTokens: BlueprintThemeTokens | undefined;
    mode?: ThemeMode;
    scopeId: string | undefined;
    theme: ThemeAPI | undefined;
}

export const BlueprintThemeContext = createContext<BlueprintThemeContextValue>({
    darkColorTokens: undefined,
    mode: "light",
    scopeId: undefined,
    theme: undefined,
    tokens: undefined,
});
