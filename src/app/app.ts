import { afterNextRender, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AuthService } from './core/auth.service';
import { FarmService } from './core/farm.service';
import { errorMessage } from './core/api.service';
import { MODULE_ACCENTS, NAV_ITEMS } from './shared/navigation';

@Component({
  selector: 'app-root',
  imports: [FormsModule, RouterOutlet],
  templateUrl: './app.html',
  styleUrls: ['./app.css', './app-login.css'],
})
export class App {
  readonly auth = inject(AuthService);
  readonly loginError = signal('');
  email = '';
  password = '';
  name = '';
  confirmation = '';
  registering = false;
  readonly ready = signal(false);
  readonly busy = signal(false);
  readonly menuOpen = signal(false);
  readonly sections = NAV_ITEMS;
  readonly accents = MODULE_ACCENTS;
  private readonly router = inject(Router);
  private readonly farms = inject(FarmService);
  readonly section = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => this.sectionFor(event.urlAfterRedirects)),
    ),
    { initialValue: this.sectionFor(this.router.url) },
  );

  constructor() {
    afterNextRender(() => {
      void this.initialize();
    });
  }

  private async initialize(): Promise<void> {
    try {
      await this.auth.restore();
    } catch (error) {
      this.loginError.set(errorMessage(error));
    } finally {
      this.ready.set(true);
    }
  }

  async login(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.loginError.set('');
    try {
      if (this.registering)
        await this.auth.register(this.name, this.email, this.password, this.confirmation);
      else await this.auth.login(this.email, this.password);
    } catch (error) {
      this.loginError.set(errorMessage(error));
    } finally {
      this.password = '';
      this.confirmation = '';
      this.busy.set(false);
    }
  }

  async logout(): Promise<void> {
    if (this.busy()) return;
    this.loginError.set('');
    this.busy.set(true);
    try {
      await this.auth.logout();
      this.farms.clearSelection();
      this.email = '';
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.loginError.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  navigate(route: string): void {
    this.menuOpen.set(false);
    void this.router.navigateByUrl(route);
  }

  private sectionFor(url: string): number {
    const path = url.split(/[?#]/)[0];
    return Math.max(0, this.sections.findIndex((item) => item.route === path));
  }
}
