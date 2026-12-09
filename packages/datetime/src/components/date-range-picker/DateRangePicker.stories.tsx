/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { storybookLayoutDecorator } from "@storybook-common";

import { DateRangePicker } from "./dateRangePicker";

const meta: Meta<typeof DateRangePicker> = {
    title: "Datetime/DateRangePicker",
    component: DateRangePicker,
    decorators: [storybookLayoutDecorator],
    tags: ["autodocs"],
    args: {
        defaultValue: [new Date(2026, 0, 12), new Date(2026, 0, 20)],
        initialMonth: new Date(2026, 0, 1),
        shortcuts: true,
        singleMonthOnly: false,
        contiguousCalendarMonths: true,
        allowSingleDayRange: false,
        highlightCurrentDay: false,
    },
    argTypes: {
        shortcuts: { control: "boolean" },
        singleMonthOnly: { control: "boolean" },
        contiguousCalendarMonths: { control: "boolean" },
        allowSingleDayRange: { control: "boolean" },
        highlightCurrentDay: { control: "boolean" },
        defaultValue: { table: { disable: true } },
        initialMonth: { table: { disable: true } },
    },
} satisfies Meta<typeof DateRangePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A basic date range picker with a preselected range.
 */
export const Default: Story = {};
