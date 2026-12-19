export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true
  }
  return target.isContentEditable
}

export function hasModifierKey(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey
}

export function isAnyModalOpen(): boolean {
  if (typeof document === 'undefined') {
    return false
  }
  return Boolean(document.querySelector('[aria-modal="true"]'))
}

export function shouldIgnoreGlobalKey(event: KeyboardEvent): boolean {
  return hasModifierKey(event) || isTypingTarget(event.target) || isAnyModalOpen()
}
