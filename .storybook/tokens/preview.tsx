/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Decorator } from "@storybook/react-vite";
import { addons, useCallback, useEffect, useMemo, useRef } from "storybook/preview-api";

import { BlueprintProvider, Classes, Colors, useBlueprintThemeTokens } from "@blueprintjs/core";

import {
    DIRECT_CSS_TOKEN_NAMES,
    getActiveTheme,
    normalizeTokenOverrides,
    toBlueprintTheme,
    TOKEN_CONFIG,
    TOKEN_NAMES,
    TOKEN_VALUES_REQUESTED,
    TOKEN_VALUES_UPDATED,
    type TokenName,
    type TokenValues,
    type TokenValuesRequest,
    type TokenValuesUpdate,
} from "./tokens";

// Wait two frames for Storybook's theme decorator to update the body class before reading computed token values.
// Track both callbacks so a superseded update or unmount can cancel whichever frame is pending.
interface PublishFrameIds {
    first?: number;
    second?: number;
}

export const withTokens: Decorator = function WithTokens(Story, { globals, id }) {
    const activeTheme = getActiveTheme(globals.theme);
    const themeTokenOverrides = useMemo(
        () => normalizeTokenOverrides(globals.tokenOverrides),
        [globals.tokenOverrides],
    );
    const tokenOverrides = themeTokenOverrides[activeTheme];
    const theme = useMemo(() => toBlueprintTheme(tokenOverrides), [tokenOverrides]);
    const themeRootRef = useRef<HTMLDivElement | null>(null);
    const publishFrameIds = useRef<PublishFrameIds>({});
    const channel = addons.getChannel();
    const scheduleTokenValuesUpdate = useCallback(() => {
        cancelScheduledPublish(publishFrameIds.current);
        publishFrameIds.current.first = window.requestAnimationFrame(() => {
            publishFrameIds.current.first = undefined;
            publishFrameIds.current.second = window.requestAnimationFrame(() => {
                publishFrameIds.current.second = undefined;
                if (themeRootRef.current === null) {
                    return;
                }
                channel.emit(TOKEN_VALUES_UPDATED, {
                    storyId: id,
                    theme: activeTheme,
                    values: readResolvedTokenValues(themeRootRef.current),
                } satisfies TokenValuesUpdate);
            });
        });
    }, [activeTheme, channel, id]);

    useEffect(() => {
        const previousBackground = document.body.style.backgroundColor;
        document.body.style.backgroundColor = activeTheme === "dark" ? Colors.BLACK : Colors.WHITE;
        return () => {
            document.body.style.backgroundColor = previousBackground;
        };
    }, [activeTheme]);

    useEffect(() => {
        const style = document.body.style;
        const previous = DIRECT_CSS_TOKEN_NAMES.map(name => ({
            name,
            priority: style.getPropertyPriority(name),
            value: style.getPropertyValue(name),
        }));

        for (const name of DIRECT_CSS_TOKEN_NAMES) {
            const override = tokenOverrides[name];
            if (override !== undefined) {
                style.setProperty(name, override);
            }
        }

        return () => {
            for (const { name, priority, value } of previous) {
                if (value === "") {
                    style.removeProperty(name);
                } else {
                    style.setProperty(name, value, priority);
                }
            }
        };
    }, [tokenOverrides]);

    useEffect(
        function publishTokenValuesOnRequest() {
            const frameIds = publishFrameIds.current;
            const handleRequest = (request: TokenValuesRequest) => {
                if (request.storyId === id && request.theme === activeTheme) {
                    scheduleTokenValuesUpdate();
                }
            };
            channel.on(TOKEN_VALUES_REQUESTED, handleRequest);
            return () => {
                channel.off(TOKEN_VALUES_REQUESTED, handleRequest);
                cancelScheduledPublish(frameIds);
            };
        },
        [activeTheme, channel, id, scheduleTokenValuesUpdate],
    );

    useEffect(() => {
        scheduleTokenValuesUpdate();
    }, [scheduleTokenValuesUpdate, tokenOverrides]);

    return (
        <BlueprintProvider isDarkMode={activeTheme === "dark"} theme={theme}>
            <StorybookThemeRoot rootRef={themeRootRef}>
                <Story />
            </StorybookThemeRoot>
        </BlueprintProvider>
    );
};

function StorybookThemeRoot({ children, rootRef }: { children: React.ReactNode; rootRef: React.Ref<HTMLDivElement> }) {
    const tokens = useBlueprintThemeTokens();
    // The wrapper must not change Storybook's centered or fullscreen layout.
    return (
        <div className={Classes.THEME_ROOT} ref={rootRef} style={{ display: "contents", ...tokens }}>
            {children}
        </div>
    );
}

function readResolvedTokenValues(root: HTMLDivElement): TokenValues {
    const rootStyle = window.getComputedStyle(root);
    const colorProbe = document.createElement("span");
    colorProbe.setAttribute("aria-hidden", "true");
    Object.assign(colorProbe.style, {
        pointerEvents: "none",
        position: "fixed",
        visibility: "hidden",
    });
    root.appendChild(colorProbe);

    const canvas = document.createElement("canvas");
    canvas.height = 1;
    canvas.width = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });

    try {
        return Object.fromEntries(
            TOKEN_NAMES.map(name => {
                const editor = TOKEN_CONFIG[name];
                const value =
                    editor.type === "color"
                        ? readColorTokenValue(name, colorProbe, context)
                        : rootStyle.getPropertyValue(name).trim();
                return [name, value || editor.defaultCssValue || ""];
            }),
        ) as TokenValues;
    } finally {
        colorProbe.remove();
    }
}

function readColorTokenValue(
    name: TokenName,
    colorProbe: HTMLSpanElement,
    context: CanvasRenderingContext2D | null,
): string {
    colorProbe.style.color = "";
    colorProbe.style.color = `var(${name})`;
    const color = window.getComputedStyle(colorProbe).color;
    if (context === null) {
        return color;
    }

    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    const channels = [red, green, blue, ...(alpha === 255 ? [] : [alpha])];
    return `#${channels.map(toHexChannel).join("")}`;
}

function toHexChannel(channel: number): string {
    return channel.toString(16).padStart(2, "0");
}

function cancelScheduledPublish(frameIds: PublishFrameIds): void {
    if (frameIds.first !== undefined) {
        window.cancelAnimationFrame(frameIds.first);
        frameIds.first = undefined;
    }
    if (frameIds.second !== undefined) {
        window.cancelAnimationFrame(frameIds.second);
        frameIds.second = undefined;
    }
}
