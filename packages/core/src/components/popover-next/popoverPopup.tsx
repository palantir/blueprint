/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { useMergeRefs } from "@floating-ui/react";
import classNames from "classnames";
import { useRef } from "react";

import { Classes, type HTMLDivProps, Utils } from "../../common";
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

    const popoverHandlers: HTMLDivProps = {
        // always check popover clicks for dismiss class
        onClick: handlePopoverClick,
        // treat ENTER/SPACE keys the same as a click for accessibility
        onKeyDown: event => Utils.isKeyboardClick(event) && handlePopoverClick(event),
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

    const defaultAutoFocus = isHoverInteractionKind ? false : undefined;

    // A hover popover by default should not keep keyboard focus given `autoFocus` defaults to false for hover;
    // so popover doesn't auto receive focus, causing tabbing past the trigger to pull focus off the next element,
    // close the popover, and leave focus on nothing.
    const defaultEnforceFocus = isHoverInteractionKind ? false : undefined;

    const resolvedAutoFocus = autoFocus ?? defaultAutoFocus;
    const resolvedEnforceFocus = enforceFocus ?? defaultEnforceFocus;

    // A hover popover rendered in a portal is at the end of the document, it has nothing after its content
    // for the user to tab onto: continuing would drop focus off the page. `onFocusLeave` catches that and
    // closes the popover, moving focus to whatever follows the trigger instead.
    //
    // Only a hover popover overriding `autoFocus` to `true` AND `enforceFocus=false`requires this. Without
    // `autoFocus` the popover never receives focus, and with `enforceFocus` focus cannot leave the popover.
    const onFocusLeave =
        isHoverInteractionKind && resolvedAutoFocus && !resolvedEnforceFocus ? handleFocusLeave : undefined;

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
            autoFocus={resolvedAutoFocus}
            autoFocusContent={true}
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
            onFocusLeave={onFocusLeave}
            onOpened={onOpened}
            onOpening={onOpening}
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
