import { springValue } from 'motion';
import { clampProgress, type ReadingScroll } from './reading-scroll';

// Adapted from TuneShape's vertical-scroll-gauge (MIT).
const gaugeSpring = {
  stiffness: 300,
  damping: 36,
  mass: 0.6,
  restDelta: 0.001,
};
const scrollSteps: Readonly<Record<string, number>> = {
  ArrowUp: -0.025,
  ArrowDown: 0.025,
  ArrowRight: 0.025,
  ArrowLeft: -0.025,
  PageDown: 0.1,
  PageUp: -0.1,
};

export function gaugeKeyProgress(key: string, progress: number) {
  if (key === 'Home') return 0;
  if (key === 'End') return 1;
  return Object.hasOwn(scrollSteps, key)
    ? clampProgress(progress + scrollSteps[key])
    : undefined;
}

export function mountVerticalScrollGauge(
  gauge: HTMLElement,
  scroll: ReadingScroll,
) {
  const track = gauge.querySelector<HTMLElement>('.vertical-gauge-track')!;
  const label = track.querySelector<HTMLElement>('.vertical-gauge-percent')!;
  const displayed = springValue(scroll.state.progress, gaugeSpring);
  const events = new AbortController();
  const options = { signal: events.signal };
  let lastProgress = -1;
  let pointer:
    { id: number; x: number; y: number; dragging: boolean } | undefined;

  const paint = (value: number) =>
    track.style.setProperty(
      '--gauge-position',
      clampProgress(value) * 100 + '%',
    );
  const unpaint = displayed.on('change', paint);
  paint(displayed.get());

  function stopPointer() {
    if (!pointer) return;
    const id = pointer.id;
    pointer = undefined;
    delete gauge.dataset.dragging;
    if (gauge.hasPointerCapture(id)) gauge.releasePointerCapture(id);
  }

  const unsubscribe = scroll.subscribe(({ travel, progress, reduced }) => {
    const next = Math.round(progress * 100);
    if (label.textContent !== next + '%') {
      label.textContent = next + '%';
      gauge.setAttribute('aria-valuenow', String(next));
      gauge.setAttribute('aria-valuetext', label.textContent);
    }
    if (travel === 0 && !gauge.hidden) {
      stopPointer();
      if (document.activeElement === gauge)
        document
          .querySelector<HTMLElement>('#main')
          ?.focus({ preventScroll: true });
    }
    gauge.hidden = travel === 0;
    if (reduced || pointer?.dragging) {
      displayed.jump(progress);
      paint(progress);
    } else if (progress !== lastProgress) displayed.set(progress);
    lastProgress = progress;
  });

  const moved = (event: PointerEvent) =>
    Math.hypot(event.clientX - pointer!.x, event.clientY - pointer!.y) > 6;
  function seekPointer(event: PointerEvent, smooth: boolean) {
    const { top, height } = track.getBoundingClientRect();
    if (height) scroll.seekProgress((event.clientY - top) / height, smooth);
  }

  gauge.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0 || pointer) return;
      event.preventDefault();
      gauge.focus({ preventScroll: true });
      pointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        dragging: false,
      };
      gauge.setPointerCapture(event.pointerId);
    },
    options,
  );
  gauge.addEventListener(
    'pointermove',
    (event) => {
      if (
        pointer?.id !== event.pointerId ||
        (!pointer.dragging && !moved(event))
      )
        return;
      pointer.dragging = true;
      gauge.dataset.dragging = 'true';
      seekPointer(event, false);
    },
    options,
  );
  gauge.addEventListener(
    'pointerup',
    (event) => {
      if (pointer?.id !== event.pointerId) return;
      const click = !pointer.dragging && !moved(event);
      seekPointer(event, click);
      if (!click) {
        const travel = scroll.state.travel;
        const value = travel ? window.scrollY / travel : 0;
        displayed.jump(value);
        paint(value);
      }
      stopPointer();
    },
    options,
  );
  for (const type of ['lostpointercapture', 'pointercancel'] as const)
    gauge.addEventListener(
      type,
      (event) => {
        if (pointer?.id === event.pointerId) stopPointer();
      },
      options,
    );
  window.addEventListener('blur', stopPointer, options);
  window.addEventListener('pagehide', stopPointer, options);

  gauge.addEventListener(
    'keydown',
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const next = gaugeKeyProgress(event.key, scroll.state.progress);
      if (next === undefined) return;
      event.preventDefault();
      scroll.seekProgress(next);
    },
    options,
  );

  return () => {
    events.abort();
    stopPointer();
    unsubscribe();
    unpaint();
    displayed.stop();
  };
}
