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

import { afterEach, describe, expect, it } from "@blueprintjs/test-commons/vitest";

import { getCurrentTimezone } from "./getTimezone";

describe("getCurrentTimezone", () => {
    const originalTz = process.env.TZ;

    afterEach(() => {
        if (originalTz === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = originalTz;
        }
    });

    it("returns the system time zone", () => {
        process.env.TZ = "America/Chicago";
        expect(getCurrentTimezone()).toBe("America/Chicago");
    });

    it("follows changes to the system time zone while the page stays open", () => {
        process.env.TZ = "America/Chicago";
        expect(getCurrentTimezone()).toBe("America/Chicago");

        process.env.TZ = "America/New_York";
        expect(getCurrentTimezone()).toBe("America/New_York");
    });
});
