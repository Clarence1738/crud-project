import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DxDataGridComponent, DxiDataGridColumnComponent } from 'devextreme-angular/ui/data-grid';
import { DxPieChartComponent } from 'devextreme-angular/ui/pie-chart';
import { DxTemplateDirective } from 'devextreme-angular/core';
import { FarmMembers } from '../members/farm-members';
import { errorMessage } from '../core/api.service';
import { CropSeason, Farm, farmCan, FarmField, FarmOverview, FarmService, LivestockRecord, ProductionTrend } from '../core/farm.service';
import { AuthService } from '../core/auth.service';
import { buildReminders, nairobiToday, Reminders } from './farm-reminders';
import { Skeleton } from '../shared/skeleton';
import { ProductionChart } from '../production/production-chart';
import { EmptyState } from '../shared/empty-state';
import { PageBadge } from '../shared/page-badge';
import { Sparkline } from '../shared/sparkline';
import { MODULE_ACCENTS } from '../shared/navigation';
import { greeting, heroTiles, monthNetSeries, quickActions, QuickAction, todayLabel, updatedLabel } from './dashboard-summary';

@Component({ selector: 'app-farm-workspace', imports: [DecimalPipe, NgTemplateOutlet, RouterLink, FormsModule, DxDataGridComponent, DxiDataGridColumnComponent, DxPieChartComponent, DxTemplateDirective, FarmMembers, Skeleton, ProductionChart, EmptyState, PageBadge, Sparkline], templateUrl: './farm-workspace.html', styleUrls: ['./farm-workspace.css', './farm-land.css', '../shared/styles/farm-fluid.css', '../shared/styles/farm-collab.css', '../shared/styles/farm-preview.css', '../shared/styles/farm-theme.css', './dashboard.css'] })
export class FarmWorkspace implements OnInit {
  private readonly service = inject(FarmService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  readonly reminders = signal<Reminders | null>(null);
  /** Milk, eggs and wool for the last 14 days; empty when nothing is recorded. */
  readonly produce = signal<ProductionTrend[]>([]);
  /** Running net (KES) for each day of this month, for the money sparkline. */
  readonly monthNet = signal<number[]>([]);
  /** The reminders list shows the first three until the user expands it. */
  readonly showAllReminders = signal(false);
  readonly accents = MODULE_ACCENTS;
  readonly greeting = computed(() => greeting(this.auth.displayName()));
  readonly today = todayLabel();
  readonly hero = computed(() => {
    const r = this.reminders();
    return r ? heroTiles(r, this.produce(), this.monthNet()) : [];
  });
  readonly visibleReminders = computed(() => {
    const items = this.reminders()?.items ?? [];
    return this.showAllReminders() ? items : items.slice(0, 3);
  });
  readonly reminderDays = signal(7);
  /** When the dashboard data was last loaded, shown as "Updated 15:24". */
  readonly updatedAt = signal<Date | null>(null);
  readonly updated = computed(() => { const at = this.updatedAt(); return at ? updatedLabel(at) : ''; });
  /** Bumped by Refresh so the production chart reloads too. */
  readonly refreshTick = signal(0);
  readonly newMenuOpen = signal(false);
  /** Shortcuts in the New menu, limited to what this member may create. */
  readonly quickActions = computed(() => quickActions(this.activeFarm()));
  readonly hasLivestock = computed(() => (this.overview()?.livestock || 0) > 0);
  readonly farms = signal<Farm[]>([]);
  readonly activeFarm = signal<Farm | null>(null);
  readonly overview = signal<FarmOverview | null>(null);
  readonly crops = signal<CropSeason[]>([]);
  readonly fields = signal<FarmField[]>([]);
  readonly livestock = signal<LivestockRecord[]>([]);
  readonly busy = signal(false);
  /** True on first load and when switching farms, so a skeleton shows instead of empty or stale data. */
  readonly loading = signal(true);
  private loadedFarmId: string | null = null;
  readonly skeletonRows = [1, 2, 3];
  readonly error = signal('');
  readonly mode = computed(() => this.router.url.split(/[?#]/)[0].replace('/', '') || 'dashboard');
  readonly subtitle = computed(() => ({
    dashboard: "Today's position across land, crops, livestock and work that is due.",
    crops: 'Plan crop seasons on your fields and follow them through to harvest.',
    livestock: 'Register animals and groups, and keep their status up to date.',
  } as Record<string, string>)[this.mode()] ?? 'Your farms, the people who work on them, and invitations.');
  readonly form = signal<'farm'|'crop'|'livestock'|null>(null);
  readonly editingFarmId = signal<string|null>(null);
  readonly editingCropId = signal<string|null>(null);
  readonly editingLivestockId = signal<string|null>(null);
  readonly showArchived = signal(false);
  readonly canManage = computed(() => farmCan.manageRecords(this.activeFarm()?.role));
  readonly canEditFarm = (farm: Farm) => farmCan.manageFarm(farm.role);
  farmDraft = { name: '', county: 'Nakuru', location: '', size_hectares: null as number|null, notes: '' };
  cropDraft = this.emptyCrop();
  livestockDraft = this.emptyLivestock();
  readonly cropPalette = ['#3f7d4c','#d8a33f','#8b6f47','#bf563f'];
  readonly landChart = computed(() => {
    const land = this.overview()?.land;
    if (!land) return [];
    return [
      ...land.by_crop.map((item) => ({ label: item.crop, hectares: Number(item.hectares) })),
      ...(land.remaining_hectares > 0
        ? [{ label: 'Available land', hectares: land.remaining_hectares }]
        : []),
    ];
  });
  readonly landPalette = ['#3f7d4c','#d8a33f','#8b6f47','#bf563f','#dce5df'];

  async ngOnInit(): Promise<void> { await this.loadFarms(); }
  async loadFarms(): Promise<void> {
    this.busy.set(true); this.error.set('');
    this.loading.set(true);
    try {
      const farms = await this.service.farms();
      this.farms.set(farms);
      const selected = this.service.pickFarm(farms);
      if (selected) await this.selectFarm(selected.id);
    }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); this.loading.set(false); }
  }
  async selectFarm(id: string): Promise<void> {
    const farm = this.farms().find((item) => item.id === id) ?? null; this.activeFarm.set(farm);
    if (!farm) return;
    this.service.selectFarm(farm.id);
    this.busy.set(true);
    if (this.loadedFarmId !== id) { this.loading.set(true); this.overview.set(null); this.reminders.set(null); this.crops.set([]); this.livestock.set([]); }
    try { const [overview,crops,livestock,fields] = await Promise.all([this.service.overview(id),this.service.crops(id,this.showArchived()),this.service.livestock(id,this.showArchived()),this.service.operations(id,'fields')]); this.overview.set(overview); this.crops.set(crops.data); this.livestock.set(livestock.data); this.fields.set(fields as unknown as FarmField[]); if (this.mode() === 'dashboard') await this.loadReminders(farm); this.loadedFarmId = id; }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); this.loading.set(false); }
  }
  /** Reminder window comes from farm settings (FS section 9, default 7 days). */
  private async loadReminders(farm: Farm): Promise<void> {
    const days = (await this.service.settings(farm.id)).reminder_days || 7;
    this.reminderDays.set(days);
    const finance = farmCan.seeFinance(farm);
    const [tasks, health, inventory, equipment, money] = await Promise.all([
      this.service.operations(farm.id, 'tasks'), this.service.operations(farm.id, 'health'),
      this.service.operations(farm.id, 'inventory'), this.service.operations(farm.id, 'equipment'),
      finance ? this.service.operations(farm.id, 'finance') : Promise.resolve(null),
    ]);
    const today = nairobiToday();
    // Production is optional on the dashboard: a failure here must not hide the reminders.
    const produce = await this.service.productionSummary(farm.id, 14).catch(() => [] as ProductionTrend[]);
    this.produce.set(produce.filter((t) => t.series.some((p) => p.total > 0)));
    this.monthNet.set(money ? monthNetSeries(money, today) : []);
    this.showAllReminders.set(false);
    this.reminders.set(buildReminders({ tasks, health, inventory, equipment, finance: money }, today, days));
    this.updatedAt.set(new Date());
  }
  open(route: string): void { void this.router.navigateByUrl(route); }
  /** Reloads the dashboard in place, keeping what is on screen until the new numbers arrive. */
  async refresh(): Promise<void> {
    const farm = this.activeFarm();
    if (!farm || this.busy()) return;
    this.refreshTick.update((n) => n + 1);
    await this.selectFarm(farm.id);
  }
  runQuickAction(action: QuickAction): void {
    this.newMenuOpen.set(false);
    if (action.id === 'crop') this.openCrop();
    else if (action.id === 'farm') this.openNewFarm();
    else if (action.route) void this.router.navigateByUrl(action.route);
  }
  @HostListener('document:click', ['$event'])
  closeMenuOutside(event: MouseEvent): void {
    if (this.newMenuOpen() && !(event.target as HTMLElement | null)?.closest?.('.new-menu')) this.newMenuOpen.set(false);
  }
  @HostListener('document:keydown.escape')
  closeMenu(): void { this.newMenuOpen.set(false); }
  openNewFarm(): void {
    this.editingFarmId.set(null);
    this.farmDraft = { name: '', county: 'Nakuru', location: '', size_hectares: null, notes: '' };
    this.form.set('farm');
  }
  editFarm(farm: Farm): void {
    this.editingFarmId.set(farm.id);
    this.farmDraft = { name: farm.name, county: farm.county, location: farm.location ?? '', size_hectares: farm.size_hectares === null ? null : Number(farm.size_hectares), notes: farm.notes ?? '' };
    this.form.set('farm');
  }
  async saveFarm(): Promise<void> { await this.run(async()=>{ const id=this.editingFarmId(); const farm=id ? await this.service.updateFarm(id,this.farmDraft) : await this.service.createFarm(this.farmDraft); this.farms.update(v=>id ? v.map(item=>item.id===farm.id?farm:item) : [...v,farm]); this.form.set(null); this.editingFarmId.set(null); await this.selectFarm(farm.id); }); }
  openCrop(crop?: CropSeason): void {
    this.editingCropId.set(crop?.id ?? null);
    this.cropDraft = crop
      ? { crop: crop.crop, variety: crop.variety ?? '', field_id: crop.field_id ?? '', area_hectares: Number(crop.area_hectares), planted_on: crop.planted_on ?? '', expected_harvest_date: crop.expected_harvest_date ?? '', status: crop.status, expected_yield_kg: crop.expected_yield_kg === null ? null : Number(crop.expected_yield_kg), harvested_kg: Number(crop.harvested_kg ?? 0), notes: crop.notes ?? '' }
      : this.emptyCrop();
    this.form.set('crop');
  }
  openLivestock(record?: LivestockRecord): void {
    this.editingLivestockId.set(record?.id ?? null);
    this.livestockDraft = record
      ? { tracking_type: record.tracking_type, tag_number: record.tag_number ?? '', group_name: record.group_name ?? '', species: record.species, breed: record.breed ?? '', sex: record.sex ?? 'Female', quantity: record.quantity, birth_date: record.birth_date ?? '', status: record.status, location: record.location ?? '', notes: record.notes ?? '' }
      : this.emptyLivestock();
    this.form.set('livestock');
  }
  async saveCrop(): Promise<void> { const farm=this.activeFarm(); if(!farm)return; await this.run(async()=>{ const id=this.editingCropId(); if(id) await this.service.updateCrop(farm.id,id,this.cropDraft); else await this.service.createCrop(farm.id,this.cropDraft); this.form.set(null); this.editingCropId.set(null); await this.selectFarm(farm.id); }); }
  async saveLivestock(): Promise<void> { const farm=this.activeFarm(); if(!farm)return; await this.run(async()=>{ const id=this.editingLivestockId(); if(id) await this.service.updateLivestock(farm.id,id,this.livestockDraft); else await this.service.createLivestock(farm.id,this.livestockDraft); this.form.set(null); this.editingLivestockId.set(null); await this.selectFarm(farm.id); }); }
  /** Archiving hides a record from lists and dashboard totals without deleting its history. */
  async setArchived(kind: 'crop'|'livestock', id: string, archived: boolean): Promise<void> {
    const farm=this.activeFarm(); if(!farm)return;
    if(archived && !confirm(`Archive this ${kind==='crop'?'crop season':'livestock record'}? It will be hidden from lists and dashboard totals until restored.`)) return;
    await this.run(async()=>{ if(kind==='crop') await this.service.archiveCrop(farm.id,id,archived); else await this.service.archiveLivestock(farm.id,id,archived); await this.selectFarm(farm.id); });
  }
  async toggleArchived(): Promise<void> { this.showArchived.update(v=>!v); const farm=this.activeFarm(); if(farm) await this.selectFarm(farm.id); }
  joinCode = '';
  async membershipChanged(farm: Farm | null): Promise<void> {
    if (farm) this.service.selectFarm(farm.id); else this.service.clearSelection();
    this.activeFarm.set(null);
    await this.loadFarms();
  }
  async joinWithCode(): Promise<void> { await this.run(async()=>{ const farm=await this.service.acceptInvitation(this.joinCode); this.joinCode=''; await this.membershipChanged(farm); }); }
  private emptyCrop() { return { crop: 'Maize', variety: '', field_id: '', area_hectares: null as number|null, planted_on: '', expected_harvest_date: '', status: 'Planned', expected_yield_kg: null as number|null, harvested_kg: 0, notes: '' }; }
  private emptyLivestock() { return { tracking_type: 'Individual', tag_number: '', group_name: '', species: 'Dairy cattle', breed: '', sex: 'Female', quantity: 1, birth_date: '', status: 'Active', location: '', notes: '' }; }
  private async run(task:()=>Promise<void>): Promise<void> { this.busy.set(true); this.error.set(''); try{await task();}catch(e){this.error.set(errorMessage(e));}finally{this.busy.set(false);} }
}
