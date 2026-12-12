/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { createContext } from "react";

import type { ThemeAPI, ThemeMode } from "../../theme/themeApi";

export type ThemeToken = `--bp-${string}` | `--bp6-${string}`;

export type BlueprintThemeTokens = Readonly<Record<ThemeToken, string>>;

export interface BlueprintThemeContextValue {
    tokens: BlueprintThemeTokens | undefined;
    mode?: ThemeMode;
    theme: ThemeAPI | undefined;
}

export const BlueprintThemeContext = createContext<BlueprintThemeContextValue>({ theme: undefined, tokens: undefined });
