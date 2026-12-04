/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";

import { BlueprintProvider, Classes, type ThemeAPI, useBlueprintThemeTokens } from "@blueprintjs/core";

interface ThemeCascadeArgs {
    overrideColor: string;
}

const darkRootStyle: React.CSSProperties = {
    backgroundColor: "var(--bp-surface-background-color-default-rest)",
    color: "var(--bp-typography-color-default-rest)",
    padding: 20,
    width: 240,
};
const intentColorStyle: React.CSSProperties = { color: "var(--bp-intent-primary-rest)", display: "block" };
const textColorStyle: React.CSSProperties = { color: "var(--bp-typography-color-primary-rest)", display: "block" };

const meta = {
    title: "Theming/Theme cascade",
    args: { overrideColor: "#ff66cc" },
    argTypes: { overrideColor: { control: "color" } },
    render: ({ overrideColor }) => {
        const theme: ThemeAPI = {
            version: 1,
            colors: {
                primary: {
                    background: {
                        rest: { dark: overrideColor, light: overrideColor },
                    },
                    text: {
                        rest: { dark: overrideColor, light: overrideColor },
                    },
                },
            },
        };
        return (
            <BlueprintProvider isDarkMode={true} theme={theme}>
                <ThemeCascade />
            </BlueprintProvider>
        );
    },
} satisfies Meta<ThemeCascadeArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NestedDarkRoot: Story = {};

function ThemeCascade() {
    const tokens = useBlueprintThemeTokens();
    return (
        <div className={Classes.THEME_ROOT} style={{ ...tokens, display: "flex", flexWrap: "wrap", gap: 16 }}>
            <div className={Classes.DARK} style={darkRootStyle}>
                <p>Override on ancestor</p>
                <span style={intentColorStyle}>Intent primary rest</span>
                <span style={textColorStyle}>Typography primary rest</span>
            </div>
            <div className={Classes.DARK} style={{ ...tokens, ...darkRootStyle }}>
                <p>Override reapplied on dark root</p>
                <span style={intentColorStyle}>Intent primary rest</span>
                <span style={textColorStyle}>Typography primary rest</span>
            </div>
        </div>
    );
}
