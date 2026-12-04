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
 * A selected range: the start and end days use the solid primary fill, and the days between use the primary tint.
 * Hover a day outside the range to see the hover tint and text color.
 */
export const Default: Story = {};

/**
 * Outlines today's date with the divider color.
 */
export const HighlightCurrentDay: Story = {
    args: {
        defaultValue: undefined,
        highlightCurrentDay: true,
        initialMonth: undefined,
    },
};
