// The chapter cursor follows the Rail TOC's reading offset and approaches the
// bottom of the viewport as scroll travel runs out.
export const clampProgress = (value: number) => Math.max(0, Math.min(1, value));

export function chapterPosition(
  offsets: number[],
  top: number,
  viewport: number,
  travel: number,
  inset: number,
) {
  if (travel && top >= travel - 1) return Math.max(0, offsets.length - 1);
  const line =
    top + Math.max(Math.min(inset, top), viewport - (travel - top)) + 1;
  let index = 0;
  while (index + 1 < offsets.length && offsets[index + 1] <= line) index++;
  const distance = offsets[index + 1] - offsets[index];
  return distance > 0
    ? index + clampProgress((line - offsets[index]) / distance)
    : index;
}

export interface ReadingScrollState {
  progress: number;
  travel: number;
  position: number;
  active: number;
  reduced: boolean;
  geometry: number;
}

const nativeScrollKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

export function createReadingScroll(headings: HTMLElement[]) {
  const page = document.documentElement;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new Set<(state: ReadingScrollState) => void>();
  const events = new AbortController();
  const passive = { passive: true, signal: events.signal };
  let frame = 0;
  let needsMeasure = true;
  let offsets: number[] = [];
  let inset = 96;
  let seek: number | undefined;
  const state: ReadingScrollState = {
    progress: 0,
    travel: 0,
    position: 0,
    active: 0,
    reduced: preference.matches,
    geometry: 0,
  };

  function measure() {
    needsMeasure = false;
    inset = parseFloat(getComputedStyle(page).scrollPaddingTop) || 0;
    offsets = headings.map(
      (heading) => heading.getBoundingClientRect().top + window.scrollY,
    );
    state.geometry++;
  }

  function sample() {
    frame = 0;
    if (needsMeasure) measure();
    const viewport = page.clientHeight || window.innerHeight;
    state.travel = Math.max(0, page.scrollHeight - viewport);
    const top = Math.max(0, Math.min(window.scrollY, state.travel));
    if (seek !== undefined && Math.abs(top - seek) <= 1) seek = undefined;
    state.progress = state.travel ? top / state.travel : 0;
    state.position = chapterPosition(
      offsets,
      top,
      viewport,
      state.travel,
      inset,
    );
    state.active = Math.floor(state.position);
    state.reduced = preference.matches;
    for (const listener of listeners) listener(state);
  }

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(sample);
  };
  const refresh = () => {
    needsMeasure = true;
    schedule();
  };

  function cancelSeek() {
    if (seek === undefined) return;
    seek = undefined;
    window.scrollTo({ top: window.scrollY, behavior: 'instant' });
  }

  function seekTo(top: number, smooth: boolean) {
    const travel = Math.max(
      0,
      page.scrollHeight - (page.clientHeight || window.innerHeight),
    );
    const target = Math.max(0, Math.min(top, travel));
    const animate =
      smooth && !preference.matches && Math.abs(window.scrollY - target) > 1;
    seek = animate ? target : undefined;
    window.scrollTo({ top: target, behavior: animate ? 'smooth' : 'instant' });
    schedule();
  }

  window.addEventListener('scroll', schedule, passive);
  window.addEventListener('resize', refresh, passive);
  window.addEventListener('pageshow', refresh, passive);
  window.addEventListener('pagehide', cancelSeek, passive);
  window.addEventListener(
    'popstate',
    () => {
      seek = undefined;
      refresh();
    },
    passive,
  );
  // Cancel the native smooth seek before native wheel, touch or key scrolling.
  window.addEventListener('wheel', cancelSeek, { ...passive, capture: true });
  window.addEventListener('touchstart', cancelSeek, {
    ...passive,
    capture: true,
  });
  window.addEventListener('pointerdown', cancelSeek, {
    ...passive,
    capture: true,
  });
  window.addEventListener('load', refresh, { ...passive, capture: true });
  window.addEventListener(
    'keydown',
    (event) => {
      if (!event.defaultPrevented && nativeScrollKeys.has(event.key))
        cancelSeek();
    },
    passive,
  );
  preference.addEventListener(
    'change',
    () => {
      cancelSeek();
      refresh();
    },
    passive,
  );
  document.fonts?.addEventListener('loadingdone', refresh, passive);
  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(refresh)
      : undefined;
  observer?.observe(document.body);
  const article = document.querySelector('[data-reading-body]');
  if (article) observer?.observe(article);
  sample();

  return {
    state,
    refresh,
    cancelSeek,
    subscribe(listener: (state: ReadingScrollState) => void) {
      listeners.add(listener);
      listener(state);
      return () => listeners.delete(listener);
    },
    seekProgress(progress: number, smooth = false) {
      seekTo(
        clampProgress(progress) *
          Math.max(
            0,
            page.scrollHeight - (page.clientHeight || window.innerHeight),
          ),
        smooth,
      );
    },
    seekHeading(index: number) {
      const heading = headings[index];
      if (!heading) return;
      measure();
      const fragment = '#' + encodeURIComponent(heading.id);
      if (location.hash !== fragment) history.pushState(null, '', fragment);
      seekTo(
        offsets[index] -
          Math.min(inset, page.clientHeight || window.innerHeight),
        true,
      );
    },
    dispose() {
      events.abort();
      observer?.disconnect();
      cancelAnimationFrame(frame);
      cancelSeek();
    },
  };
}

export type ReadingScroll = ReturnType<typeof createReadingScroll>;

export function isChapterClick(event: MouseEvent) {
  return (
    event.button === 0 &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}
