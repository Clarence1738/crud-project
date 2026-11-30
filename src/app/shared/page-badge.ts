import { Component, inject } from '@angular/core';
import { PageContext } from './page-context';

/** Coloured icon and area name shown above a page title, e.g. "LIVESTOCK". */
@Component({
  selector: 'app-page-badge',
  template: `<span
    class="page-badge"
    [style.--badge-fg]="page.accent().fg"
    [style.--badge-soft]="page.accent().soft"
    ><span class="page-badge-icon dx-icon dx-icon-{{ page.item().icon }}" aria-hidden="true"></span
    >{{ page.item().group }}</span
  >`,
  styles: `
    :host {
      display: block;
      margin-bottom: 8px;
    }
    .page-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--badge-fg);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .page-badge-icon {
      display: grid;
      place-items: center;
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: var(--badge-soft);
      color: var(--badge-fg);
      font-size: 14px;
    }
  `,
})
export class PageBadge {
  readonly page = inject(PageContext);
}
