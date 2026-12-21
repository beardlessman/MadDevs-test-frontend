import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.tabIndex !== -1,
  )
}

type UseModalFocusOptions = {
  active: boolean
  enabled?: boolean
  containerRef: RefObject<HTMLElement | null>
  initialFocusRef?: RefObject<HTMLElement | null>
  onEscape: () => void
}

export function useModalFocus({
  active,
  enabled = true,
  containerRef,
  initialFocusRef,
  onEscape,
}: UseModalFocusOptions): void {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const onEscapeRef = useRef(onEscape)

  useEffect(() => {
    onEscapeRef.current = onEscape
  }, [onEscape])

  useEffect(() => {
    if (!active) {
      return
    }

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    return () => {
      previouslyFocusedRef.current?.focus()
    }
  }, [active])

  useEffect(() => {
    if (!active || !enabled) {
      return
    }

    const container = containerRef.current
    const initialFocus =
      initialFocusRef?.current ??
      (container ? getFocusableElements(container)[0] : undefined) ??
      container
    initialFocus?.focus()

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        onEscapeRef.current()
        return
      }

      if (event.key !== 'Tab' || !containerRef.current) {
        return
      }

      const focusable = getFocusableElements(containerRef.current)
      if (focusable.length === 0) {
        event.preventDefault()
        containerRef.current.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const current = document.activeElement
      const focusInside = current instanceof Node && containerRef.current.contains(current)

      if (event.shiftKey && (current === first || !focusInside)) {
        event.preventDefault()
        last?.focus()
        return
      }

      if (!event.shiftKey && (current === last || !focusInside)) {
        event.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [active, containerRef, enabled, initialFocusRef])
}
