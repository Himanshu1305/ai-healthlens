/**
 * lib/nav-panels.ts — the slim panel→parameter structure that drives the
 * Parameters mega menu (desktop) and accordion (mobile), NAV Phase 2.
 *
 * Computed on the server from content/parameters at build time and passed down as
 * a prop, so the menu never triggers a runtime/client fetch (2.4). Only the display
 * label + slug of each parameter crosses to the client — never the heavy page
 * content. Empty panels (e.g. staging-gated tumour markers absent in production)
 * are dropped so the menu only shows panels a reader can actually open.
 */
import { PANELS, publishedParametersByPanel } from "@/content/parameters/data";

export interface NavPanelParam {
  slug: string;
  label: string;
}

export interface NavPanel {
  key: string;
  slug: string;
  name: string;
  params: NavPanelParam[];
}

export function getNavPanels(): NavPanel[] {
  return PANELS.map((p) => ({
    key: p.key,
    slug: p.slug,
    name: p.name,
    params: publishedParametersByPanel(p.key).map((x) => ({
      slug: x.slug,
      label: x.canonical,
    })),
  })).filter((p) => p.params.length > 0);
}
