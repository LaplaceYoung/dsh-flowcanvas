import { IconChevronRightOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives';

export function DisclosureSummary({ children, summaryRef }) {
  return <summary className="stem-disclosure-trigger" ref={summaryRef}>
    <IconChevronRightOutlineRegular className="stem-disclosure-icon" aria-hidden="true" />
    <span>{children}</span>
  </summary>;
}
