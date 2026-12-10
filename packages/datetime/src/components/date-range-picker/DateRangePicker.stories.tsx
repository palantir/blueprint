/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { storybookLayoutDecorator, StoryLabel } from "@storybook-common";
import { type ComponentProps, useCallback, useState } from "react";

import { Code } from "@blueprintjs/core";
import { Flex } from "@blueprintjs/labs";

import type { DateRange } from "../../common";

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

/**
 * With `allowSingleDayRange` and a `timePrecision`, a single selected day is emitted with both endpoints
 * on that day when the start time is earlier than the end time. Clicking another day still extends it.
 * Ranges with equal or reversed times stay partial.
 */
export const SingleDayTimeRange: Story = {
    name: "Single-day time range",
    args: {
        allowSingleDayRange: true,
        shortcuts: false,
        singleMonthOnly: true,
        timePickerProps: { defaultValue: new Date(2026, 0, 10, 17) },
        timePrecision: "minute",
    },
    argTypes: {
        onChange: { action: "changed" },
    },
    render: args => <DateRangePickerWithValue {...args} />,
};

function DateRangePickerWithValue({ onChange, ...props }: ComponentProps<typeof DateRangePicker>) {
    const [value, setValue] = useState<DateRange>([new Date(2026, 0, 10, 9), null]);
    const handleChange = useCallback(
        (range: DateRange) => {
            setValue(range);
            onChange?.(range);
        },
        [onChange],
    );

    return (
        <Flex flexDirection="column" gap={3}>
            <DateRangePicker {...props} onChange={handleChange} value={value} />
            <div>
                <StoryLabel title="Emitted range" />
                <Code>{JSON.stringify(value.map(date => date?.toLocaleString() ?? null))}</Code>
            </div>
        </Flex>
    );
}
