/*
 * Copyright 2026 Palantir Technologies, Inc. All rights reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Classes as CoreClasses } from "@blueprintjs/core";
import { describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import type { DateRange } from "../../common";
import { loadDateFnsLocaleFake } from "../../common/loadDateFnsLocaleFake";

import { DateRangeInput, type DateRangeInputProps } from "./dateRangeInput";

const RANGE: DateRange = [new Date(2026, 0, 10), new Date(2026, 0, 20)];
const PROPS: DateRangeInputProps = {
    dateFnsFormat: "yyyy-MM-dd",
    dateFnsLocaleLoader: loadDateFnsLocaleFake,
    defaultValue: RANGE,
    endInputProps: { "aria-label": "End date" },
    maxDate: new Date(2026, 11, 31),
    minDate: new Date(2026, 0, 1),
    startInputProps: { "aria-label": "Start date" },
};

describe("DateRangeInput accessible validation", () => {
    it.each([
        ["Start date", false],
        ["End date", false],
        ["Start date", true],
        ["End date", true],
    ] as const)("describes invalid %s input while focused (controlled: %s)", async (label, controlled) => {
        const user = userEvent.setup();
        const onError = vi.fn();
        render(<DateRangeInput {...PROPS} onError={onError} value={controlled ? RANGE : undefined} />);
        const input = screen.getByRole("textbox", { name: label });
        const otherInput = screen.getByRole("textbox", { name: label === "Start date" ? "End date" : "Start date" });

        await user.clear(input);
        await user.type(input, "98");

        expect(input).toHaveFocus();
        expect(input).toHaveValue("98");
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription("Invalid date");
        expect(screen.getByText("Invalid date")).toBeVisible();
        expect(input.closest(`.${CoreClasses.INPUT_GROUP}`)).toHaveClass(CoreClasses.INTENT_DANGER);
        expect(otherInput).not.toHaveAttribute("aria-invalid", "true");
        expect(onError).not.toHaveBeenCalled();

        await user.tab();

        expect(onError).toHaveBeenCalledOnce();
        if (controlled) {
            expect(input).not.toHaveAttribute("aria-invalid", "true");
            expect(screen.queryByText("Invalid date")).not.toBeInTheDocument();
        } else {
            expect(input).toHaveValue("Invalid date");
            expect(input).toHaveAttribute("aria-invalid", "true");
            expect(input).toHaveAccessibleDescription("Invalid date");
            expect(screen.getByText("Invalid date")).toBeVisible();

            await user.click(input);

            expect(input).toHaveAttribute("aria-invalid", "true");
            expect(input).toHaveAccessibleDescription("Invalid date");
        }

        await user.clear(input);
        await user.type(input, "2026-01-15");

        expect(input).toHaveValue("2026-01-15");
        expect(input).not.toHaveAttribute("aria-invalid", "true");
        expect(input).not.toHaveAttribute("aria-describedby");
        expect(screen.queryByText("Invalid date")).not.toBeInTheDocument();
    });

    it.each([
        ["Start date", "98", "Date invalide"],
        ["Start date", "2027-01-01", "Date hors limites"],
        ["End date", "2026-01-05", "Dates incompatibles"],
    ])("describes %s value %s with the corresponding localized message", async (label, value, message) => {
        const user = userEvent.setup();
        render(
            <DateRangeInput
                {...PROPS}
                invalidDateMessage="Date invalide"
                outOfRangeMessage="Date hors limites"
                overlappingDatesMessage="Dates incompatibles"
            />,
        );
        const input = screen.getByRole("textbox", { name: label });

        await user.clear(input);
        await user.type(input, value);

        expect(input).toHaveValue(value);
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription(message);
        expect(screen.getByText(message)).toBeVisible();
    });

    it("preserves caller descriptions, invalid state, and input adornments", async () => {
        const user = userEvent.setup();
        render(
            <>
                <span id="date-hint">Use yyyy-MM-dd.</span>
                <DateRangeInput
                    {...PROPS}
                    startInputProps={{
                        "aria-describedby": "date-hint",
                        "aria-invalid": "grammar",
                        "aria-label": "Start date",
                        leftElement: <span>From</span>,
                        rightElement: <button type="button">Custom action</button>,
                    }}
                />
            </>,
        );
        const input = screen.getByRole("textbox", { name: "Start date" });

        await user.clear(input);
        await user.type(input, "98");

        expect(input).toHaveAccessibleDescription("Use yyyy-MM-dd. Invalid date");
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByText("From")).toBeVisible();
        expect(screen.getByRole("button", { name: "Custom action" })).toBeVisible();

        await user.clear(input);

        expect(input).toHaveAccessibleDescription("Use yyyy-MM-dd.");
        expect(input).toHaveAttribute("aria-invalid", "grammar");
        expect(input).toHaveAttribute("aria-describedby", "date-hint");
    });

    it("keeps the error message in sync with the valid calendar hover preview", async () => {
        const user = userEvent.setup();
        render(<DateRangeInput {...PROPS} singleMonthOnly={true} />);
        const input = screen.getByRole("textbox", { name: "Start date" });

        await user.clear(input);
        await user.type(input, "98");
        expect(input).toHaveAccessibleDescription("Invalid date");

        const day = screen.getByRole("gridcell", { name: "15" });
        await user.hover(day);

        expect(input).not.toHaveAttribute("aria-invalid", "true");
        expect(screen.queryByText("Invalid date")).not.toBeInTheDocument();

        await user.unhover(day);

        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription("Invalid date");
    });
});
