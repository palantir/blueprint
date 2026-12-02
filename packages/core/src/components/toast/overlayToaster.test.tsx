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
import { fireEvent, render } from "@testing-library/react";
import { createRoot, type Root } from "react-dom/client";

import { expectPropValidationError } from "@blueprintjs/test-commons";
import {
    afterAll,
    afterEach,
    assert,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    type MockInstance,
    vi,
} from "@blueprintjs/test-commons/vitest";

import { Classes } from "../../common";
import { OVERLAY2_REQUIRES_OVERLAY_PROVDER, TOASTER_MAX_TOASTS_INVALID } from "../../common/errors";
import { OverlaysProvider } from "../../context/overlays/overlaysProvider";
import { Dialog } from "../dialog/dialog";

import { OVERLAY_TOASTER_DELAY_MS, OverlayToaster, type OverlayToasterDOMRenderer } from "./overlayToaster";
import { Toast } from "./toast";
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
});

describe("OverlayToaster with OverlaysProvider issue 7044", () => {
    let errorSpy: MockInstance<typeof console.error>;
    let containers: HTMLElement[] = [];
    let roots: Root[] = [];
    let toasters: Toaster[] = [];

    const createContainer = () => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        containers.push(container);
        return container;
    };

    // Same renderer as in the issue: a brand new React root that the app cannot wrap in a provider.
    const customDomRenderer: OverlayToasterDOMRenderer = (element, container) => {
        const root = createRoot(container);
        roots.push(root);
        root.render(element);
    };

    const createToaster = async (options: Parameters<typeof OverlayToaster.create>[1] = {}) => {
        const toaster = await OverlayToaster.create({}, { container: createContainer(), ...options });
        toasters.push(toaster);
        return toaster;
    };

    const expectNoProviderError = () => {
        expect(errorSpy).not.toHaveBeenCalledWith(OVERLAY2_REQUIRES_OVERLAY_PROVDER);
    };

    beforeEach(() => {
        vi.stubGlobal("NODE_ENV", "development");
        errorSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
    });

    afterEach(() => {
        toasters.forEach(t => t.clear());
        roots.forEach(r => r.unmount());
        containers.forEach(c => c.remove());
        toasters = [];
        roots = [];
        containers = [];
        errorSpy.mockRestore();
        vi.unstubAllGlobals();
    });

    it("create does not log the OverlaysProvider error with the default domRenderer", async () => {
        const toaster = await createToaster();
        toaster.show({ message: "hello", timeout: 0 });
        await waitFor(() => assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast"));
        await waitFor(() => assert.isNotNull(document.querySelector(`.${Classes.TOAST}`)));
        expectNoProviderError();
    });

    it("create does not log the OverlaysProvider error with a custom domRenderer", async () => {
        const toaster = await createToaster({ domRenderer: customDomRenderer });
        toaster.show({ message: "hello", timeout: 0 });
        await waitFor(() => assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast"));
        await waitFor(() => assert.isNotNull(document.querySelector(`.${Classes.TOAST}`)));
        expectNoProviderError();
    });

    it("Escape still clears toasts from a toaster made by create", async () => {
        const toaster = await createToaster({ domRenderer: customDomRenderer });
        toaster.show({ message: "hello", timeout: 0 });
        await waitFor(() => assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast"));
        fireEvent.keyDown(document, { key: "Escape" });
        await waitFor(() => assert.lengthOf(toaster.getToasts(), 0, "expected Escape to clear toasts"));
    });

    it("two toasters made by create both show toasts without the OverlaysProvider error", async () => {
        const first = await createToaster({ domRenderer: customDomRenderer });
        const second = await createToaster({ domRenderer: customDomRenderer });
        first.show({ message: "first", timeout: 0 });
        second.show({ message: "second", timeout: 0 });
        await waitFor(() => {
            assert.lengthOf(first.getToasts(), 1, "expected 1 toast in first toaster");
            assert.lengthOf(second.getToasts(), 1, "expected 1 toast in second toaster");
        });
        await waitFor(() => {
            assert.isNotNull(containers[0].querySelector(`.${Classes.TOAST}`), "expected toast in first container");
            assert.isNotNull(containers[1].querySelector(`.${Classes.TOAST}`), "expected toast in second container");
        });
        expectNoProviderError();
    });

    it("inline OverlayToaster outside an OverlaysProvider still logs the error", () => {
        const { unmount } = render(
            <OverlayToaster usePortal={false}>
                <Toast message="inline" timeout={0} />
            </OverlayToaster>,
        );
        expect(errorSpy).toHaveBeenCalledWith(OVERLAY2_REQUIRES_OVERLAY_PROVDER);
        unmount();
    });

    it("Escape in an open Dialog inside the app OverlaysProvider closes the Dialog and keeps the toasts", async () => {
        const toaster = await createToaster({ domRenderer: customDomRenderer });
        toaster.show({ message: "keep me", timeout: 0 });
        await waitFor(() => assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast"));

        const onClose = vi.fn();
        const { unmount } = render(
            <OverlaysProvider>
                <Dialog isOpen={true} onClose={onClose} title="Dialog">
                    <button type="button">inside</button>
                </Dialog>
            </OverlaysProvider>,
        );
        await waitFor(() => {
            // autoFocus moves focus into the Dialog's overlay (its start focus trap element)
            const dialogOverlay = document.querySelector(`.${Classes.DIALOG}`)?.closest(`.${Classes.OVERLAY}`);
            assert.isTrue(dialogOverlay?.contains(document.activeElement), "expected focus inside the dialog");
        });

        fireEvent.keyDown(document.activeElement!, { key: "Escape" });

        expect(onClose).toHaveBeenCalledOnce();
        assert.lengthOf(toaster.getToasts(), 1, "expected the toast to stay after Escape in the dialog");
        unmount();
    });

    it("clearing toasts keeps the body overlay-open class while a modal Dialog is still open", async () => {
        const toaster = await createToaster({ domRenderer: customDomRenderer });
        const { unmount } = render(
            <Dialog isOpen={true} title="Dialog">
                <button type="button">inside</button>
            </Dialog>,
        );
        await waitFor(() => assert.isTrue(document.body.classList.contains(Classes.OVERLAY_OPEN)));
        toaster.show({ message: "hello", timeout: 0 });
        await waitFor(() => assert.lengthOf(toaster.getToasts(), 1, "expected 1 toast"));
        toaster.clear();
        await waitFor(() => assert.lengthOf(toaster.getToasts(), 0, "expected 0 toasts"));
        assert.isTrue(
            document.body.classList.contains(Classes.OVERLAY_OPEN),
            "expected the Dialog to keep the body overlay-open class",
        );
        unmount();
    });
});
