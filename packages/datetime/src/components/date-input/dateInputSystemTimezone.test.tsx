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

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { afterEach, describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import { DateInput } from "./dateInput";

function ControlledDateInput({ onChange }: { onChange: (value: string | null) => void }) {
    const [value, setValue] = useState<string | null>(null);
    return (
        <DateInput
            dateFnsFormat="MM-dd-yyyy"
            value={value}
            onChange={next => {
                onChange(next);
                setValue(next);
            }}
        />
    );
}

describe("<DateInput> when the system time zone changes while mounted", () => {
    const originalTz = process.env.TZ;

    afterEach(() => {
        if (originalTz === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = originalTz;
        }
    });

    it("preserves the calendar day that was typed", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        process.env.TZ = "America/Chicago";
        render(<ControlledDateInput onChange={onChange} />);
        const input = screen.getByRole<HTMLInputElement>("combobox");

        process.env.TZ = "America/New_York";
        await user.type(input, "03-15-2024");
        await user.click(document.body);

        expect(input.value).toBe("03-15-2024");
        expect(onChange).toHaveBeenLastCalledWith("2024-03-15");
    });
});
