/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";

import { BlueprintProvider, Classes, type ThemeAPI, useBlueprintThemeTokens } from "@blueprintjs/core";

interface ThemeCascadeArgs {
    darkOverrideColor: string;
    isDarkMode: boolean;
    lightOverrideColor: string;
}

const panelStyle: React.CSSProperties = {
    backgroundColor: "var(--bp-surface-background-color-default-rest)",
    color: "var(--bp-typography-color-default-rest)",
    padding: 20,
    width: 240,
};
const intentColorStyle: React.CSSProperties = { color: "var(--bp-intent-primary-rest)", display: "block" };
const textColorStyle: React.CSSProperties = { color: "var(--bp-typography-color-primary-rest)", display: "block" };

const meta = {
    title: "Theming/Theme cascade",
    args: { darkOverrideColor: "#ff66cc", isDarkMode: true, lightOverrideColor: "#0066cc" },
    argTypes: { darkOverrideColor: { control: "color" }, lightOverrideColor: { control: "color" } },
    render: ({ darkOverrideColor, isDarkMode, lightOverrideColor }) => {
        const theme: ThemeAPI = {
            version: 1,
            colors: {
                primary: {
                    background: {
                        rest: { dark: darkOverrideColor, light: lightOverrideColor },
                    },
                    text: {
                        rest: { dark: darkOverrideColor, light: lightOverrideColor },
                    },
                },
            },
        };
        return (
            <BlueprintProvider isDarkMode={isDarkMode} theme={theme}>
                <ThemeCascade isDarkMode={isDarkMode} />
            </BlueprintProvider>
        );
    },
} satisfies Meta<ThemeCascadeArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NestedDarkRoot: Story = {};

export const LightWithDarkSubtree: Story = { args: { isDarkMode: false } };

function ThemeCascade({ isDarkMode }: { isDarkMode: boolean }) {
    const tokens = useBlueprintThemeTokens();
    return (
        <div
            className={isDarkMode ? `${Classes.THEME_ROOT} ${Classes.DARK}` : Classes.THEME_ROOT}
            style={{ ...tokens, display: "flex", flexWrap: "wrap", gap: 16 }}
        >
            <div style={panelStyle}>
                <p>Theme root</p>
                <span style={intentColorStyle}>Intent primary rest</span>
                <span style={textColorStyle}>Typography primary rest</span>
            </div>
            <div className={Classes.DARK} style={panelStyle}>
                <p>Nested dark root</p>
                <span style={intentColorStyle}>Intent primary rest</span>
                <span style={textColorStyle}>Typography primary rest</span>
            </div>
        </div>
    );
}
