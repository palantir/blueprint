/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { DocsContainer, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import { withThemeByClassName } from "@storybook/addon-themes";
import type { Preview } from "@storybook/react-vite";
import type { PropsWithChildren } from "react";
import { create, themes } from "storybook/theming";

import { BlueprintProvider, Classes, Colors, FocusStyleManager } from "@blueprintjs/core";

import { Icons } from "../packages/icons/src/iconLoader";

import { modes } from "./modes";
import { withTokens } from "./tokens/preview";

FocusStyleManager.onlyShowFocusOnTabs();

Icons.setLoaderOptions({ loader: "all" });

// optionally, load the icons up-front so that future usage does not trigger a network request
await Icons.loadAll();

// Import Blueprint compiled CSS
import "@blueprintjs/core/lib/css/blueprint.css";
import "@blueprintjs/datetime/lib/css/blueprint-datetime.css";
import "@blueprintjs/labs/lib/css/blueprint-labs.css";
import "@blueprintjs/select/lib/css/blueprint-select.css";
import "@blueprintjs/table/lib/css/table.css";

const isDarkTheme = (globals: Record<string, unknown> | undefined) => globals?.theme === "dark";

/** Matches the body background set by the theme decorator below. */
const darkDocsTheme = create({ appContentBg: Colors.BLACK, base: "dark" });

/**
 * Docs pages draw stories on Storybook's own content background rather than the body, so match it to the
 * selected Blueprint theme.
 */
const ThemedDocsContainer = ({ context, ...props }: PropsWithChildren<DocsContainerProps>) => {
    const [story] = context.componentStories();
    const isDark = story != null && isDarkTheme(context.getStoryContext(story).globals);
    return <DocsContainer {...props} context={context} theme={isDark ? darkDocsTheme : themes.light} />;
};

const preview: Preview = {
    parameters: {
        backgrounds: { disable: true },
        chromatic: {
            modes: {
                dark: modes.dark,
                light: modes.light,
            },
        },
        controls: {
            matchers: {
                color: /(background|color)$/i,
                date: /Date$/i,
            },
        },
        docs: {
            codePanel: true,
            container: ThemedDocsContainer,
        },
        layout: "centered",
    },

    decorators: [
        withTokens,
        withThemeByClassName({
            defaultTheme: "light",
            parentSelector: "body",
            themes: {
                dark: `${Classes.THEME_ROOT} ${Classes.DARK}`,
                light: Classes.THEME_ROOT,
            },
        }),
        (Story, context) => {
            const isDark = isDarkTheme(context.globals);
            if (typeof document !== "undefined" && document.body) {
                // Setting dark background based on class
                document.body.style.backgroundColor = isDark ? Colors.BLACK : Colors.WHITE;
            }
            return (
                <BlueprintProvider>
                    <Story />
                </BlueprintProvider>
            );
        },
    ],

    initialGlobals: {
        generatorInputs: {},
        theme: "light",
        tokenOverrides: {
            dark: {},
            light: {},
        },
    },
};

// eslint-disable-next-line import/no-default-export
export default preview;
