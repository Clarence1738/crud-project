import { Component, computed, input } from '@angular/core';

/**
 * A small trend line for a single series (no axes or legend; the tile's title names it).
 * The last point is marked so "today" stands out. Values are spread across the full width.
 */
@Component({
  selector: 'app-sparkline',
  template: `@if (path(); as p) {
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" role="img" [attr.aria-label]="label()">
      <path [attr.d]="p.area" [attr.fill]="color()" fill-opacity="0.12" stroke="none" />
      <path [attr.d]="p.line" fill="none" [attr.stroke]="color()" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
    </svg>
    <span class="dot" [style.left.%]="p.lastX" [style.top.%]="(p.lastY / 32) * 100" [style.background]="color()"></span>
  }`,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 36px;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .dot {
      position: absolute;
      width: 7px;
      height: 7px;
      border: 2px solid #fff;
      border-radius: 50%;
      transform: translate(-50%, -50%);
    }
  `,
})
export class Sparkline {
  readonly values = input.required<number[]>();
  readonly color = input('#166a4f');
  /** Screen-reader description of the trend, e.g. "Milk, last 14 days". */
  readonly label = input('Trend');

  readonly path = computed(() => {
    const v = this.values();
    if (v.length < 2) return null;
    const min = Math.min(...v);
    const max = Math.max(...v);
    const span = max - min || 1;
    const pad = 3;
    const points = v.map((value, i) => [(i / (v.length - 1)) * 100, pad + (1 - (value - min) / span) * (32 - pad * 2)]);
    const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
    const [lastX, lastY] = points[points.length - 1];
    return { line, area: `${line} L100,32 L0,32 Z`, lastX, lastY };
  });
}
