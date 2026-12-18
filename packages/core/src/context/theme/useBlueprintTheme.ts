/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useContext } from "react";

import { Classes } from "../../common";
import type { ThemeAPI } from "../../theme/themeApi";

import { BlueprintThemeContext, type BlueprintThemeTokens } from "./themeContext";

/** Returns overrides for the current subtree, layered over enclosing providers, or undefined when none are active. */
export function useBlueprintThemeTokens(): BlueprintThemeTokens | undefined {
    return useContext(BlueprintThemeContext).tokens;
}

/**
 * Returns the class names for a theme root: `Classes.THEME_ROOT`, plus `Classes.NEXT` when this or an enclosing theme
 * sets `shadow` or `components`. Portals apply them automatically.
 */
export function useBlueprintThemeClassName(): string {
    return useContext(BlueprintThemeContext).usesNextStyles
        ? `${Classes.THEME_ROOT} ${Classes.NEXT}`
        : Classes.THEME_ROOT;
}

/** Returns the validated theme selected for this Blueprint version, preserving the input object's identity and extra fields. */
export function useBlueprintThemeValue(): ThemeAPI | undefined {
    return useContext(BlueprintThemeContext).theme;
}
