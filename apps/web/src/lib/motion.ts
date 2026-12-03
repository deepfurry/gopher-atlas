import { animate } from 'motion/mini';

export const reducedMotion = () =>
  typeof matchMedia !== 'function' ||
  matchMedia('(prefers-reduced-motion: reduce)').matches;

// Each independently operated region owns a scope. State/DOM updates never wait
// for an animation. Cancellation restores CSS instead of leaving inline opacity.
export function createMotionScope() {
  const preference =
    typeof matchMedia === 'function'
      ? matchMedia('(prefers-reduced-motion: reduce)')
      : undefined;
  const jobs = new Set<(finish: boolean) => void>();
  const cancel = () => [...jobs].forEach((settle) => settle(false));
  const finish = () => [...jobs].forEach((settle) => settle(true));
  const changed = () => {
    if (preference?.matches) finish();
  };
  preference?.addEventListener('change', changed);
  window.addEventListener('pagehide', finish);

  function play(
    element: HTMLElement,
    opacity: number[],
    translate: number[],
    duration: number,
    done?: () => void,
  ) {
    if (
      !preference ||
      preference.matches ||
      typeof element.animate !== 'function'
    ) {
      done?.();
      return;
    }
    const original = [element.style.opacity, element.style.transform];
    let controls: ReturnType<typeof animate> | undefined;
    const settle = (complete: boolean) => {
      if (!jobs.delete(settle)) return;
      controls?.cancel();
      element.style.opacity = original[0];
      element.style.transform = original[1];
      if (complete) done?.();
    };
    jobs.add(settle);
    try {
      controls = animate(
        element,
        {
          opacity,
          transform: translate.map((y) => `translateY(${y}px)`),
        },
        { duration, ease: 'easeOut' },
      );
      void controls.then(() => settle(true));
    } catch {
      // Unsupported animation APIs must not leave menus or content inaccessible.
      settle(true);
    }
  }
  return {
    cancel,
    finish,
    enter(
      elements: HTMLElement[],
      options: { duration?: number; distance?: number; opacity?: number } = {},
    ) {
      cancel();
      for (const element of elements)
        play(
          element,
          [options.opacity ?? 0.65, 1],
          [options.distance ?? 4, 0],
          options.duration ?? 0.2,
        );
    },
    exit(element: HTMLElement, done: () => void) {
      cancel();
      play(element, [1, 0], [0, 4], 0.16, done);
    },
    dispose() {
      finish();
      preference?.removeEventListener('change', changed);
      window.removeEventListener('pagehide', finish);
    },
  };
}

export function mountHeroScrollHint() {
  const hero = document.querySelector<HTMLElement>('.home-hero');
  if (!hero || typeof IntersectionObserver !== 'function') return;

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  const update = () => {
    hero.dataset.scrollActive = String(
      visible && !document.hidden && !preference.matches,
    );
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  const hide = () => {
    hero.dataset.scrollActive = 'false';
  };
  observer.observe(hero);
  preference.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', update);
  return () => {
    observer.disconnect();
    preference.removeEventListener('change', update);
    document.removeEventListener('visibilitychange', update);
    window.removeEventListener('pagehide', hide);
    window.removeEventListener('pageshow', update);
    delete hero.dataset.scrollActive;
  };
}
