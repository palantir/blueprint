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
    width: 280,
};
const sampleStyle: React.CSSProperties = {
    backgroundColor: "var(--bp-surface-background-color-default-rest)",
    border: "1px solid var(--bp-surface-border-color-default)",
    padding: 12,
};
const intentColorStyle: React.CSSProperties = { color: "var(--bp-intent-primary-rest)", display: "block" };
const textColorStyle: React.CSSProperties = { color: "var(--bp-typography-color-primary-rest)", display: "block" };
const nestedLightStyle: React.CSSProperties = {
    ...sampleStyle,
    backgroundColor: "var(--bp-palette-white)",
    color: "var(--bp-palette-dark-gray-1)",
    colorScheme: "light",
    display: "flex",
    flexDirection: "column",
    gap: 12,
};
const nestedDarkStyle: React.CSSProperties = {
    ...sampleStyle,
    color: "var(--bp-palette-light-gray-5)",
};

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
    render: args => {
        const theme = makeTheme(args);
        return (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                <ThemeProvider theme={theme}>
                    <ThemeScenario isDarkMode={false} />
                </ThemeProvider>
                <ThemeProvider isDarkMode={true} theme={theme}>
                    <ThemeScenario isDarkMode={true} />
                </ThemeProvider>
            </div>
        );
    },
} satisfies Meta<ThemeCascadeArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NestedDarkRoot: Story = {};

export const DarkLightDarkNesting: Story = {
    render: args => {
        const theme = makeTheme(args);
        return (
            <ThemeProvider isDarkMode={true} theme={theme}>
                <DarkOuterSection />
            </ThemeProvider>
        );
    },
};

function DarkOuterSection() {
    const tokens = useBlueprintThemeTokens("dark");
    return (
        <div
            className={Classes.THEME_ROOT}
            data-bp-color-scheme="dark"
            style={{ ...tokens, ...panelStyle, width: 400 }}
        >
            <strong>Outer dark container</strong>
            <ColorSample label="Outer dark" />
            <LightSection />
        </div>
    );
}

function LightSection() {
    const tokens = useBlueprintThemeTokens("light");
    return (
        <div className={Classes.THEME_ROOT} data-bp-color-scheme="light" style={{ ...tokens, ...nestedLightStyle }}>
            <strong>Nested light section</strong>
            <ColorSample label="Light" />
            <DarkInnerSection />
        </div>
    );
}

function DarkInnerSection() {
    const tokens = useBlueprintThemeTokens("dark");
    return (
        <div className={Classes.THEME_ROOT} data-bp-color-scheme="dark" style={{ ...tokens, ...nestedDarkStyle }}>
            <ColorSample label="Dark inside light" />
        </div>
    );
}

function ThemeScenario({ isDarkMode }: { isDarkMode: boolean }) {
    const tokens = useBlueprintThemeTokens();
    return (
        <div
            className={isDarkMode ? Classes.THEME_ROOT + " " + Classes.DARK : Classes.THEME_ROOT}
            data-bp-color-scheme={isDarkMode ? "dark" : "light"}
            style={{ ...tokens, ...panelStyle }}
        >
            <strong>{isDarkMode ? "Dark provider" : "Light provider"}</strong>
            <ColorSample label="Provider root" />
            <div className={Classes.DARK} style={sampleStyle}>
                <ColorSample label="Nested Classes.DARK" />
            </div>
            <div data-bp-color-scheme="dark" style={sampleStyle}>
                <ColorSample label="Nested data-bp-color-scheme=dark" />
            </div>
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
