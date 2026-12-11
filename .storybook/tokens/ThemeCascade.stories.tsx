/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";

import { Classes, type ThemeAPI, ThemeProvider, useBlueprintThemeTokens } from "@blueprintjs/core";

interface ThemeCascadeArgs {
    darkColor: string;
    lightColor: string;
}

const panelStyle: React.CSSProperties = {
    backgroundColor: "var(--bp-surface-background-color-default-rest)",
    color: "var(--bp-typography-color-default-rest)",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: 16,
    width: 320,
};
const contentStyle: React.CSSProperties = {
    backgroundColor: "var(--bp-surface-background-color-default-rest)",
    border: "1px solid var(--bp-surface-border-color-default)",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: 12,
};
const intentColorStyle: React.CSSProperties = { color: "var(--bp-intent-primary-rest)", display: "block" };
const textColorStyle: React.CSSProperties = { color: "var(--bp-typography-color-primary-rest)", display: "block" };

function makeTheme({ darkColor, lightColor }: ThemeCascadeArgs): ThemeAPI {
    return {
        version: 1,
        colors: {
            primary: {
                background: { rest: { dark: darkColor, light: lightColor } },
                text: { rest: { dark: darkColor, light: lightColor } },
            },
        },
    };
}

const meta = {
    title: "Theming/Theme cascade",
    args: { darkColor: "#ff9f43", lightColor: "#d036a3" },
    argTypes: { darkColor: { control: "color" }, lightColor: { control: "color" } },
} satisfies Meta<ThemeCascadeArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DarkModule: Story = {
    render: args => (
        <ThemeProvider isDarkMode={true} theme={makeTheme(args)}>
            <ModuleRoot isDarkMode={true} label="Dark module">
                <DarkBoundary label="Module content" />
            </ModuleRoot>
        </ThemeProvider>
    ),
};

export const DarkSectionInsideLightModule: Story = {
    render: args => {
        const theme = makeTheme(args);
        return (
            <ThemeProvider isDarkMode={false} theme={theme}>
                <ModuleRoot label="Light module">
                    <div style={contentStyle}>
                        <ColorSample label="Module content" />
                        <ThemeProvider isDarkMode={true} theme={theme}>
                            <DarkBoundary label="Dark section" />
                        </ThemeProvider>
                    </div>
                </ModuleRoot>
            </ThemeProvider>
        );
    },
};

function ModuleRoot({
    label,
    isDarkMode = false,
    children,
}: {
    label: string;
    isDarkMode?: boolean;
    children: React.ReactNode;
}) {
    const tokens = useBlueprintThemeTokens();
    return (
        <div
            className={isDarkMode ? `${Classes.THEME_ROOT} ${Classes.DARK}` : Classes.THEME_ROOT}
            style={{ ...tokens, ...panelStyle }}
        >
            <strong>{label}</strong>
            <ColorSample label="Outer module theme style" />
            {children}
        </div>
    );
}

function DarkBoundary({ label }: { label: string }) {
    const tokens = useBlueprintThemeTokens();
    return (
        <div className={Classes.DARK} style={{ ...tokens, ...contentStyle }}>
            <ColorSample label={label} />
        </div>
    );
}

function ColorSample({ label }: { label: string }) {
    return (
        <div>
            <span>{label}</span>
            <span style={intentColorStyle}>Intent primary rest</span>
            <span style={textColorStyle}>Typography primary rest</span>
        </div>
    );
}
