/*
 * Copyright 2016 Palantir Technologies, Inc. All rights reserved.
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

import { waitFor } from "@testing-library/dom";
import { createRoot, type Root } from "react-dom/client";

import { expectPropValidationError } from "@blueprintjs/test-commons";
import { afterAll, afterEach, assert, beforeAll, describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import { Classes } from "../../common";
import { TOASTER_MAX_TOASTS_INVALID } from "../../common/errors";

import { OVERLAY_TOASTER_DELAY_MS, OverlayToaster, type OverlayToasterDOMRenderer } from "./overlayToaster";
import { type Toaster } from "./toaster";

let react18Root: Root | undefined;

describe("OverlayToaster", () => {
    let containerElement: HTMLElement;
    let toaster: Toaster;

    const domRenderer: OverlayToasterDOMRenderer = (element, container) => {
        react18Root?.unmount();
        react18Root = createRoot(container);
        react18Root.render(element);
    };

    describe("with default props", () => {
        beforeAll(async () => {
            containerElement = document.createElement("div");
            document.documentElement.appendChild(containerElement);
            toaster = await OverlayToaster.create(
                {},
                {
                    container: containerElement,
                    domRenderer,
                },
            );
        });

        afterEach(() => {
            toaster.clear();
        });

        afterAll(() => {
            document.documentElement.removeChild(containerElement);
        });

        it("does not attach toast container to body on script load", () => {
            assert.lengthOf(document.getElementsByClassName(Classes.TOAST_CONTAINER), 0, "unexpected toast container");
        });

        it("show() renders toast on next tick", async () => {
            toaster.show({
                message: "Hello world",
            });
            await waitFor(() => {
                assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast");
            });
            assert.isNotNull(
                document.querySelector(`.${Classes.TOAST_CONTAINER}.${Classes.OVERLAY_OPEN}`),
                "expected toast container element to have 'overlay open' class name",
            );
        });

        it("multiple show()s renders them all", async () => {
            toaster.show({ message: "one" });
            toaster.show({ message: "two" });
            toaster.show({ message: "six" });
            await waitFor(() => assert.lengthOf(toaster.getToasts(), 3, "expected 3 toasts"), {
                timeout: 3 * OVERLAY_TOASTER_DELAY_MS,
            });
        });

        it("multiple shows() get queued if provided too quickly", async () => {
            toaster.show({ message: "one" });
            toaster.show({ message: "two" });
            toaster.show({ message: "three" });
            await waitFor(() => assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast"));
            await waitFor(() => assert.lengthOf(toaster.getToasts(), 3, "expected 3 toasts after delay"), {
                timeout: 3 * OVERLAY_TOASTER_DELAY_MS,
            });
        });

        it("show() immediately displays a toast when waiting after the previous show()", async () => {
            toaster.show({ message: "one" });
            await waitFor(() => assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast"));
            await waitFor(
                () => {
                    toaster.show({ message: "two" });
                    assert.lengthOf(toaster.getToasts(), 2, "expected 2 toasts");
                },
                { timeout: 2 * OVERLAY_TOASTER_DELAY_MS },
            );
        });

        it("show() updates existing toast", async () => {
            const key = toaster.show({ message: "one" });
            await waitFor(() => {
                assert.deepEqual(toaster.getToasts()[0].message, "one");
            });
            toaster.show({ message: "two" }, key);
            await waitFor(() => {
                assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast");
                assert.deepEqual(toaster.getToasts()[0].message, "two");
            });
        });

        it("show() updates existing toast in queue", async () => {
            toaster.show({ message: "one" });
            const key = toaster.show({ message: "two" });
            toaster.show({ message: "two updated" }, key);
            await waitFor(
                () => {
                    assert.lengthOf(toaster.getToasts(), 2, "expected 2 toasts");
                    assert.deepEqual(toaster.getToasts()[0].message, "two updated");
                },
                { timeout: 2 * OVERLAY_TOASTER_DELAY_MS },
            );
        });

        it("dismiss() removes just the toast in question", async () => {
            toaster.show({ message: "one" });
            const key = toaster.show({ message: "two" });
            toaster.show({ message: "six" });
            await waitFor(() => assert.lengthOf(toaster.getToasts(), 3));
            toaster.dismiss(key);
            await waitFor(
                () => {
                    assert.deepEqual(
                        toaster.getToasts().map(t => t.message),
                        ["six", "one"],
                    );
                },
                { timeout: 3 * OVERLAY_TOASTER_DELAY_MS },
            );
        });

        it("clear() removes all toasts", async () => {
            toaster.show({ message: "one" });
            toaster.show({ message: "two" });
            toaster.show({ message: "six" });
            await waitFor(() => {
                assert.lengthOf(toaster.getToasts(), 2, "expected 2 toasts");
            });
            toaster.clear();
            await waitFor(
                () => {
                    // Ensure the queue is cleared
                    assert.lengthOf(toaster.getToasts(), 0, "expected 0 toasts");
                },
                { timeout: 2 * OVERLAY_TOASTER_DELAY_MS },
            );
        });

        it("action onClick callback invoked when action clicked", async () => {
            const onClick = vi.fn();
            toaster.show({
                action: { onClick, text: "action" },
                message: "message",
                timeout: 0,
            });
            await waitFor(() => {
                /* noop */
            });
            // action is first descendant button
            const action = document.querySelector<HTMLElement>(`.${Classes.TOAST} .${Classes.BUTTON}`);
            action?.click();
            expect(onClick).toHaveBeenCalledOnce();
        });

        it("onDismiss callback invoked when close button clicked", async () => {
            const handleDismiss = vi.fn();
            toaster.show({
                message: "dismiss",
                onDismiss: handleDismiss,
                timeout: 0,
            });
            await waitFor(() => {
                /* noop */
            });
            // without action, dismiss is first descendant button
            const dismiss = document.querySelector<HTMLElement>(`.${Classes.TOAST} .${Classes.BUTTON}`);
            dismiss?.click();
            await waitFor(() => expect(handleDismiss).toHaveBeenCalledOnce());
        });

        it("onDismiss callback invoked on toaster.dismiss()", async () => {
            const onDismiss = vi.fn();
            const key = toaster.show({ message: "dismiss me", onDismiss });
            toaster.dismiss(key);
            await waitFor(() => expect(onDismiss).toHaveBeenCalledOnce());
        });

        it("onDismiss callback invoked on toaster.clear()", async () => {
            const onDismiss = vi.fn();
            toaster.show({ message: "dismiss me", onDismiss });
            await waitFor(() => {
                /* noop */
            });
            toaster.clear();
            await waitFor(() => expect(onDismiss).toHaveBeenCalledOnce());
        });

        it("reusing props object does not produce React errors", () => {
            const errorSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
            try {
                // if Toaster doesn't clone the props object beforeAll injecting key then there will be a
                // React error that both toasts have the same key, because both instances refer to the
                // same object.
                const toast = { message: "repeat" };
                toaster.show(toast);
                toaster.show(toast);
                expect(errorSpy).not.toHaveBeenCalledWith(expect.stringContaining("two children with the same key"));
            } finally {
                // Restore console.error. Otherwise other tests will fail
                // with "TypeError: Attempted to wrap error which is already
                // wrapped" when attempting to spy on console.error again.
                vi.restoreAllMocks();
            }
        });
    });

    describe("with maxToasts set to finite value", () => {
        beforeAll(async () => {
            containerElement = document.createElement("div");
            document.documentElement.appendChild(containerElement);
            toaster = await OverlayToaster.create({ maxToasts: 3 }, { container: containerElement, domRenderer });
        });

        afterAll(() => {
            document.documentElement.removeChild(containerElement);
        });

        it("does not exceed the maximum toast limit set", async () => {
            toaster.show({ message: "one" });
            toaster.show({ message: "two" });
            toaster.show({ message: "three" });
            toaster.show({ message: "oh no" });
            await waitFor(
                () => {
                    assert.lengthOf(toaster.getToasts(), 3, "expected 3 toasts");
                },
                { timeout: 4 * OVERLAY_TOASTER_DELAY_MS },
            );
        });

        it("does not dismiss toasts when updating an existing toast at the limit", async () => {
            toaster.show({ message: "one" });
            toaster.show({ message: "two" });
            toaster.show({ message: "three" }, "3");
            toaster.show({ message: "three updated" }, "3");
            await waitFor(
                () => {
                    assert.lengthOf(toaster.getToasts(), 3, "expected 3 toasts");
                },
                { timeout: 4 * OVERLAY_TOASTER_DELAY_MS },
            );
        });
    });

    describe("with autoFocus set to true", () => {
        beforeAll(async () => {
            containerElement = document.createElement("div");
            document.documentElement.appendChild(containerElement);
            toaster = await OverlayToaster.create({ autoFocus: true }, { container: containerElement, domRenderer });
        });

        afterAll(() => {
            document.documentElement.removeChild(containerElement);
        });

        it("focuses inside toast container", async () => {
            toaster.show({ message: "focus near me" });
            await waitFor(() => {
                const toastElement = containerElement.querySelector(`.${Classes.TOAST_CONTAINER}`);
                assert.isTrue(toastElement?.contains(document.activeElement));
            });
        });
    });

    describe("with empty array children", () => {
        beforeAll(async () => {
            containerElement = document.createElement("div");
            document.documentElement.appendChild(containerElement);
            toaster = await OverlayToaster.create({ children: [] }, { container: containerElement, domRenderer });
        });

        afterAll(() => {
            document.documentElement.removeChild(containerElement);
        });

        it("does not treat empty array children as open overlay", async () => {
            await waitFor(() => {
                assert.isNull(containerElement.querySelector(`.${Classes.TOAST_CONTAINER}.${Classes.OVERLAY_OPEN}`));
            });
        });
    });

    describe("validation", () => {
        it("throws an error when max toast is set to a number less than 1", () => {
            expectPropValidationError(OverlayToaster, { maxToasts: 0 }, TOASTER_MAX_TOASTS_INVALID);
        });
    });

    describe("exit transitions", () => {
        // CSSTransition adds this class to a toast while it animates out
        const TOAST_EXIT = `${Classes.TOAST}-exit`;
        // matches toast transition duration in OverlayToaster
        const EXIT_DURATION_MS = 350;
        // poll for exit classes only while the exit transition is still running
        const DURING_EXIT = { timeout: EXIT_DURATION_MS - 50 };

        const roots: Root[] = [];
        const ownRootRenderer: OverlayToasterDOMRenderer = (element, container) => {
            const root = createRoot(container);
            roots.push(root);
            root.render(element);
        };

        let exitContainer: HTMLElement;
        let exitToaster: Toaster;

        const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

        const getToastElements = (container: HTMLElement) =>
            Array.from(container.querySelectorAll<HTMLElement>(`.${Classes.TOAST}`));

        const getToastMessage = (toast: HTMLElement) =>
            toast.querySelector(`.${Classes.TOAST_MESSAGE}`)?.textContent ?? "";

        const getToastByMessage = (container: HTMLElement, message: string) => {
            const toast = getToastElements(container).find(t => getToastMessage(t) === message);
            if (toast === undefined) {
                throw new Error(`toast "${message}" is not in the DOM`);
            }
            return toast;
        };

        /** Messages of every toast element that currently has the exit class, newest first. */
        const getExitingMessages = (container: HTMLElement) =>
            getToastElements(container)
                .filter(t => t.classList.contains(TOAST_EXIT))
                .map(getToastMessage);

        /** Show "one", "two", "three" (oldest to newest), wait for all of them and for their enter transitions. */
        const showThreeToasts = async (toasterInstance: Toaster, container: HTMLElement) => {
            const keys = ["one", "two", "three"].map(message => toasterInstance.show({ message, timeout: 0 }));
            await waitFor(
                () => {
                    expect(getToastElements(container).map(getToastMessage)).toEqual(["three", "two", "one"]);
                },
                { timeout: 5 * OVERLAY_TOASTER_DELAY_MS },
            );
            await sleep(EXIT_DURATION_MS + 50);
            return keys;
        };

        const clearAndWait = async (toasterInstance: Toaster, container: HTMLElement) => {
            toasterInstance.clear();
            await waitFor(() => assert.lengthOf(getToastElements(container), 0, "expected no toasts in the DOM"), {
                timeout: 3 * EXIT_DURATION_MS,
            });
        };

        beforeAll(async () => {
            exitContainer = document.createElement("div");
            document.documentElement.appendChild(exitContainer);
            exitToaster = await OverlayToaster.create({}, { container: exitContainer, domRenderer: ownRootRenderer });
        });

        afterEach(async () => {
            await clearAndWait(exitToaster, exitContainer);
        });

        afterAll(() => {
            roots.forEach(root => root.unmount());
            document.documentElement.removeChild(exitContainer);
        });

        it("#8121 dismissing an older toast animates that toast only", async () => {
            const [, keyTwo] = await showThreeToasts(exitToaster, exitContainer);
            exitToaster.dismiss(keyTwo);
            await waitFor(() => {
                expect(getExitingMessages(exitContainer)).toEqual(["two"]);
                // the older toast slides up behind the exiting one instead of snapping
                assert.isTrue(
                    getToastByMessage(exitContainer, "one").matches(`.${TOAST_EXIT} ~ .${Classes.TOAST}`),
                    `expected the oldest toast to match ".${TOAST_EXIT} ~ .${Classes.TOAST}"`,
                );
            }, DURING_EXIT);
        });

        it("#8121 dismissing the oldest toast animates that toast only", async () => {
            const [keyOne] = await showThreeToasts(exitToaster, exitContainer);
            exitToaster.dismiss(keyOne);
            await waitFor(() => {
                expect(getExitingMessages(exitContainer)).toEqual(["one"]);
            }, DURING_EXIT);
        });

        it("#8121 dismissing the newest toast animates that toast only", async () => {
            const [, , keyThree] = await showThreeToasts(exitToaster, exitContainer);
            exitToaster.dismiss(keyThree);
            await waitFor(() => {
                expect(getExitingMessages(exitContainer)).toEqual(["three"]);
            }, DURING_EXIT);
        });

        it("#8121 an updated toast still animates when dismissed", async () => {
            const [, keyTwo] = await showThreeToasts(exitToaster, exitContainer);
            exitToaster.show({ message: "two updated", timeout: 0 }, keyTwo);
            await waitFor(() => {
                expect(getToastElements(exitContainer).map(getToastMessage)).toEqual(["three", "two updated", "one"]);
            });
            exitToaster.dismiss(keyTwo);
            await waitFor(() => {
                expect(getExitingMessages(exitContainer)).toEqual(["two updated"]);
            }, DURING_EXIT);
        });

        it("#8121 clear() animates every toast out", async () => {
            await showThreeToasts(exitToaster, exitContainer);
            exitToaster.clear();
            await waitFor(() => {
                expect(getExitingMessages(exitContainer)).toEqual(["three", "two", "one"]);
            }, DURING_EXIT);
        });

        it("#8121 two toasts dismissed in one exit window both animate", async () => {
            const [keyOne, , keyThree] = await showThreeToasts(exitToaster, exitContainer);
            exitToaster.dismiss(keyThree);
            exitToaster.dismiss(keyOne);
            await waitFor(() => {
                expect(getExitingMessages(exitContainer)).toEqual(["three", "one"]);
            }, DURING_EXIT);
        });

        it("toasts keyed like Object.prototype properties render and animate when dismissed", async () => {
            for (const key of ["hasOwnProperty", "__proto__"]) {
                exitToaster.show({ message: key, timeout: 0 }, key);
                await waitFor(() => getToastByMessage(exitContainer, key), { timeout: 5 * OVERLAY_TOASTER_DELAY_MS });
            }
            await sleep(EXIT_DURATION_MS + 50);
            exitToaster.dismiss("hasOwnProperty");
            await waitFor(() => {
                expect(getExitingMessages(exitContainer)).toEqual(["hasOwnProperty"]);
            }, DURING_EXIT);
            assert.notProperty(Object.prototype, "current", "expected Object.prototype to be left alone");
        });

        describe("with maxToasts", () => {
            let maxContainer: HTMLElement;
            let maxToaster: Toaster;

            beforeAll(async () => {
                maxContainer = document.createElement("div");
                document.documentElement.appendChild(maxContainer);
                maxToaster = await OverlayToaster.create(
                    { maxToasts: 2 },
                    { container: maxContainer, domRenderer: ownRootRenderer },
                );
            });

            afterEach(async () => {
                await clearAndWait(maxToaster, maxContainer);
            });

            afterAll(() => {
                document.documentElement.removeChild(maxContainer);
            });

            it("#8121 maxToasts dismisses the oldest toast with an exit animation", async () => {
                ["one", "two"].forEach(message => maxToaster.show({ message, timeout: 0 }));
                await waitFor(
                    () => {
                        expect(getToastElements(maxContainer).map(getToastMessage)).toEqual(["two", "one"]);
                    },
                    { timeout: 4 * OVERLAY_TOASTER_DELAY_MS },
                );
                await sleep(EXIT_DURATION_MS + 50);
                // at the limit, so showing a third toast dismisses the oldest one
                maxToaster.show({ message: "three", timeout: 0 });
                await waitFor(() => {
                    expect(getToastElements(maxContainer).map(getToastMessage)).toContain("three");
                    expect(getExitingMessages(maxContainer)).toEqual(["one"]);
                }, DURING_EXIT);
            });
        });
    });
});
