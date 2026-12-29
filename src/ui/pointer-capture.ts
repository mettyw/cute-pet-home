/** Captures a trusted pointer drag on the element so events continue outside it. */
export function captureTrustedPointer(element: Element, event: PointerEvent): void {
  if (!event.isTrusted) return;
  try {
    element.setPointerCapture(event.pointerId);
  } catch {
    // Synthetic events and pointers that are no longer active cannot be captured.
  }
}

/** Releases a pointer capture if the element still holds it. */
export function releasePointerCaptureIfHeld(element: Element, pointerId: number): void {
  try {
    if (element.hasPointerCapture(pointerId)) {
      element.releasePointerCapture(pointerId);
    }
  } catch {
    // The pointer may already be gone (e.g. blur or pointercancel).
  }
}
