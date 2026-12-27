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

import { act, render, renderHook } from "@testing-library/react";
import type { Locale } from "date-fns";
import de from "date-fns/locale/de";
import fr from "date-fns/locale/fr";
import { createRef } from "react";

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import { DatePicker } from "../components/date-picker/datePicker";

import { useDateFnsLocale } from "./dateFnsLocaleUtils";

/** A locale loader whose requests can be resolved in any order. */
function createDeferredLoader() {
    const resolvers: Record<string, (locale: Locale) => void> = {};
    const loader = (code: string) => new Promise<Locale>(done => (resolvers[code] = done));
    const resolve = (locale: Locale) => act(async () => resolvers[locale.code!](locale));
    return { loader, resolve };
}

describe("useDateFnsLocale", () => {
    it("ignores a locale which finishes loading after a newer one was requested", async () => {
        const { loader, resolve } = createDeferredLoader();
        const { result, rerender } = renderHook(({ code }) => useDateFnsLocale(code, loader), {
            initialProps: { code: "fr" },
        });

        rerender({ code: "de" });
        await resolve(de);
        await resolve(fr);

        expect(result.current?.code).toBe("de");
    });
});

describe("DateFnsLocalizedComponent", () => {
    it("ignores a locale which finishes loading after a newer one was requested", async () => {
        const { loader, resolve } = createDeferredLoader();
        const ref = createRef<DatePicker>();
        const { rerender } = render(<DatePicker ref={ref} dateFnsLocaleLoader={loader} locale="fr" />);

        rerender(<DatePicker ref={ref} dateFnsLocaleLoader={loader} locale="de" />);
        await resolve(de);
        await resolve(fr);

        expect(ref.current?.state.locale?.code).toBe("de");
    });
});
