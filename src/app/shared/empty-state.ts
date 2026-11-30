import { Component, inject, input, output } from '@angular/core';
import { PageContext } from './page-context';

export type EmptyIllustration = 'field' | 'cow' | 'crate' | 'coins' | 'tasks' | 'tools' | 'docs' | 'barn';

/**
 * Friendly "nothing here yet" panel: a farm line illustration in the current area's colour,
 * a title, one helpful sentence and, when the user may add something, a primary button.
 */
@Component({
  selector: 'app-empty-state',
  template: `<section
    class="empty-state"
    [style.--es-fg]="page.accent().fg"
    [style.--es-soft]="page.accent().soft"
    role="status"
  >
    <svg class="art" viewBox="0 0 160 110" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="80" cy="98" rx="62" ry="7" fill="var(--es-soft)" stroke="none" />
      @switch (illustration()) {
        @case ('field') {
          <circle cx="126" cy="24" r="10" fill="var(--es-soft)" />
          <path d="M18 92 L58 52 L142 52 L118 92 Z" fill="var(--es-soft)" />
          <path d="M44 92 L72 52 M70 92 L88 52 M96 92 L104 52 M122 92 L120 52" />
          <path d="M40 46 v-12 m0 4 c-6 0 -8 -4 -8 -8 c6 0 8 4 8 8 m0 -2 c6 0 8 -4 8 -8 c-6 0 -8 4 -8 8" />
        }
        @case ('cow') {
          <path d="M40 50 q0 -12 14 -12 h44 q16 0 16 14 v20 q0 8 -8 8 h-54 q-12 0 -12 -10 Z" fill="var(--es-soft)" />
          <path d="M50 80 v14 M64 80 v14 M92 80 v14 M104 80 v14" />
          <path d="M114 46 q8 -4 14 0 q6 4 4 14 q-2 8 -10 8 q-8 0 -10 -8" fill="#fff" />
          <path d="M114 44 l-4 -8 M130 44 l4 -8" />
          <circle cx="118" cy="54" r="1.5" fill="currentColor" /><circle cx="126" cy="54" r="1.5" fill="currentColor" />
          <path d="M60 50 q8 6 16 0 M80 66 q6 -6 12 0" />
          <path d="M40 54 q-8 6 -6 16" />
        }
        @case ('crate') {
          <path d="M34 54 h92 v38 h-92 Z" fill="var(--es-soft)" />
          <path d="M34 66 h92 M34 80 h92 M58 54 v38 M102 54 v38" />
          <circle cx="58" cy="44" r="9" fill="#fff" /><circle cx="78" cy="40" r="10" fill="#fff" /><circle cx="100" cy="44" r="9" fill="#fff" />
          <path d="M78 30 q2 -6 8 -6" />
        }
        @case ('coins') {
          <rect x="70" y="34" width="62" height="40" rx="6" fill="var(--es-soft)" />
          <circle cx="101" cy="54" r="9" />
          <path d="M78 42 h6 M118 66 h6" />
          <ellipse cx="50" cy="86" rx="22" ry="7" fill="#fff" /><path d="M28 86 v-10 M72 86 v-10" />
          <ellipse cx="50" cy="76" rx="22" ry="7" fill="#fff" /><path d="M28 76 v-10 M72 76 v-10" />
          <ellipse cx="50" cy="66" rx="22" ry="7" fill="var(--es-soft)" />
        }
        @case ('tasks') {
          <rect x="46" y="20" width="68" height="76" rx="8" fill="var(--es-soft)" />
          <rect x="64" y="14" width="32" height="12" rx="4" fill="#fff" />
          <path d="M58 44 l4 4 l8 -8 M78 44 h24 M58 62 l4 4 l8 -8 M78 62 h24 M60 80 h8 M78 80 h18" />
        }
        @case ('tools') {
          <circle cx="104" cy="56" r="20" fill="var(--es-soft)" />
          <circle cx="104" cy="56" r="7" fill="#fff" />
          <path d="M104 30 v6 M104 76 v6 M78 56 h6 M124 56 h6 M86 38 l4 4 M118 70 l4 4 M86 74 l4 -4 M118 42 l4 -4" />
          <path d="M34 92 l30 -30 m0 0 c-6 -10 2 -22 14 -18 l-8 8 l2 6 l6 2 l8 -8 c4 12 -8 20 -18 14" fill="#fff" />
        }
        @case ('docs') {
          <path d="M44 28 h40 l16 16 v52 h-56 Z" fill="#fff" />
          <path d="M60 18 h40 l16 16 v52 h-12" />
          <path d="M84 28 v16 h16" fill="var(--es-soft)" />
          <path d="M54 58 h34 M54 68 h34 M54 78 h22" />
        }
        @default {
          <path d="M36 92 V52 L80 26 L124 52 V92 Z" fill="var(--es-soft)" />
          <path d="M66 92 V66 h28 v26 M66 66 l28 26 M94 66 l-28 26" />
          <path d="M28 56 L80 22 L132 56" />
          <rect x="72" y="42" width="16" height="12" rx="2" fill="#fff" />
        }
      }
    </svg>
    <h2>{{ title() }}</h2>
    <p>{{ message() }}</p>
    @if (actionLabel()) {
      <button type="button" class="primary" (click)="action.emit()">
        <span class="dx-icon dx-icon-add" aria-hidden="true"></span>{{ actionLabel() }}
      </button>
    }
    <ng-content />
  </section>`,
  styles: `
    .empty-state {
      display: grid;
      justify-items: center;
      gap: 6px;
      padding: 40px 24px 44px;
      border: 1px dashed var(--fm-border-strong, #cfd9d4);
      border-radius: var(--fm-radius, 12px);
      background: var(--fm-surface, #fff);
      text-align: center;
    }
    .art {
      width: 170px;
      height: auto;
      margin-bottom: 8px;
      color: var(--es-fg);
    }
    h2 {
      margin: 0;
      color: var(--fm-text, #1a2b25);
      font-size: 18px;
    }
    p {
      max-width: 440px;
      margin: 0 0 10px;
      color: var(--fm-text-muted, #5f6f69);
      font-size: 14px;
      line-height: 1.5;
    }
    button.primary {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 38px;
      padding: 8px 16px;
      border: 1px solid var(--fm-primary, #166a4f);
      border-radius: 8px;
      background: var(--fm-primary, #166a4f);
      color: #fff;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    button.primary:hover {
      background: var(--fm-primary-hover, #10563f);
    }
  `,
})
export class EmptyState {
  readonly page = inject(PageContext);
  readonly illustration = input<EmptyIllustration>('barn');
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  /** Button text; no button when empty (e.g. the user's role cannot add records). */
  readonly actionLabel = input<string>('');
  readonly action = output<void>();
}
