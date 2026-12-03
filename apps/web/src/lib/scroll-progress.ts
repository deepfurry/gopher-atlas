import { chapterKey, keepRowVisible } from './rail-toc';
import { isChapterClick, type ReadingScroll } from './reading-scroll';
import { at, follow, springFrames } from './reading-spring';

// TuneShape Scroll Progress: an independent pill and menu crossfade inside a
// retargetable spring shell. Neither layer wraps against the animated shell.
export function mountScrollProgress(root: HTMLElement, scroll: ReadingScroll) {
  const surface = root.querySelector<HTMLElement>('.reading-progress-surface')!;
  const button = root.querySelector<HTMLButtonElement>(
    '.reading-progress-pill',
  )!;
  const menu = root.querySelector<HTMLElement>('.reading-progress-menu')!;
  const links = Array.from(menu.querySelectorAll<HTMLAnchorElement>('a'));
  const highlight = menu.querySelector<HTMLElement>(
    '.reading-progress-highlight',
  )!;
  const ring = button.querySelector<SVGCircleElement>('.ring-fill')!;
  const label = button.querySelector<HTMLElement>(
    '.reading-progress-current-label',
  )!;
  const old = button.querySelector<HTMLElement>('.reading-progress-old-label')!;
  const size = root.querySelector<HTMLElement>('.reading-progress-pill-size')!;
  const sizeLabel = size.querySelector<HTMLElement>(
    '.reading-progress-size-label',
  )!;
  const labels = links.map((link) => link.textContent!.trim());
  const events = new AbortController();
  const options = { signal: events.signal };
  let open = false,
    hovered = false,
    suppressHover = false;
  let active = -1,
    geometry = -1,
    measured = false;
  let pillWidth = 0,
    pillHeight = 0,
    menuWidth = 0,
    menuHeight = 0;
  let highlightTop = 0,
    previousWidth = 0;
  const width = at(0),
    height = at(0),
    radius = at(0);
  const layer = at(0),
    blend = at(1),
    cursor = at(0);
  const progress = at(scroll.state.progress);

  function paint(seconds: number, snap = false) {
    const targetWidth = open ? menuWidth : pillWidth;
    const targetHeight = open ? menuHeight : pillHeight;
    const targetRadius = open ? 26 : pillHeight / 2;
    const values = [
      [width, targetWidth, 16, 0.025],
      [height, targetHeight, 16, 0.025],
      [radius, targetRadius, 16, 0.025],
      [layer, Number(open), 8 / 0.24, 0.002],
      [blend, 1, 8 / 0.22, 0.002],
      [cursor, highlightTop, 16, 0.025],
      [progress, scroll.state.progress, 8 / 0.45, 0.0002],
    ] as const;
    let moving = false;
    for (const [spring, target, rate, precision] of values) {
      if (snap) Object.assign(spring, at(target));
      else moving = follow(spring, target, seconds, rate, precision) || moving;
    }
    surface.style.width = width.position + 'px';
    surface.style.height = height.position + 'px';
    surface.style.borderRadius = radius.position + 'px';
    button.style.opacity = String(1 - layer.position);
    menu.style.opacity = String(layer.position);
    label.style.opacity = String(blend.position);
    old.style.opacity = String(1 - blend.position);
    highlight.style.transform = `translateY(${cursor.position}px)`;
    ring.setAttribute(
      'stroke-dashoffset',
      String(100 * (1 - progress.position)),
    );
    return moving;
  }
  const frames = springFrames(paint);

  function update() {
    if (scroll.state.reduced || !measured) {
      frames.stop();
      paint(0, true);
      measured = true;
    } else frames.start();
  }

  function measure(resized: boolean) {
    // The hidden pill has a viewport-based maximum width, independent of the
    // animated box. The actual menu is already laid out at its fixed width.
    pillWidth = Math.ceil(size.getBoundingClientRect().width);
    pillHeight = Math.ceil(size.getBoundingClientRect().height);
    if (resized) {
      menuWidth = menu.offsetWidth;
      menuHeight = menu.offsetHeight;
    }
    root.style.setProperty('--pill-width', pillWidth + 'px');
    root.style.setProperty('--pill-height', pillHeight + 'px');
    previousWidth = sizeLabel.offsetWidth;
    const row = links[active].parentElement!;
    highlightTop = row.offsetTop;
    highlight.style.height = row.offsetHeight + 'px';
  }

  function setOpen(next: boolean, focus = false) {
    if (open === next) return;
    open = next;
    root.dataset.open = String(open);
    button.setAttribute('aria-expanded', String(open));
    button.tabIndex = open ? -1 : 0;
    menu.inert = !open;
    if (open) {
      if (focus || document.activeElement === button)
        links[active].focus({ preventScroll: true });
      keepRowVisible(menu, links[active].parentElement!);
    } else if (focus) button.focus({ preventScroll: true });
    update();
  }

  function close(focus = false) {
    suppressHover = hovered;
    setOpen(false, focus);
  }

  const unsubscribe = scroll.subscribe((state) => {
    root.hidden = state.travel === 0;
    if (root.hidden) {
      frames.stop();
      measured = false;
      return;
    }
    const changed = active !== state.active;
    if (changed) {
      links[active]?.removeAttribute('aria-current');
      if (active >= 0 && blend.position >= 0.5) {
        old.textContent = label.textContent;
        old.style.inlineSize = previousWidth + 'px';
        blend.position = 1 - blend.position;
      }
      // Retain the more visible label on interruption. The two layers always
      // share opacity, so a burst of chapter changes cannot blank the pill.
      blend.velocity = 0;
      active = state.active;
      links[active].setAttribute('aria-current', 'location');
      label.textContent = sizeLabel.textContent = labels[active];
    }
    const resized = geometry !== state.geometry || !measured;
    if (changed || resized) {
      measure(resized);
      geometry = state.geometry;
      if (open) keepRowVisible(menu, links[active].parentElement!);
    }
    const accessibleName = `${root.dataset.chaptersLabel} · ${labels[active]} · ${Math.round(state.progress * 100)}%`;
    if (button.getAttribute('aria-label') !== accessibleName)
      button.setAttribute('aria-label', accessibleName);
    update();
  });

  surface.addEventListener(
    'pointerenter',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      hovered = true;
      if (!suppressHover) setOpen(true);
    },
    options,
  );
  surface.addEventListener(
    'pointerleave',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      hovered = suppressHover = false;
      if (!root.contains(document.activeElement)) setOpen(false);
    },
    options,
  );
  button.addEventListener('click', () => setOpen(true, true), options);
  root.addEventListener(
    'focusout',
    (event) => {
      if (
        !hovered &&
        !(
          event.relatedTarget instanceof Node &&
          root.contains(event.relatedTarget)
        )
      )
        setOpen(false);
    },
    options,
  );
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (open && !root.contains(event.target as Node)) close();
    },
    options,
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (open && event.key === 'Escape') {
        const restoreFocus = root.contains(document.activeElement);
        if (restoreFocus) event.preventDefault();
        close(restoreFocus);
      }
    },
    options,
  );
  window.addEventListener(
    'pagehide',
    () => {
      setOpen(false);
      hovered = suppressHover = false;
      frames.stop();
    },
    options,
  );

  links.forEach((link, index) => {
    link.addEventListener(
      'click',
      (event) => {
        if (!isChapterClick(event)) return;
        event.preventDefault();
        close(root.contains(document.activeElement));
        scroll.seekHeading(index);
      },
      options,
    );
    link.addEventListener(
      'keydown',
      (event) => {
        const next = chapterKey(event.key, index, links.length);
        if (
          next === undefined ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        event.preventDefault();
        links[next].focus({ preventScroll: true });
        keepRowVisible(menu, links[next].parentElement!);
      },
      options,
    );
  });
  return () => {
    events.abort();
    unsubscribe();
    frames.stop();
  };
}
