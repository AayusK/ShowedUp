import type { ReactNode } from "react";
import { Icon } from "./Icon";

/**
 * The strip at the top of a page shown in preview mode (not signed in): says the names and
 * numbers below are samples, and offers the sign-in that turns the page into the real thing.
 */
export function PreviewNotice({ title = "You’re looking at a preview", text, children }: { title?: string; text: ReactNode; children?: ReactNode }) {
  return <div className="dash-signin preview-notice" role="note">
    <Icon name="spark" size={22}/>
    <div><strong>{title}</strong><span>{text}</span></div>
    {children}
  </div>;
}

/** A small "Sample" tag next to a heading or list in preview mode. */
export function SampleTag() {
  return <span className="sample-tag">Sample</span>;
}
