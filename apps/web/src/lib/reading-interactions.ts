import { createReadingScroll } from './reading-scroll';
import { mountVerticalScrollGauge } from './vertical-scroll-gauge';

export function mountReadingInteractions() {
  const gauge = document.querySelector<HTMLElement>('[data-scroll-gauge]');
  if (!gauge) return;
  const rail = document.querySelector<HTMLElement>('[data-reading-rail]');
  const progress = document.querySelector<HTMLElement>(
    '[data-reading-progress]',
  );
  const body = document.querySelector('[data-reading-body]');
  const headingsById = new Map(
    Array.from(
      body?.querySelectorAll<HTMLElement>('h2[id], h3[id]') ?? [],
      (heading) => [heading.id, heading],
    ),
  );
  const headingLinks = Array.from(
    rail?.querySelectorAll<HTMLAnchorElement>('a') ?? [],
  );
  const headings = headingLinks.flatMap((link) => {
    const heading = headingsById.get(decodeURIComponent(link.hash.slice(1)));
    return heading ? [heading] : [];
  });
  const scroll = createReadingScroll(headings);
  mountVerticalScrollGauge(gauge, scroll);

  if (
    rail &&
    progress &&
    headings.length &&
    headings.length === headingLinks.length
  ) {
    void import('./scroll-progress').then(({ mountScrollProgress }) => {
      mountScrollProgress(progress, scroll);
    });
    void import('./rail-toc').then(({ mountRailToc }) => {
      mountRailToc(rail, scroll);
    });
  }
}
