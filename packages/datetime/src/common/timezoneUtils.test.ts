/*
 * Copyright 2022 Palantir Technologies, Inc. All rights reserved.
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

import { getTimezoneOffset } from "date-fns-tz";

import { afterAll, beforeAll, describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import * as Timezone from "./getTimezone";
import { TimePrecision } from "./timePrecision";
import {
    convertDateToLocalEquivalentOfTimezoneTime,
    convertLocalDateToTimezoneTime,
    getDateObjectFromIsoString,
    getIsoEquivalentWithUpdatedTimezone,
} from "./timezoneUtils";

const CURRENT_TZ = Timezone.getCurrentTimezone();
// try to pick timezones which are different from the ones where developers live and where CI tests are run (UTC)
const OSLO_TZ = "Europe/Oslo";
const HAWAII_TZ = "Pacific/Honolulu";

const MOCK_SUMMER_DATE = new Date(2022, 6, 1, 12);
const MOCK_WINTER_DATE = new Date(2022, 0, 1, 12);

// warning: this doesn't work for 1/2 hour offsets
function getTimzoneOffsetRelativeToCurrentInHours(tz: string, date: Date): number {
    const currentOffsetInMinutes = getTimezoneOffset(CURRENT_TZ, date) / 1000 / 60;
    const tzOffsetInMinutes = getTimezoneOffset(tz, date) / 1000 / 60;
    return (tzOffsetInMinutes - currentOffsetInMinutes) / 60;
}

describe("convertLocalDateToTimezoneTime", () => {
    it("should return the same date when current tz is the same as passed", () => {
        const convertedDate = convertLocalDateToTimezoneTime(MOCK_SUMMER_DATE, CURRENT_TZ);
        expect(checkIfDatesAreEqual(MOCK_SUMMER_DATE, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through", () => {
        const convertedDate = convertLocalDateToTimezoneTime(MOCK_WINTER_DATE, OSLO_TZ);
        const expectedDate = new Date(MOCK_WINTER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() + getTimzoneOffsetRelativeToCurrentInHours(OSLO_TZ, MOCK_WINTER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through adapting for daylight savings", () => {
        const convertedDate = convertLocalDateToTimezoneTime(MOCK_SUMMER_DATE, OSLO_TZ);
        const expectedDate = new Date(MOCK_SUMMER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() + getTimzoneOffsetRelativeToCurrentInHours(OSLO_TZ, MOCK_SUMMER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through 2", () => {
        const convertedDate = convertLocalDateToTimezoneTime(MOCK_WINTER_DATE, HAWAII_TZ);
        const expectedDate = new Date(MOCK_WINTER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() + getTimzoneOffsetRelativeToCurrentInHours(HAWAII_TZ, MOCK_WINTER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through adapting for daylight savings 2", () => {
        const convertedDate = convertLocalDateToTimezoneTime(MOCK_SUMMER_DATE, HAWAII_TZ);
        const expectedDate = new Date(MOCK_SUMMER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() + getTimzoneOffsetRelativeToCurrentInHours(HAWAII_TZ, MOCK_SUMMER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });
});

describe("convertDateToLocalEquivalentOfTimezoneTime", () => {
    it("should return the same date when current tz is the same as passed", () => {
        const convertedDate = convertDateToLocalEquivalentOfTimezoneTime(MOCK_SUMMER_DATE, CURRENT_TZ);
        expect(checkIfDatesAreEqual(MOCK_SUMMER_DATE, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through", () => {
        const convertedDate = convertDateToLocalEquivalentOfTimezoneTime(MOCK_WINTER_DATE, OSLO_TZ);
        const expectedDate = new Date(MOCK_WINTER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() - getTimzoneOffsetRelativeToCurrentInHours(OSLO_TZ, MOCK_WINTER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through adapting for daylight savings", () => {
        const convertedDate = convertDateToLocalEquivalentOfTimezoneTime(MOCK_SUMMER_DATE, OSLO_TZ);
        const expectedDate = new Date(MOCK_SUMMER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() - getTimzoneOffsetRelativeToCurrentInHours(OSLO_TZ, MOCK_SUMMER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through 2", () => {
        const convertedDate = convertDateToLocalEquivalentOfTimezoneTime(MOCK_WINTER_DATE, HAWAII_TZ);
        const expectedDate = new Date(MOCK_WINTER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() - getTimzoneOffsetRelativeToCurrentInHours(HAWAII_TZ, MOCK_WINTER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });

    it("should return a date converted to the local timezone passed through adapting for daylight savings 2", () => {
        const convertedDate = convertDateToLocalEquivalentOfTimezoneTime(MOCK_SUMMER_DATE, HAWAII_TZ);
        const expectedDate = new Date(MOCK_SUMMER_DATE);
        expectedDate.setHours(
            expectedDate.getHours() - getTimzoneOffsetRelativeToCurrentInHours(HAWAII_TZ, MOCK_SUMMER_DATE),
        );
        expect(checkIfDatesAreEqual(expectedDate, convertedDate)).toBe(true);
    });
});

describe("UTC input during the repeated hour in New York", () => {
    beforeAll(() => {
        vi.stubEnv("TZ", "America/New_York");
        // getCurrentTimezone has already cached the original system timezone.
        vi.spyOn(Timezone, "getCurrentTimezone").mockReturnValue("America/New_York");
    });

    afterAll(() => {
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
    });

    // Both 05:00 and 06:00 UTC are 01:00 in New York when daylight saving time ends.
    it("displays the second occurrence at its original UTC hour", () => {
        const date = getDateObjectFromIsoString("2023-11-05T06:00:00Z", "Etc/UTC");
        expect(date).toEqual(new Date(2023, 10, 5, 6));
    });

    it("preserves the selected UTC hour when formatting the input value", () => {
        const date = new Date(2023, 10, 5, 6);
        expect(getIsoEquivalentWithUpdatedTimezone(date, "Etc/UTC", TimePrecision.MINUTE)).toBe(
            "2023-11-05T06:00+00:00",
        );
    });
});

function checkIfDatesAreEqual(date1: Date, date2: Date) {
    return date1.getTime() === date2.getTime();
}
