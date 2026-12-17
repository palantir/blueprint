/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useMergeRefs } from "@floating-ui/react";
import classNames from "classnames";
import { useCallback, useRef } from "react";

import { Classes, type HTMLDivProps, Utils } from "../../common";
import { getKeyboardFocusableElements } from "../overlay/overlayUtils";
import { Overlay2 } from "../overlay2/overlay2";
import { PopoverArrow } from "../popover/popoverArrow";
import { PopoverAnimation, PopoverInteractionKind } from "../popover/popoverProps";
import { getBasePlacement, getTransformOrigin } from "../popover/popperUtils";

import { POPOVER_NEXT_DEFAULT_ANIMATION, POPOVER_NEXT_DEFAULT_ARROW, type PopoverPopupProps } from "./popoverNextProps";

export function PopoverPopup(props: PopoverPopupProps) {
    const {
        animation = POPOVER_NEXT_DEFAULT_ANIMATION,
        arrow = POPOVER_NEXT_DEFAULT_ARROW,
        arrowRef,
        autoFocus,
        backdropProps,
        canEscapeKeyClose,
        captureDismiss = false,
        content,
        enforceFocus,
        floatingData,
        handleContentFocusChange,
        handleFocusLeave,
        handleMouseEnter,
        handleMouseLeave,
        handleOverlayClose,
        handlePopoverClick,
        hasBackdrop = false,
        hasDarkParent,
        inheritDarkTheme = true,
        interactionKind = PopoverInteractionKind.CLICK,
        isClosingViaEscapeKeypress,
        isHoverInteractionKind,
        lazy = false,
        matchTargetWidth = false,
        onClosed,
        onClosing,
        onOpened,
        onOpening,
        popoverClassName,
        popoverRef,
        portalClassName,
        portalContainer,
        transitionDuration = 300,
        usePortal = true,
        wasFocusInsidePopover,
    } = props;

    const transitionContainerElement = useRef<HTMLDivElement>(null);

    const arrowStyle: React.CSSProperties = {
        left: floatingData.middlewareData.arrow?.x,
        position: "absolute",
        top: floatingData.middlewareData.arrow?.y,
    };

    const isReferenceHidden = floatingData.context.middlewareData.hide?.referenceHidden ?? false;
    const hasPopperEscaped = floatingData.context.middlewareData.hide?.escaped ?? false;

    const transformOrigin = getTransformOrigin(
        floatingData.placement,
        arrow
            ? {
                  left: cssPropertyToString(arrowStyle.left),
                  top: cssPropertyToString(arrowStyle.top),
              }
            : undefined,
    );

    // A hover popover takes neither focus nor focus enforcement by default: tabbing past the trigger
    // would otherwise pull focus off the next element, close the popover, and leave focus on nothing.
    // Every other interaction kind keeps Overlay2's defaults, which are `true` for both.
    const resolvedAutoFocus = autoFocus ?? !isHoverInteractionKind;
    const resolvedEnforceFocus = enforceFocus ?? !isHoverInteractionKind;

    // `handleOpening` handles `autoFocus` instead of Overlay2, honouring `resolvedAutoFocus` by
    // focusing the popover content itself. Overlay2 would focus its start focus trap, which sits
    // outside the popover, so PopoverNext reads that as the user moving away and closes.
    const selfFocus = {
        // Overlay2 never focuses a popover, whatever the consumer asked for.
        autoFocus: false,
        // Overlay2 would normally assign the content a `0` tabIndex when it is the one putting
        // focus onto it, so supply our own. `-1` is focusable by `handleOpening` but not a stop
        // in the tab order.
        tabIndex: resolvedAutoFocus ? -1 : undefined,
    };

    const handleOpening = useCallback(
        (node: HTMLElement) => {
            if (resolvedAutoFocus) {
                // Defer so Overlay2 records the trigger as the element to return focus to first.
                requestAnimationFrame(() => transitionContainerElement.current?.focus({ preventScroll: true }));
            }
            onOpening?.(node);
        },
        [onOpening, resolvedAutoFocus],
    );

    // A hover popover renders in a portal and is at the end of the document, tabbing past its content
    // would drop focus off the page. Close it and hand focus back to trigger instead.
    // If `enforceFocus=true`, Overlay2's traps wrap focus back inside, so Tab never leaves.
    const canTabAwayClose = isHoverInteractionKind && resolvedAutoFocus && !resolvedEnforceFocus;

    const handleTabAway = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const container = event.currentTarget;
        // React bubbles events through portals, so ignore Tab from an overlay rendered inside this one.
        if (event.key !== "Tab" || !container.contains(event.target as Node)) {
            return;
        }
        const focusables = getKeyboardFocusableElements(container);
        const isLeaving = event.shiftKey
            ? event.target === container || event.target === focusables[0]
            : focusables.length === 0 || event.target === focusables[focusables.length - 1];

        if (isLeaving) {
            event.preventDefault();
            handleFocusLeave();
        }
    };

    const popoverHandlers: HTMLDivProps = {
        // always check popover clicks for dismiss class
        onClick: handlePopoverClick,
        onKeyDown: event => {
            // treat ENTER/SPACE keys the same as a click for accessibility
            if (Utils.isKeyboardClick(event)) {
                handlePopoverClick(event);
            } else if (canTabAwayClose) {
                handleTabAway(event);
            }
        },
    };
    if (
        interactionKind === PopoverInteractionKind.HOVER ||
        (!usePortal && interactionKind === PopoverInteractionKind.HOVER_TARGET_ONLY)
    ) {
        popoverHandlers.onMouseEnter = handleMouseEnter;
        popoverHandlers.onMouseLeave = handleMouseLeave;
    }
    if (isHoverInteractionKind) {
        popoverHandlers.onFocus = () => handleContentFocusChange(true);
        popoverHandlers.onBlur = event => {
            // Blur also fires when focus moves between two elements inside the popover, so only
            // report leaving when the element focused next is outside it.
            const isFocusStillInside =
                transitionContainerElement.current?.contains(event.relatedTarget as Node) ?? false;
            handleContentFocusChange(isFocusStillInside);
        };
    }

    const basePlacement = getBasePlacement(floatingData.placement);
    const popoverClasses = classNames(
        Classes.POPOVER,
        {
            [Classes.DARK]: inheritDarkTheme && hasDarkParent,
            [Classes.POPOVER_MINIMAL_ANIMATION]: animation === PopoverAnimation.MINIMAL,
            [Classes.POPOVER_CAPTURING_DISMISS]: captureDismiss,
            [Classes.POPOVER_MATCH_TARGET_WIDTH]: matchTargetWidth,
            [Classes.POPOVER_REFERENCE_HIDDEN]: isReferenceHidden,
            [Classes.POPOVER_POPPER_ESCAPED]: hasPopperEscaped,
        },
        `${Classes.POPOVER_CONTENT_PLACEMENT}-${basePlacement}`,
        popoverClassName,
    );

    // Override shouldReturnFocusOnClose based on interaction type:
    // - Hover interactions: only once the popover has actually taken focus. One opened by the
    //   pointer never held focus, so there is nothing to hand back, and restoring would send the
    //   user to wherever focus sat beforehand — usually the very start of the document.
    // - ESC keypress: always true (keyboard users need focus returned)
    // - Otherwise: use prop value (defaults to true)
    const shouldReturnFocusOnClose = isHoverInteractionKind
        ? props.shouldReturnFocusOnClose && wasFocusInsidePopover
        : isClosingViaEscapeKeypress || props.shouldReturnFocusOnClose;

    const ref = useMergeRefs([floatingData.refs.setFloating, transitionContainerElement]);

    return (
        <Overlay2
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={selfFocus.autoFocus}
            backdropClassName={Classes.POPOVER_BACKDROP}
            backdropProps={backdropProps}
            canEscapeKeyClose={canEscapeKeyClose}
            canOutsideClickClose={interactionKind === PopoverInteractionKind.CLICK}
            childRef={transitionContainerElement}
            enforceFocus={resolvedEnforceFocus}
            hasBackdrop={hasBackdrop}
            isOpen={floatingData.isOpen}
            lazy={lazy}
            onClose={handleOverlayClose}
            onClosed={onClosed}
            onClosing={onClosing}
            onOpened={onOpened}
            onOpening={handleOpening}
            portalClassName={portalClassName}
            portalContainer={portalContainer}
            shouldReturnFocusOnClose={shouldReturnFocusOnClose}
            transitionDuration={transitionDuration}
            transitionName={Classes.POPOVER}
            usePortal={usePortal}
        >
            <div
                className={Classes.POPOVER_TRANSITION_CONTAINER}
                style={floatingData.floatingStyles}
                ref={ref}
                tabIndex={selfFocus.tabIndex}
                {...popoverHandlers}
            >
                <div className={popoverClasses} ref={popoverRef} style={{ transformOrigin }}>
                    {arrow && (
                        <PopoverArrow
                            arrowProps={{ ref: arrowRef, style: arrowStyle }}
                            placement={floatingData.placement}
                        />
                    )}
                    <div className={Classes.POPOVER_CONTENT}>{content}</div>
                </div>
            </div>
        </Overlay2>
    );
}

function cssPropertyToString(value: string | number | undefined): string {
    if (value === "") {
        return value;
    }
    if (value == null || isNaN(Number(value))) {
        return "";
    }
    return `${value}px`;
}
