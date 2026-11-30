import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { MODULE_ACCENTS, navItemFor } from './navigation';

/** Which page and area the user is on, and that area's accent colours. */
@Injectable({ providedIn: 'root' })
export class PageContext {
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  readonly item = computed(() => navItemFor(this.url()));
  readonly accent = computed(() => MODULE_ACCENTS[this.item().group]);
}
