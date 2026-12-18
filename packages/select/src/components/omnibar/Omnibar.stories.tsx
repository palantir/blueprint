/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { storybookLayoutDecorator } from "@storybook-common";
import { useArgs, useCallback } from "storybook/preview-api";

import { Button } from "@blueprintjs/core";

import { type Film, filterFilm, renderFilm, TOP_100_FILMS } from "../../__examples__";

import { Omnibar, type OmnibarProps } from "./omnibar";

const meta: Meta<typeof Omnibar<Film>> = {
    title: "Select/Omnibar",
    component: Omnibar<Film>,
    decorators: [storybookLayoutDecorator],
    args: {
        isOpen: true,
        items: TOP_100_FILMS,
        itemPredicate: filterFilm,
        itemRenderer: renderFilm,
        query: "the",
        overlayProps: { transitionDuration: 0, transitionName: "no-transition" },
    },
    argTypes: {
        isOpen: { control: "boolean" },
        query: { control: "text" },
        items: { table: { disable: true } },
        itemPredicate: { table: { disable: true } },
        itemRenderer: { table: { disable: true } },
        overlayProps: { table: { disable: true } },
        onItemSelect: { action: "itemSelected" },
    },
} satisfies Meta<typeof Omnibar<Film>>;

export default meta;
type Story = StoryObj<typeof meta>;

function OmnibarStoryRender(args: OmnibarProps<Film>) {
    const [, updateArgs] = useArgs();
    const handleOpen = useCallback(() => updateArgs({ isOpen: true }), [updateArgs]);
    const handleClose = useCallback(() => updateArgs({ isOpen: false }), [updateArgs]);
    const handleQueryChange = useCallback((query: string) => updateArgs({ query }), [updateArgs]);

    return (
        <>
            <Button text="Open Omnibar" onClick={handleOpen} />
            <Omnibar<Film>
                {...args}
                onQueryChange={handleQueryChange}
                overlayProps={{ ...args.overlayProps, onClose: handleClose }}
            />
        </>
    );
}

/**
 * An open omnibar with a query, filtered results, and the first result active.
 */
export const Default: Story = {
    render: OmnibarStoryRender,
};
