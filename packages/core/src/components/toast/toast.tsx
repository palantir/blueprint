/*
 * Copyright 2024 Palantir Technologies, Inc. All rights reserved.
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

import classNames from "classnames";
import { forwardRef, useCallback, useEffect, useState } from "react";

import { XIcon } from "@blueprintjs/icons/next";

import { Classes, Utils } from "../../common";
import { DISPLAYNAME_PREFIX } from "../../common/props";
import { useTimeout } from "../../hooks/useTimeout";
import { ButtonGroup } from "../button/buttonGroup";
import { AnchorButton, Button } from "../button/buttons";
import { Icon } from "../icon/icon";

import type { ToastProps } from "./toastProps";

/**
 * Toast component.
 *
 * @see https://blueprintjs.com/docs/#core/components/toast
 */
export const Toast = forwardRef<HTMLDivElement, ToastProps>((props, ref) => {
    const {
        action,
        className,
        icon,
        intent,
        isCloseButtonShown = true,
        message,
        onClick,
        onDismiss,
        timeout = 5000,
    } = props;

    const [isTimeoutStarted, setIsTimeoutStarted] = useState(false);
    const startTimeout = useCallback(() => setIsTimeoutStarted(true), []);
    const clearTimeout = useCallback(() => setIsTimeoutStarted(false), []);

    // Per docs: "Providing a value less than or equal to 0 will disable the timeout (this is discouraged)."
    const isTimeoutEnabled = timeout != null && timeout > 0;

    // timeout is triggered & cancelled by updating `isTimeoutStarted` state
    useTimeout(
        () => {
            triggerDismiss(true);
        },
        isTimeoutStarted && isTimeoutEnabled ? timeout : null,
    );

    // start timeout on mount or change, cancel on unmount
    useEffect(() => {
        if (isTimeoutEnabled) {
            startTimeout();
        } else {
            clearTimeout();
        }
        return clearTimeout;
    }, [clearTimeout, startTimeout, isTimeoutEnabled, timeout]);

    const triggerDismiss = useCallback(
        (didTimeoutExpire: boolean) => {
            clearTimeout();
            onDismiss?.(didTimeoutExpire);
        },
        [clearTimeout, onDismiss],
    );

    const handleCloseClick = useCallback(() => triggerDismiss(false), [triggerDismiss]);

    const handleActionClick = useCallback(
        (e: React.MouseEvent<HTMLElement>) => {
            action?.onClick?.(e);
            triggerDismiss(false);
        },
        [action, triggerDismiss],
    );

    const handleToastClick = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            // clicks on nested interactive elements (action, close button, links in the message)
            // are handled by those elements and should not trigger the toast's own click action.
            // Clicks from portaled content (e.g. a Popover rendered inside the message) bubble through
            // the React tree but originate outside the toast's DOM subtree, so they are ignored as well.
            if (onClick == null || !isEventFromWithinTarget(e) || isEventFromInteractiveElement(e)) {
                return;
            }
            onClick(e);
            triggerDismiss(false);
        },
        [onClick, triggerDismiss],
    );

    const handleToastKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLDivElement>) => {
            // only handle key presses on the toast itself, not on its nested buttons
            if (onClick == null || e.target !== e.currentTarget || !Utils.isKeyboardClick(e)) {
                return;
            }
            e.preventDefault();
            e.currentTarget.click();
        },
        [onClick],
    );

    return (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- toast contains nested buttons
        <div
            className={classNames(
                Classes.TOAST,
                Classes.intentClass(intent),
                { [Classes.INTERACTIVE]: onClick != null },
                className,
            )}
            // Pause timeouts if users are hovering over or click on the toast. The toast may have
            // actions the user wants to click. It'd be a poor experience to "pull the toast" out
            // from under them.
            onBlur={startTimeout}
            onClick={handleToastClick}
            onFocus={clearTimeout}
            onKeyDown={handleToastKeyDown}
            onMouseEnter={clearTimeout}
            onMouseLeave={startTimeout}
            ref={ref}
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
        >
            <Icon icon={icon} />
            <span className={Classes.TOAST_MESSAGE} role="alert">
                {message}
            </span>
            <ButtonGroup variant="minimal">
                {action && <AnchorButton {...action} intent={undefined} onClick={handleActionClick} />}
                {isCloseButtonShown && <Button aria-label="Close" icon={<XIcon />} onClick={handleCloseClick} />}
            </ButtonGroup>
        </div>
    );
});
Toast.displayName = `${DISPLAYNAME_PREFIX}.Toast`;

const INTERACTIVE_ELEMENT_SELECTOR = [
    "a",
    "button",
    "input",
    "select",
    "textarea",
    "label",
    "summary",
    "[contenteditable]:not([contenteditable='false'])",
    "[tabindex]:not([tabindex='-1'])",
    ...[
        "button",
        "checkbox",
        "combobox",
        "link",
        "listbox",
        "menuitem",
        "menuitemcheckbox",
        "menuitemradio",
        "option",
        "radio",
        "scrollbar",
        "searchbox",
        "slider",
        "spinbutton",
        "switch",
        "tab",
        "textbox",
        "treeitem",
    ].map(role => `[role='${role}']`),
].join(", ");

/** Whether the event originated from a DOM node inside the event's current target (i.e. not from a portal). */
function isEventFromWithinTarget(e: React.SyntheticEvent<HTMLElement>) {
    const target = e.target;
    return target instanceof Node && e.currentTarget.contains(target);
}

/** Whether the event originated from an interactive element nested inside the event's current target. */
function isEventFromInteractiveElement(e: React.SyntheticEvent<HTMLElement>) {
    const target = e.target;
    if (!(target instanceof Element)) {
        return false;
    }
    const interactiveElement = target.closest(INTERACTIVE_ELEMENT_SELECTOR);
    return (
        interactiveElement != null &&
        interactiveElement !== e.currentTarget &&
        e.currentTarget.contains(interactiveElement)
    );
}

/** @deprecated Use `Toast` instead */
export const Toast2 = Toast;
export type Toast2 = typeof Toast;
