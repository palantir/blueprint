/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { storybookLayoutDecorator } from "@storybook-common";

import { DatePicker } from "./datePicker";

const meta: Meta<typeof DatePicker> = {
    title: "Datetime/DatePicker",
    component: DatePicker,
    decorators: [storybookLayoutDecorator],
    tags: ["autodocs"],
    args: {
        defaultValue: new Date(2026, 0, 12),
        initialMonth: new Date(2026, 0, 1),
        showActionsBar: true,
        canClearSelection: true,
        highlightCurrentDay: false,
        reverseMonthAndYearMenus: false,
    },
    argTypes: {
        showActionsBar: { control: "boolean" },
        canClearSelection: { control: "boolean" },
        highlightCurrentDay: { control: "boolean" },
        reverseMonthAndYearMenus: { control: "boolean" },
        defaultValue: { table: { disable: true } },
        initialMonth: { table: { disable: true } },
    },
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A basic date picker with a preselected date and the actions bar.
 */
export const Default: Story = {};
