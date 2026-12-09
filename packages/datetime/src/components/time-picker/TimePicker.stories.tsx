/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { storybookLayoutDecorator } from "@storybook-common";

import { TimePrecision } from "../../common";

import { TimePicker } from "./timePicker";

const meta: Meta<typeof TimePicker> = {
    title: "Datetime/TimePicker",
    component: TimePicker,
    decorators: [storybookLayoutDecorator],
    tags: ["autodocs"],
    args: {
        defaultValue: new Date(2026, 0, 12, 14, 30, 15),
        precision: TimePrecision.MINUTE,
        showArrowButtons: false,
        useAmPm: false,
        disabled: false,
        selectAllOnFocus: false,
    },
    argTypes: {
        precision: {
            control: "select",
            options: Object.values(TimePrecision),
        },
        showArrowButtons: { control: "boolean" },
        useAmPm: { control: "boolean" },
        disabled: { control: "boolean" },
        selectAllOnFocus: { control: "boolean" },
        onChange: { action: "changed" },
        defaultValue: { table: { disable: true } },
    },
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A basic time picker with minute precision.
 */
export const Default: Story = {};

/**
 * Use the `showArrowButtons` prop to render buttons that increment and decrement each unit.
 */
export const ArrowButtonsExample: Story = {
    name: "Arrow buttons",
    args: { showArrowButtons: true },
    argTypes: {
        showArrowButtons: { table: { disable: true } },
    },
};

/**
 * Use the `useAmPm` prop to show a 12-hour clock with an AM/PM select.
 */
export const AmPmExample: Story = {
    name: "AM/PM",
    args: { useAmPm: true },
    argTypes: {
        useAmPm: { table: { disable: true } },
    },
};

/**
 * Use the `disabled` prop to make the time picker non-interactive.
 */
export const DisabledExample: Story = {
    name: "Disabled",
    args: { disabled: true, showArrowButtons: true, useAmPm: true },
    argTypes: {
        disabled: { table: { disable: true } },
    },
};

/**
 * An out-of-range value shows the danger intent until the input loses focus.
 */
export const InvalidExample: Story = {
    name: "Invalid",
    play: async ({ canvas, userEvent }) => {
        const hours = canvas.getByLabelText("hours (24hr clock)");
        await userEvent.clear(hours);
        await userEvent.type(hours, "99");
    },
};

/**
 * Interactive playground with all props togglable via Storybook controls.
 */
export const Playground: Story = {};
