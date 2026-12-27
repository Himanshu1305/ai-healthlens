import type { ComponentPropsWithoutRef } from "react";
import { ReadingSidebar, type SidebarLink } from "@/components/ReadingSidebar";

/**
 * Long-read page frame: a reading column capped at 72ch, plus a sticky sidebar
 * at ≥ lg ("On this page", related links, upload CTA). Below lg it is a single
 * column and the sidebar is hidden. Extra props go on the outer element.
 */
export function ReadingLayout({
  children,
  related,
  className = "",
  ...rest
}: ComponentPropsWithoutRef<"div"> & { related?: SidebarLink[] }) {
  return (
    <div
      className={`mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:grid lg:grid-cols-[minmax(0,72ch)_15rem] lg:justify-center lg:gap-10 xl:grid-cols-[minmax(0,72ch)_22rem] xl:gap-14 print:block ${className}`}
      {...rest}
    >
      <div data-reading-column className="mx-auto w-full min-w-0 max-w-[72ch] print:max-w-none">
        {children}
      </div>
      <ReadingSidebar related={related} />
    </div>
  );
}
