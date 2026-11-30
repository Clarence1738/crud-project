import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { App } from './app';
import { AuthService } from './core/auth.service';
import { DocumentService } from './documents/document.service';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { routes } from './app.routes';
import { RecordRevisionsService } from './core/record-revisions.service';
import { FarmService } from './core/farm.service';
// Load the lazy dashboard (and DevExtreme) while the file is collected, not inside a test's timer.
import './workspace/farm-workspace';

describe('App shell', () => {
  const auth = {
    user: signal<string | null>(null),
    isAdmin: signal(false),
    displayName: signal<string | null>('Alice Wanjiru'),
    restore: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
  };
  // Every FarmService call the shell and dashboard make, so no call throws mid-load.
  const farms = {
    farms: vi.fn(),
    pickFarm: vi.fn(),
    selectFarm: vi.fn(),
    clearSelection: vi.fn(),
    overview: vi.fn(),
    crops: vi.fn(),
    livestock: vi.fn(),
  };
  const revisions = { documents: signal<string | null>(null) };

  beforeEach(async () => {
    vi.resetAllMocks();
    // jsdom has no canvas encoder. DevExtreme checks for one when creating a chart.
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,');
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    auth.user.set(null);
    auth.restore.mockResolvedValue(undefined);
    farms.farms.mockResolvedValue([]);
    farms.pickFarm.mockReturnValue(null);
    await TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      imports: [App],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: auth },
        { provide: FarmService, useValue: farms },
        { provide: RecordRevisionsService, useValue: revisions },
        {
          provide: DocumentService,
          useValue: {
            list: vi.fn().mockResolvedValue({ data: [], current_page: 1, last_page: 1 }),
          },
        },
      ],
    }).compileComponents();
  });

  it('opens the farm workspace for a signed-in user', async () => {
    auth.user.set('alice@example.com');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    const [workspace] = await fixture.getDeferBlocks();
    await workspace.render(DeferBlockState.Complete);
    // Wait for the heading itself rather than whenStable(): with no farms the dashboard keeps
    // background work alive in jsdom, so "fully idle" may never be reported.
    await vi.waitFor(
      () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('app-farm-workspace h1')?.textContent?.trim()).toMatch(
          /^Good (morning|afternoon|evening), Alice$/,
        );
      },
      { timeout: 4_000, interval: 100 },
    );
  });

  it('shows the login and loads no farm data for a guest', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(farms.farms).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#login-title')).toBeTruthy();
  });
});
