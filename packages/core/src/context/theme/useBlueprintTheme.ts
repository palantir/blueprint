/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useContext, useMemo } from "react";

import type { ThemeAPI, ThemeMode } from "../../theme/themeApi";

import { customThemeToBlueprintTokens } from "./customThemeToBlueprintTokens";
import { BlueprintThemeContext, type BlueprintThemeTokens } from "./themeContext";

/** Returns overrides for the requested mode, or the provider's mode when omitted. */
export function useBlueprintThemeTokens(mode?: ThemeMode): BlueprintThemeTokens | undefined {
    const { mode: providerMode, theme } = useContext(BlueprintThemeContext);
    return useMemo(
        () => (theme === undefined ? undefined : customThemeToBlueprintTokens(theme, mode ?? providerMode ?? "light")),
        [mode, providerMode, theme],
    );
}

/** Returns the validated theme selected for this Blueprint version, preserving the input object's identity and extra fields. */
export function useBlueprintThemeValue(): ThemeAPI | undefined {
    return useContext(BlueprintThemeContext).theme;
}
