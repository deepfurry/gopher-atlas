// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  createMotionScope,
  mountHeroScrollHint,
} from '../apps/web/src/lib/motion';
import { mountSelect } from '../apps/web/src/lib/explorer';

let preference: EventTarget & { matches: boolean };
const native: {
  cancel: ReturnType<typeof vi.fn>;
  onfinish?: () => void;
  playbackRate: number;
  currentTime: number;
  target: Element;
  timing: KeyframeAnimationOptions;
}[] = [];
const originalAnimate = Element.prototype.animate;
beforeEach(() => {
  preference = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preference);
  native.length = 0;
  Element.prototype.animate = vi.fn(function (this: Element, _frames, timing) {
    const animation = {
      cancel: vi.fn(),
      playbackRate: 1,
      currentTime: 200,
      target: this,
      timing: timing as KeyframeAnimationOptions,
    };
    native.push(animation);
    return animation as unknown as Animation;
  });
});
function heroSetup() {
  document.body.innerHTML =
    '<div class="header-inner"><a class="brand">Brand</a><nav id="primary-navigation"></nav><div data-header-mobile></div></div><section class="home-hero"><div data-hero-copy><p data-hero-eyebrow>Atlas</p><h1 data-hero-title>Title</h1><p data-hero-subtitle>Subtitle</p><div data-hero-actions><a>Articles</a><a>Notes</a></div></div><a data-hero-scroll>Scroll<span class="icon"></span></a></section>';
  let intersect!: IntersectionObserverCallback;
  const disconnect = vi.fn();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const dispose = mountHeroScrollHint()!;
  const hero = document.querySelector<HTMLElement>('.home-hero')!;
  const visibility = (isIntersecting: boolean) =>
    intersect(
      [{ isIntersecting } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
  return { hero, dispose, disconnect, visibility };
}
it('runs only the scroll hint while the Hero is visible, and resumes on pageshow', () => {
  const { hero, dispose, disconnect, visibility } = heroSetup();
  expect(native).toHaveLength(0);
  visibility(true);
  expect(hero.dataset.scrollActive).toBe('true');
  visibility(false);
  expect(hero.dataset.scrollActive).toBe('false');
  visibility(true);
  window.dispatchEvent(new Event('pagehide'));
  expect(hero.dataset.scrollActive).toBe('false');
  window.dispatchEvent(new Event('pageshow'));
  expect(hero.dataset.scrollActive).toBe('true');
  expect(native).toHaveLength(0);
  dispose();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(hero.dataset.scrollActive).toBeUndefined();
});

it('updates the scroll hint when reduced motion changes', () => {
  preference.matches = true;
  const { hero, dispose, visibility } = heroSetup();
  visibility(true);
  expect(hero.dataset.scrollActive).toBe('false');
  preference.matches = false;
  preference.dispatchEvent(new Event('change'));
  expect(hero.dataset.scrollActive).toBe('true');
  expect(native).toHaveLength(0);
  dispose();
});

it('leaves the Header and Hero visible without JavaScript entrance animations', () => {
  document.body.innerHTML =
    '<header class="header-inner"><a>Brand</a></header>';
  expect(mountHeroScrollHint()).toBeUndefined();
  vi.stubGlobal('IntersectionObserver', undefined);
  document.body.innerHTML +=
    '<section class="home-hero"><h1>Title</h1></section>';
  expect(mountHeroScrollHint()).toBeUndefined();
  expect(native).toHaveLength(0);
  expect(document.querySelector('header')?.style.opacity).toBe('');
  expect(document.querySelector('h1')?.style.opacity).toBe('');
});
afterEach(() => {
  window.dispatchEvent(new Event('pagehide'));
  Element.prototype.animate = originalAnimate;
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});
it('cancels a previous transition immediately, restores CSS and never runs its stale close callback', async () => {
  const element = document.createElement('div');
  document.body.append(element);
  const motion = createMotionScope(),
    closed = vi.fn();
  motion.exit(element, closed);
  expect(native).toHaveLength(2);
  const closing = [...native];
  motion.enter([element]);
  expect(
    closing.every((animation) => animation.cancel.mock.calls.length > 0),
  ).toBe(true);
  for (const animation of native.slice(2)) animation.onfinish?.();
  await vi.waitFor(() => expect(element.style.opacity).toBe(''));
  expect(element.style.transform).toBe('');
  expect(closed).not.toHaveBeenCalled();
  motion.dispose();
});
it('settles in-flight transitions when reduced motion changes, and skips future animation', () => {
  const element = document.createElement('div');
  const motion = createMotionScope(),
    closed = vi.fn();
  motion.exit(element, closed);
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  expect(closed).toHaveBeenCalledOnce();
  expect(element.style.opacity).toBe('');
  expect(
    native.every((animation) => animation.cancel.mock.calls.length > 0),
  ).toBe(true);
  const count = native.length;
  motion.enter([element]);
  expect(native).toHaveLength(count);
  motion.dispose();
});
it('a closing Select is inert immediately and rapid reopening retains keyboard selection and visibility', async () => {
  document.body.innerHTML =
    '<div data-select data-open="false"><input value=""><button><span data-value>All</span></button><div role="listbox"><button role="option" data-value="">All</button><button role="option" data-value="go">Go</button></div></div>';
  const root = document.querySelector<HTMLElement>('[data-select]')!;
  const trigger = root.querySelector('button')!,
    list = root.querySelector<HTMLElement>('[role=listbox]')!;
  mountSelect(root)();
  trigger.click();
  trigger.click();
  expect(root.dataset.leaving).toBe('true');
  expect(list.inert).toBe(true);
  expect(list.getAttribute('aria-hidden')).toBe('true');
  trigger.click();
  root.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
  );
  expect(document.activeElement?.textContent).toBe('Go');
  expect(list.inert).toBe(false);
  expect(root.dataset.leaving).toBeUndefined();
  root.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  );
  expect(document.activeElement).toBe(trigger);
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  expect(root.dataset.open).toBe('false');
  expect(root.dataset.leaving).toBeUndefined();
  expect(list.style.opacity).toBe('');
});
