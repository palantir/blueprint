/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import classNames from "classnames";
import { cloneElement, isValidElement, useContext, useEffect, useMemo } from "react";

import { Classes } from "../../common";
import { THEME_PROVIDER_AS_THEME_ROOT_REQUIRES_ELEMENT } from "../../common/errors";
import { isNodeEnv } from "../../common/utils";
import type { ThemeAPI } from "../../theme/themeApi";

import { customThemeToBlueprintTokens, isRecord, isThemeColor } from "./customThemeToBlueprintTokens";
import { mergeThemes } from "./mergeThemes";
import { BlueprintThemeContext, type BlueprintThemeContextValue } from "./themeContext";
import { THEME_TOKEN_MAP, type TokenMap } from "./themeTokenMap";

export type ThemeRepresentations = Readonly<Record<string, unknown>>;

export interface ThemeProviderProps {
    /**
     * Use when authoring overrides against the ThemeAPI type exported by your installed Blueprint version.
     * When both inputs are present, theme takes precedence over themesByVersion. An invalid theme contributes no
     * overrides; themesByVersion is used only when theme is undefined.
     */
    theme?: ThemeAPI;
    /**
     * Use when the receiving Blueprint instance's supported Theme API version is unknown. Provide the available
     * representations keyed by schema version; the receiving provider selects the version it supports.
     */
    themesByVersion?: ThemeRepresentations;
    /**
     * Selects the `dark` value of each light and dark color pair instead of the `light` value.
     *
     * @default the parent provider's mode, or `false` without a parent provider
     */
    isDarkMode?: boolean;
    /**
     * Applies the theme root to the single child element instead of adding a DOM element: merges
     * `Classes.THEME_ROOT`, `Classes.DARK` in dark mode, and the theme tokens into the child's `className` and
     * `style`. The child must render a DOM element that accepts `className` and `style`.
     *
     * @default false
     */
    asThemeRoot?: boolean;
}

type ChildRootProps = Pick<React.HTMLAttributes<HTMLElement>, "className" | "style">;

const THEME_API_VERSION = 1 satisfies ThemeAPI["version"];

/**
 * **Experimental:** the Theme API and `ThemeProvider` may change in upcoming 6.x releases.
 *
 * Supplies converted Blueprint tokens. With `asThemeRoot`, applies them to its single child element; otherwise it
 * adds no DOM and consumers apply them to their existing roots.
 *
 * Use `theme` when authoring overrides against the `ThemeAPI` type exported by your installed Blueprint version.
 * Use `themesByVersion` when the receiving Blueprint instance's supported Theme API version is unknown,
 * such as when a host forwards overrides to an independently deployed widget. Provide representations keyed
 * by schema version; the receiving provider selects the version it supports.
 * When `theme` is defined, it is used exclusively; an invalid value contributes no overrides. The matching
 * `themesByVersion` entry is used only when `theme` is undefined.
 *
 * A nested provider merges its theme over its parent's and inherits the parent's `isDarkMode` when omitted. An
 * invalid or omitted theme leaves the parent's theme in effect; without a parent, it provides no overrides.
 */
export function ThemeProvider({
    asThemeRoot = false,
    children,
    ...props
}: React.PropsWithChildren<ThemeProviderProps>) {
    return (
        <ThemeContextProvider asThemeRoot={asThemeRoot} {...props}>
            {asThemeRoot ? <ThemeRoot>{children}</ThemeRoot> : children}
        </ThemeContextProvider>
    );
}

/**
 * Provides the theme context without rendering the theme root, for composite providers that render other providers
 * between the context and the `ThemeRoot` applied to their children.
 */
export function ThemeContextProvider({
    asThemeRoot = false,
    children,
    theme,
    themesByVersion,
    isDarkMode,
}: React.PropsWithChildren<ThemeProviderProps>) {
    const parent = useContext(BlueprintThemeContext);
    const resolvedIsDarkMode = isDarkMode ?? parent.isDarkMode;

    const contextValue = useMemo<BlueprintThemeContextValue>(() => {
        const selectedTheme = theme === undefined ? themesByVersion?.[THEME_API_VERSION] : theme;
        const validTheme = isThemeValid(selectedTheme) ? selectedTheme : undefined;
        const mergedTheme =
            parent.theme === undefined || validTheme === undefined
                ? (validTheme ?? parent.theme)
                : mergeThemes(parent.theme, validTheme);
        return {
            hasDarkThemeRoot: resolvedIsDarkMode && (asThemeRoot || parent.hasDarkThemeRoot),
            isDarkMode: resolvedIsDarkMode,
            theme: mergedTheme,
            tokens:
                mergedTheme === undefined
                    ? undefined
                    : customThemeToBlueprintTokens(mergedTheme, resolvedIsDarkMode ? "dark" : "light"),
        };
    }, [asThemeRoot, parent.hasDarkThemeRoot, parent.theme, resolvedIsDarkMode, theme, themesByVersion]);

    return <BlueprintThemeContext.Provider value={contextValue}>{children}</BlueprintThemeContext.Provider>;
}

/**
 * Applies the current theme root to the single child element: merges `Classes.THEME_ROOT`, `Classes.DARK` in dark
 * mode, and the theme tokens into its `className` and `style`. Renders other children unchanged and warns.
 */
export function ThemeRoot({ children }: { children?: React.ReactNode }) {
    const { isDarkMode, tokens } = useContext(BlueprintThemeContext);
    const rootElement = isValidElement<ChildRootProps>(children) ? children : undefined;

    useEffect(() => {
        if (!isNodeEnv("production") && rootElement === undefined) {
            console.warn(THEME_PROVIDER_AS_THEME_ROOT_REQUIRES_ELEMENT);
        }
    }, [rootElement]);

    if (rootElement === undefined) {
        return children;
    }
    return cloneElement(rootElement, {
        className: classNames(Classes.THEME_ROOT, { [Classes.DARK]: isDarkMode }, rootElement.props.className),
        style: { ...rootElement.props.style, ...tokens },
    });
}

function isThemeValid(value: unknown): value is ThemeAPI {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
    }

    const theme = value as Record<string, unknown>;
    return (
        theme.version === THEME_API_VERSION &&
        areColorsValid(THEME_TOKEN_MAP.colors, theme.colors) &&
        (theme.borderRadius === undefined || isPixelString(theme.borderRadius)) &&
        (theme.fontFamily === undefined || typeof theme.fontFamily === "string")
    );
}

function isPixelString(value: unknown): value is string {
    return typeof value === "string" && /^(?:0|[1-9]\d*)(?:\.\d+)?px$/.test(value);
}

/** Requires each known field to be absent or well formed; unknown fields are ignored. */
export function areColorsValid(tokenMap: TokenMap, value: unknown): boolean {
    if (value === undefined) {
        return true;
    }
    if (!isRecord(value)) {
        return false;
    }
    return Object.entries(tokenMap).every(([field, tokenOrMap]) =>
        typeof tokenOrMap === "string"
            ? value[field] === undefined || isThemeColor(value[field])
            : areColorsValid(tokenOrMap, value[field]),
    );
}
