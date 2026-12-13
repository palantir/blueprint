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

import classNames from "classnames";

import { type ActionProps, Classes, DISPLAYNAME_PREFIX, type LinkProps } from "../../common";
import { Icon } from "../icon/icon";

export interface BreadcrumbProps extends ActionProps<HTMLAnchorElement | HTMLButtonElement>, LinkProps {
    children?: React.ReactNode;

    /** Whether this breadcrumb is the current breadcrumb. */
    current?: boolean;

    /**
     * Pass through value to icon's title attribute. Should be used for breadcrumbs without
     * text or children defined.
     */
    iconTitle?: string;

    /**
     * Click event handler. `currentTarget` is a `<button>` when only `onClick` is set, otherwise an `<a>`.
     */
    onClick?: React.MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;

    /** Focus event handler. `currentTarget` is a `<button>` when only `onClick` is set, otherwise an `<a>`. */
    onFocus?: React.FocusEventHandler<HTMLAnchorElement | HTMLButtonElement>;
}

/**
 * Breadcrumb component.
 *
 * @see https://blueprintjs.com/docs/#core/components/breadcrumbs
 */
export const Breadcrumb: React.FC<BreadcrumbProps> = props => {
    const classes = classNames(
        Classes.BREADCRUMB,
        {
            [Classes.BREADCRUMB_CURRENT]: props.current,
            [Classes.DISABLED]: props.disabled,
        },
        props.className,
    );

    const icon = props.icon != null ? <Icon title={props.iconTitle} icon={props.icon} /> : undefined;

    if (props.href == null && props.onClick == null) {
        return (
            <span className={classes}>
                {icon}
                {props.text}
                {props.children}
            </span>
        );
    }
    if (props.href == null) {
        // An <a> without href takes focus but is not activated by Enter or Space, so click-only
        // breadcrumbs render as a native button, which is keyboard operable and supports `disabled`.
        // See https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a#onclick_events
        return (
            <button
                className={classes}
                disabled={props.disabled}
                onClick={props.onClick}
                onFocus={props.onFocus}
                type="button"
            >
                {icon}
                {props.text}
                {props.children}
            </button>
        );
    }

    return (
        <a
            className={classes}
            href={props.href}
            onClick={props.disabled ? undefined : props.onClick}
            onFocus={props.disabled ? undefined : props.onFocus}
            tabIndex={props.disabled ? undefined : 0}
            target={props.target}
        >
            {icon}
            {props.text}
            {props.children}
        </a>
    );
};

Breadcrumb.displayName = `${DISPLAYNAME_PREFIX}.Breadcrumb`;
