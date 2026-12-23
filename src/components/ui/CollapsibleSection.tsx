import type { ReactNode } from "react";

interface CollapsibleSectionProps {
  isOpen: boolean;
  children: ReactNode;
  /** Animation duration in ms (default: 250) */
  duration?: number;
  className?: string;
  /** Classes for the inner wrapper (spacing between children goes here) */
  innerClassName?: string;
  id?: string;
}

/**
 * Animated collapsible section for accordions and expandable content.
 * Animates grid-template-rows 0fr -> 1fr, which tracks the content's real
 * height (a max-height transition spends most of its time in empty space,
 * so it feels laggy to close and abrupt to open). Closed content is inert so
 * hidden links and checkboxes stay out of the tab order.
 */
export function CollapsibleSection({
  isOpen,
  children,
  duration = 250,
  className = "",
  innerClassName = "",
  id,
}: CollapsibleSectionProps) {
  return (
    <div
      id={id}
      className={`grid transition-[grid-template-rows,opacity] ease-snappy motion-reduce:transition-none ${
        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      } ${className}`}
      aria-hidden={!isOpen}
      inert={!isOpen ? true : undefined}
      style={{ transitionDuration: `${duration}ms` }}
    >
      <div className={`min-h-0 overflow-hidden ${innerClassName}`}>{children}</div>
    </div>
  );
}
