/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import classNames from "classnames";

import { Classes, Elevation, Intent } from "../../common";
import { Button } from "../../components/button/buttons";
import { Card } from "../../components/card/card";
import { Code } from "../../components/html/html";
import { Menu } from "../../components/menu/menu";
import { MenuItem } from "../../components/menu/menuItem";
import type { ThemeAPI } from "../../theme/themeApi";

import { ThemeProvider } from "./themeProvider";
import { useBlueprintThemeClassName, useBlueprintThemeTokens } from "./useBlueprintTheme";

const meta: Meta = {
    title: "Core/Theme/Shadows",
    parameters: { layout: "fullscreen" },
};
export default meta;

const sameInBothModes = (value: string) => ({ dark: value, light: value });

const THEMES: ReadonlyArray<{ label: string; theme: ThemeAPI | undefined }> = [
    { label: "No theme", theme: undefined },
    { label: "shadow: {} (defaults)", theme: { shadow: {}, version: 1 } },
    { label: "opacity 0.5, size 1.2", theme: { shadow: { opacity: 0.5, size: 1.2 }, version: 1 } },
    {
        label: "Level overrides, flat unbordered buttons",
        theme: {
            components: { button: { bordered: false, shadow: "none" } },
            shadow: {
                levels: {
                    lg: sameInBothModes("0 1px 1px #00000005, 0 8px 16px -4px #0000000a, 0 24px 32px -8px #0000000f"),
                    md: sameInBothModes("0 1px 1px #00000005, 0 4px 8px -4px #0000000a, 0 16px 24px -8px #0000000f"),
                    sm: sameInBothModes("0 2px 2px #0000000a"),
                },
            },
            version: 1,
        },
    },
    { label: "Button shadow sm", theme: { components: { button: { shadow: "sm" } }, version: 1 } },
];

function ThemeRoot({ children }: React.PropsWithChildren) {
    return (
        <div className={useBlueprintThemeClassName()} style={{ ...useBlueprintThemeTokens(), padding: 16 }}>
            {children}
        </div>
    );
}

function Sample({ label }: { label: string }) {
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
            <strong>{label}</strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Button text="Default" />
                <Button intent={Intent.PRIMARY} text="Primary" />
                <Button intent={Intent.DANGER} text="Danger" />
            </div>
            {Object.values(Elevation).map(elevation => (
                <Card elevation={elevation} key={elevation}>
                    Elevation {elevation}
                </Card>
            ))}
            <Card interactive={true}>Interactive (hover me)</Card>
            <div className={Classes.DIALOG} style={{ margin: 0, padding: 16, width: "auto" }}>
                Dialog
            </div>
            <div className={classNames(Classes.POPOVER, Classes.MINIMAL)}>
                <div className={Classes.POPOVER_CONTENT}>
                    <Menu>
                        <MenuItem text="Popover menu item" />
                        <MenuItem text="Another item" />
                    </Menu>
                </div>
            </div>
        </div>
    );
}

function Row({ isDarkMode }: { isDarkMode: boolean }) {
    return (
        <div
            className={classNames({ [Classes.DARK]: isDarkMode })}
            style={{
                background: isDarkMode ? "#252a31" : "#f6f7f9",
                display: "grid",
                gap: 8,
                gridTemplateColumns: `repeat(${THEMES.length}, minmax(0, 1fr))`,
                padding: 8,
            }}
        >
            {THEMES.map(({ label, theme }) => (
                <ThemeProvider isDarkMode={isDarkMode} key={label} theme={theme}>
                    <ThemeRoot>
                        <Sample label={label} />
                    </ThemeRoot>
                </ThemeProvider>
            ))}
        </div>
    );
}

/** Compares shadow themes side by side in light and dark mode. */
export const Comparison: StoryObj = {
    render: () => (
        <>
            <Row isDarkMode={false} />
            <Row isDarkMode={true} />
        </>
    ),
};

const LINK_THEME: ThemeAPI = { colors: { text: { link: { dark: "#d1b7ff", light: "#7961db" } } }, version: 1 };

function LinkSample({ label }: { label: string }) {
    return (
        <p>
            {label}: <a href="#link">a text link</a> and{" "}
            <a href="#code">
                a link with <Code>code</Code>
            </a>
        </p>
    );
}

/** Compares the default link color with `colors.text.link` in light and dark mode. */
export const LinkColor: StoryObj = {
    render: () => (
        <>
            {[false, true].map(isDarkMode => (
                <div
                    className={classNames({ [Classes.DARK]: isDarkMode })}
                    key={String(isDarkMode)}
                    style={{ background: isDarkMode ? "#252a31" : "#f6f7f9", padding: 16 }}
                >
                    <LinkSample label="Default" />
                    <ThemeProvider isDarkMode={isDarkMode} theme={LINK_THEME}>
                        <ThemeRoot>
                            <LinkSample label="Themed" />
                        </ThemeRoot>
                    </ThemeProvider>
                </div>
            ))}
        </>
    ),
};
