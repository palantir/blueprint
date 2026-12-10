/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { storybookLayoutDecorator, StoryLabel } from "@storybook-common";

import { Flex } from "@blueprintjs/labs";

import { Classes } from "../../common";
import { Button } from "../button/buttons";
import { Link } from "../link/link";
import { Tooltip } from "../tooltip/tooltip";

import { Code, Pre } from "./html";

const meta: Meta<typeof Code> = {
    title: "Core/Code",
    component: Code,
    decorators: [storybookLayoutDecorator],
    tags: ["autodocs"],
    args: {
        children: "const theme = getTheme();",
    },
    argTypes: {
        children: {
            control: "text",
        },
    },
} satisfies Meta<typeof Code>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Inline code.
 */
export const Default: Story = {};

/**
 * Contexts that restyle code: links, code blocks, running text (rendered Markdown, which uses plain HTML elements),
 * and tooltips, which use the opposite theme's background.
 */
export const ContextExample: Story = {
    name: "Context",
    render: args => (
        <Flex flexDirection="column" gap={4}>
            <div>
                <StoryLabel title="In link" />
                <Link href="#code">
                    <Code {...args} />
                </Link>
            </div>
            <div>
                <StoryLabel title="Code block" />
                <Flex flexDirection="column" gap={2}>
                    <Pre>{args.children}</Pre>
                    <Pre>
                        <Code {...args} />
                    </Pre>
                </Flex>
            </div>
            <div>
                <StoryLabel title="Running text" />
                {/* eslint-disable @blueprintjs/html-components -- Rendered Markdown produces plain <code> and <pre>,
                    which only RUNNING_TEXT styles. Code and Pre add their own classes, so they would stay styled
                    even if the RUNNING_TEXT styles broke. */}
                <div className={Classes.RUNNING_TEXT}>
                    <p>
                        Call <code>{args.children}</code> before rendering.
                    </p>
                    <pre>
                        <code>{args.children}</code>
                    </pre>
                </div>
                {/* eslint-enable @blueprintjs/html-components */}
            </div>
            {/* Reserve space so the open tooltip stays within the snapshot bounds */}
            <div style={{ paddingBottom: 60 }}>
                <StoryLabel title="In tooltip" />
                <Tooltip
                    content={
                        <span>
                            Run <Code {...args} />
                        </span>
                    }
                    isOpen={true}
                    placement="bottom-start"
                >
                    <Button text="Target" />
                </Tooltip>
            </div>
        </Flex>
    ),
};
