import { at, follow, springFrames } from './reading-spring';
import { isChapterClick, type ReadingScroll } from './reading-scroll';

type Point = { x: number; y: number };

// TuneShape Rail TOC path and arc-length interpolation. A depth change
// reserves short vertical legs and bends diagonally between the measured rows.
export function railPath(nodes: Point[]) {
  const points: Point[] = [];
  const lengths: number[] = [];
  const nodeLengths: number[] = [];
  let total = 0;
  function add(point: Point) {
    const previous = points.at(-1);
    if (previous)
      total += Math.hypot(point.x - previous.x, point.y - previous.y);
    points.push(point);
    lengths.push(total);
  }
  add({ x: nodes[0].x, y: 0 });
  nodes.forEach((node, index) => {
    const previous = nodes[index - 1];
    if (previous && previous.x !== node.x) {
      const leg = Math.min(12, (node.y - previous.y) * 0.28);
      add({ x: previous.x, y: previous.y + leg });
      add({ x: node.x, y: node.y - leg });
    }
    add(node);
    nodeLengths.push(total);
  });
  function point(distance: number): Point {
    const length = Math.max(0, Math.min(total, distance));
    let segment = 1;
    while (segment + 1 < lengths.length && lengths[segment] < length) segment++;
    const a = points[segment - 1],
      b = points[segment];
    const fraction =
      (length - lengths[segment - 1]) /
      (lengths[segment] - lengths[segment - 1] || 1);
    return { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
  }
  return {
    total,
    path: points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' '),
    locate(position: number) {
      const at = Math.max(0, Math.min(nodes.length - 1, position));
      const index = Math.floor(at),
        start = nodeLengths[index];
      const length =
        start + ((nodeLengths[index + 1] ?? start) - start) * (at - index);
      const before = point(length - 0.5),
        after = point(length + 0.5);
      const angle =
        (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI +
        90;
      return { ...point(length), length, angle };
    },
  };
}

export function keepRowVisible(scroller: HTMLElement, row: HTMLElement) {
  const port = scroller.getBoundingClientRect(),
    bounds = row.getBoundingClientRect();
  if (bounds.top < port.top) scroller.scrollTop += bounds.top - port.top;
  else if (bounds.bottom > port.top + scroller.clientHeight)
    scroller.scrollTop += bounds.bottom - (port.top + scroller.clientHeight);
}

export function mountRailToc(rail: HTMLElement, scroll: ReadingScroll) {
  const list = rail.querySelector<HTMLOListElement>('.rail-toc-list')!;
  const rows = Array.from(list.children) as HTMLElement[];
  const links = rows.map((row) => row.querySelector<HTMLAnchorElement>('a')!);
  const port = rail.querySelector<HTMLElement>('.rail-toc-scroll')!;
  const svg = rail.querySelector<SVGSVGElement>('.rail-toc-art')!;
  const paths = svg.querySelectorAll<SVGPathElement>('[data-rail-path]');
  const dots = svg.querySelectorAll<SVGCircleElement>('[data-rail-node]');
  const dotGaps = svg.querySelectorAll<SVGCircleElement>(
    '[data-rail-node-gap]',
  );
  const gaps = svg.querySelectorAll<SVGCircleElement>('[data-rail-gap]');
  const plane = svg.querySelector<SVGGElement>('[data-rail-plane]')!;
  const events = new AbortController();
  let track: ReturnType<typeof railPath> | undefined;
  let geometry = -1,
    active = -1,
    direction = 1;
  let turnAt = scroll.state.position;
  const position = at(scroll.state.position),
    rotation = at(180);

  function paint(seconds: number, snap = false) {
    if (!track) return false;
    const target = scroll.state.position;
    if (snap) Object.assign(position, at(target));
    const moving = !snap && follow(position, target, seconds, 9 / 0.52, 0.0001);
    const { x, y, length, angle } = track.locate(position.position);
    const bearing = angle + (direction < 0 ? 180 : 0);
    const shortest =
      bearing + 360 * Math.round((rotation.position - bearing) / 360);
    if (snap) Object.assign(rotation, at(bearing));
    const turning = !snap && follow(rotation, shortest, seconds, 30, 0.02);
    plane.setAttribute(
      'transform',
      `translate(${x} ${y}) rotate(${rotation.position})`,
    );
    for (const gap of gaps) {
      gap.setAttribute('cx', String(x));
      gap.setAttribute('cy', String(y));
    }
    paths[1].setAttribute('stroke-dasharray', `${length} ${track.total + 1}`);
    for (const [index, dot] of dots.entries())
      dot.toggleAttribute('data-read', index <= position.position + 0.001);
    return moving || turning;
  }
  const frames = springFrames(paint);

  function measure(snap = false) {
    if (!list.offsetHeight) {
      track = undefined;
      return;
    }
    const nodes = rows.map((row) => ({
      x: row.dataset.depth === '3' ? 20 : 6,
      y: row.offsetTop + row.offsetHeight / 2,
    }));
    track = railPath(nodes);
    svg.setAttribute('height', String(list.offsetHeight));
    for (const mask of svg.querySelectorAll('mask')) {
      mask.setAttribute('width', '38');
      mask.setAttribute('height', String(list.offsetHeight));
      mask.setAttribute('x', '0');
      mask.setAttribute('y', '0');
    }
    for (const path of paths) path.setAttribute('d', track.path);
    nodes.forEach(({ x, y }, index) => {
      for (const node of [dots[index], dotGaps[index]]) {
        node.setAttribute('cx', String(x));
        node.setAttribute('cy', String(y));
      }
    });
    paint(0, snap);
  }

  const unsubscribe = scroll.subscribe((state) => {
    const resized = geometry !== state.geometry;
    const changed = active !== state.active;
    if (resized) {
      measure(!track || state.reduced);
      geometry = state.geometry;
    }
    if (changed) {
      links[active]?.removeAttribute('aria-current');
      active = state.active;
      links[active].setAttribute('aria-current', 'location');
    }
    if (!track) return;
    if (changed || resized) keepRowVisible(port, rows[active]);
    const displacement =
      track.locate(state.position).length - track.locate(turnAt).length;
    if (displacement * direction > 0) turnAt = state.position;
    else if (Math.abs(displacement) > 2) {
      direction *= -1;
      turnAt = state.position;
    }
    if (state.reduced) {
      frames.stop();
      paint(0, true);
    } else frames.start();
  });
  const resize =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          measure(!track || scroll.state.reduced);
          if (track && active >= 0) keepRowVisible(port, rows[active]);
        })
      : undefined;
  resize?.observe(list);
  links.forEach((link, index) => {
    link.addEventListener(
      'click',
      (event) => {
        if (!isChapterClick(event)) return;
        event.preventDefault();
        scroll.seekHeading(index);
      },
      { signal: events.signal },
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
        keepRowVisible(port, rows[next]);
        scroll.seekHeading(next);
      },
      { signal: events.signal },
    );
  });
  return () => {
    unsubscribe();
    events.abort();
    resize?.disconnect();
    frames.stop();
  };
}

export function chapterKey(key: string, index: number, count: number) {
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return Math.min(count - 1, index + 1);
    case 'ArrowUp':
    case 'ArrowLeft':
      return Math.max(0, index - 1);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return undefined;
  }
}
