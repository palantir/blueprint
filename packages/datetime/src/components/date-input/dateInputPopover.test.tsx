/*
 * Copyright 2026 Palantir Technologies, Inc. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import type { DateFormatProps } from "../../common/dateFormatProps";
import { loadDateFnsLocaleFake } from "../../common/loadDateFnsLocaleFake";
import { TimePrecision } from "../../common/timePrecision";
import * as TimezoneUtils from "../../common/timezoneUtils";

import { DateInput, type DateInputProps } from "./dateInput";

const DEFAULT_PROPS: DateInputProps & DateFormatProps = {
    dateFnsLocaleLoader: loadDateFnsLocaleFake,
    defaultTimezone: TimezoneUtils.UTC_TIME.ianaCode,
    formatDate: (date: Date | null | undefined) =>
        date == null
            ? ""
            : `${[date.getMonth() + 1, date.getDate(), date.getFullYear()].join("/")} ${date.getHours()}:${String(
                  date.getMinutes(),
              ).padStart(2, "0")}`,
    parseDate: (str: string) => new Date(str),
    placeholder: "date input",
    popoverProps: { usePortal: false },
    showTimezoneSelect: false,
    timePrecision: TimePrecision.MINUTE,
};

const NEW_HOUR = "15";

// long enough for a popover that closes and then reopens by itself to settle in its reopened state
const SETTLE_MS = 100;

function getInput() {
    return screen.getByPlaceholderText<HTMLInputElement>("date input");
}

function getOutsideButton() {
    return screen.getByRole("button", { name: "outside" });
}

function getHourInput() {
    return screen.getByLabelText<HTMLInputElement>("hours (24hr clock)");
}

function getDayButton(day: number): HTMLElement {
    const buttons = Array.from(document.querySelectorAll<HTMLElement>(".rdp-day:not(.rdp-day_outside)"));
    const match = buttons.find(button => button.textContent === String(day));
    if (match === undefined) {
        throw new Error(`day button ${day} not found`);
    }
    return match;
}

async function waitForOpen() {
    await waitFor(() => expect(getInput()).toHaveAttribute("aria-expanded", "true"));
}

async function waitForClosed() {
    await waitFor(() => expect(getInput()).toHaveAttribute("aria-expanded", "false"));
}

async function settle() {
    await new Promise(resolve => setTimeout(resolve, SETTLE_MS));
}

function renderWithOutsideButton(element: React.ReactElement) {
    return render(
        <div>
            {element}
            <button type="button">outside</button>
        </div>,
    );
}

/**
 * Steps from the issue: open, pick a day, click outside, reopen, type a new hour, click outside.
 */
async function runIssueSteps(user: ReturnType<typeof userEvent.setup>, onClose: ReturnType<typeof vi.fn>) {
    await user.click(getInput());
    await waitForOpen();

    await user.click(getDayButton(10));
    await waitForClosed();

    await user.click(getOutsideButton());
    await settle();

    await user.click(getInput());
    await waitForOpen();

    const hourInput = getHourInput();
    await user.clear(hourInput);
    await user.type(hourInput, NEW_HOUR);

    onClose.mockClear();
    await user.click(getOutsideButton());
    await settle();

    // the outside click did reach the popover and closed it
    expect(onClose).toHaveBeenCalled();
}

const ControlledDateInput: React.FC<Partial<DateInputProps>> = props => {
    const [value, setValue] = useState<string | null>(null);
    return <DateInput {...DEFAULT_PROPS} {...props} onChange={setValue} value={value} />;
};

describe("<DateInput> popover open state", () => {
    it("stays closed after typing a time and clicking outside, uncontrolled", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        const onClose = vi.fn();
        renderWithOutsideButton(
            <DateInput {...DEFAULT_PROPS} onChange={onChange} popoverProps={{ onClose, usePortal: false }} />,
        );

        await runIssueSteps(user, onClose);

        expect(getInput()).toHaveAttribute("aria-expanded", "false");
        expect(onChange).toHaveBeenCalled();
        const lastValue = onChange.mock.calls[onChange.mock.calls.length - 1][0] as string;
        expect(lastValue).toMatch(new RegExp(`T${NEW_HOUR}:`));
    });

    it("stays closed after typing a time and clicking outside, controlled", async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        renderWithOutsideButton(<ControlledDateInput popoverProps={{ onClose, usePortal: false }} />);

        await runIssueSteps(user, onClose);

        expect(getInput()).toHaveAttribute("aria-expanded", "false");
        expect(getInput().value).toMatch(new RegExp(` ${NEW_HOUR}:`));
    });

    it("stays open when the time changes while open", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        renderWithOutsideButton(<DateInput {...DEFAULT_PROPS} onChange={onChange} />);

        await user.click(getInput());
        await waitForOpen();
        await user.click(getDayButton(10));
        await waitForClosed();

        await user.click(getOutsideButton());
        await user.click(getInput());
        await waitForOpen();

        const hourInput = getHourInput();
        await user.clear(hourInput);
        await user.type(hourInput, NEW_HOUR);
        await user.tab();
        expect(screen.getByLabelText("minutes")).toHaveFocus();
        await settle();

        expect(getInput()).toHaveAttribute("aria-expanded", "true");
        const lastValue = onChange.mock.calls[onChange.mock.calls.length - 1][0] as string;
        expect(lastValue).toMatch(new RegExp(`T${NEW_HOUR}:`));
    });

    it("still closes when a day is clicked after a time change", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        renderWithOutsideButton(<DateInput {...DEFAULT_PROPS} onChange={onChange} />);

        await user.click(getInput());
        await waitForOpen();
        await user.click(getDayButton(10));
        await waitForClosed();

        await user.click(getOutsideButton());
        await user.click(getInput());
        await waitForOpen();

        const hourInput = getHourInput();
        await user.clear(hourInput);
        await user.type(hourInput, NEW_HOUR);
        await user.tab();
        await settle();
        expect(getInput()).toHaveAttribute("aria-expanded", "true");

        await user.click(getDayButton(20));
        await waitForClosed();
        await settle();

        expect(getInput()).toHaveAttribute("aria-expanded", "false");
    });

    it("stays closed after a time change with closeOnSelection=false", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        const onClose = vi.fn();
        renderWithOutsideButton(
            <DateInput
                {...DEFAULT_PROPS}
                closeOnSelection={false}
                onChange={onChange}
                popoverProps={{ onClose, usePortal: false }}
            />,
        );

        await user.click(getInput());
        await waitForOpen();
        await user.click(getDayButton(10));
        await settle();
        expect(getInput()).toHaveAttribute("aria-expanded", "true");

        const hourInput = getHourInput();
        await user.clear(hourInput);
        await user.type(hourInput, NEW_HOUR);

        await user.click(getOutsideButton());
        await settle();

        // the outside click did reach the popover and closed it
        expect(onClose).toHaveBeenCalled();
        expect(getInput()).toHaveAttribute("aria-expanded", "false");
        expect(onChange).toHaveBeenCalled();
        const lastValue = onChange.mock.calls[onChange.mock.calls.length - 1][0] as string;
        expect(lastValue).toMatch(new RegExp(`T${NEW_HOUR}:`));
    });

    it("reopens on input click after being dismissed", async () => {
        const user = userEvent.setup();
        renderWithOutsideButton(<DateInput {...DEFAULT_PROPS} />);

        await user.click(getInput());
        await waitForOpen();
        await user.click(getDayButton(10));
        await waitForClosed();

        await user.click(getOutsideButton());
        await settle();
        expect(getInput()).toHaveAttribute("aria-expanded", "false");

        await user.click(getInput());
        await waitForOpen();
    });
});
