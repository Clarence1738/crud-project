import { Farm, farmCan, ProductionCompare, ProductionTrend } from '../core/farm.service';
import { dayChange } from '../production/production-chart';
import { MODULE_ACCENTS, ModuleAccent } from '../shared/navigation';
import { Reminders } from './farm-reminders';

const NAIROBI = 'Africa/Nairobi';

/** "Good morning, Clarence" by the Nairobi clock; just the greeting when no name is known. */
export function greeting(name: string | null, now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: NAIROBI }).format(now));
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${part}, ${first}` : part;
}

/** "Monday 30 November" in Nairobi. */
export function todayLabel(now = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: NAIROBI }).format(now);
}

/** "Updated 15:24" by the Nairobi clock. */
export function updatedLabel(at: Date): string {
  return `Updated ${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: NAIROBI }).format(at)}`;
}

export interface QuickAction {
  id: 'task' | 'health' | 'activity' | 'transaction' | 'crop' | 'farm';
  label: string;
  icon: string;
  /** Pages that open their own add form; crop seasons and farms open on the dashboard. */
  route?: string;
}

/** The dashboard's New menu: only what this member's role may create on the active farm. */
export function quickActions(farm: Pick<Farm, 'role' | 'finance_access'> | null): QuickAction[] {
  if (!farm) return [{ id: 'farm', label: 'Farm', icon: 'home' }];
  const manage = farmCan.manageRecords(farm.role);
  const actions: (QuickAction | false)[] = [
    manage && { id: 'task', label: 'Task', icon: 'checklist', route: '/tasks?new=1' },
    { id: 'health', label: 'Health event', icon: 'favorites', route: '/health?new=1' },
    { id: 'activity', label: 'Crop activity', icon: 'product', route: '/activities?new=1' },
    farmCan.seeFinance(farm) && { id: 'transaction', label: 'Income or expense', icon: 'money', route: '/finance?new=1' },
    manage && { id: 'crop', label: 'Crop season', icon: 'rowfield' },
    { id: 'farm', label: 'Farm', icon: 'home' },
  ];
  return actions.filter((a): a is QuickAction => !!a);
}

/** Running income minus expenses for each day of the current month up to today (YYYY-MM-DD). */
export function monthNetSeries(rows: Record<string, unknown>[], today: string): number[] {
  const month = today.slice(0, 7);
  const day = Number(today.slice(8, 10));
  const daily = new Array<number>(day).fill(0);
  for (const row of rows) {
    const date = String(row['transaction_date'] ?? '').slice(0, 10);
    if (date.slice(0, 7) !== month || date > today) continue;
    const amount = Number(row['amount_kes'] ?? 0);
    daily[Number(date.slice(8, 10)) - 1] += row['type'] === 'Income' ? amount : -amount;
  }
  let total = 0;
  return daily.map((value) => (total += value));
}

export interface HeroTile {
  label: string;
  value: number;
  /** Decimal places shown for the value. */
  digits: number;
  unit: string;
  note: string;
  tone: 'up' | 'down' | 'warn' | 'neutral';
  accent: ModuleAccent;
  icon: string;
  route: string;
  spark: number[];
  sparkLabel: string;
}

/** The all-animals row, or the only animal type when there is just one. */
function totalRow(trend: ProductionTrend): ProductionCompare | undefined {
  return trend.compare.find((c) => c.species === null) ?? trend.compare[0];
}

function produceTile(trend: ProductionTrend): HeroTile {
  const row = totalRow(trend);
  const change = row ? dayChange(row) : null;
  const totals = trend.series.map((p) => p.total);
  // A half-recorded today would show as a dip, so the line stops at yesterday until today is complete.
  const spark = change === 'incomplete' ? totals.slice(0, -1) : totals;
  const unit = trend.unit;
  const digits = trend.kind === 'Eggs' ? 0 : 1;
  const note =
    change === 'incomplete'
      ? `${row?.animals_today ?? 0} of ${row?.animals_active ?? 0} recorded · in progress`
      : change === null
        ? `Yesterday ${row?.yesterday ?? 0} ${unit}`
        : `${change > 0 ? '+' : ''}${change}% vs yesterday`;
  return {
    label: `${trend.kind} today`,
    value: row?.today ?? trend.today,
    digits,
    unit,
    note,
    tone: change === 'incomplete' || change === null ? 'neutral' : change > 0 ? 'up' : change < 0 ? 'down' : 'neutral',
    accent: MODULE_ACCENTS.Livestock,
    icon: 'chart',
    route: '/production',
    spark,
    sparkLabel: `${trend.kind}, daily totals for the last ${spark.length} days`,
  };
}

/**
 * The four headline numbers for today: up to two kinds of produce, overdue work, and this
 * month's money (or health due when the user has no finance access).
 */
export function heroTiles(reminders: Reminders, produce: ProductionTrend[], monthNet: number[]): HeroTile[] {
  const tiles = produce.slice(0, 2).map(produceTile);
  const dueSoonTasks = reminders.items.filter((i) => i.route === '/tasks' && !i.overdue).length;
  tiles.push({
    label: 'Overdue tasks',
    value: reminders.overdueTasks,
    digits: 0,
    unit: '',
    note: dueSoonTasks ? `${dueSoonTasks} more due this week` : 'Nothing else due this week',
    tone: reminders.overdueTasks ? 'warn' : 'neutral',
    accent: MODULE_ACCENTS.Resources,
    icon: 'checklist',
    route: '/tasks',
    spark: [],
    sparkLabel: '',
  });
  const extras: HeroTile[] = [];
  if (reminders.month) {
    const { income, expenses } = reminders.month;
    extras.push({
      label: 'Net this month (KES)',
      value: income - expenses,
      digits: 0,
      unit: '',
      note: `In ${Math.round(income).toLocaleString('en-KE')} · Out ${Math.round(expenses).toLocaleString('en-KE')}`,
      tone: income - expenses >= 0 ? 'up' : 'down',
      accent: MODULE_ACCENTS.Finance,
      icon: 'money',
      route: '/finance',
      spark: monthNet,
      sparkLabel: 'Running net for this month',
    });
  }
  extras.push(
    {
      label: 'Health due',
      value: reminders.healthDue,
      digits: 0,
      unit: '',
      note: 'Treatments and vaccinations',
      tone: reminders.healthDue ? 'warn' : 'neutral',
      accent: MODULE_ACCENTS.Livestock,
      icon: 'favorites',
      route: '/health',
      spark: [],
      sparkLabel: '',
    },
    {
      label: 'Low stock',
      value: reminders.lowStock,
      digits: 0,
      unit: '',
      note: 'At or below the reorder level',
      tone: reminders.lowStock ? 'warn' : 'neutral',
      accent: MODULE_ACCENTS.Resources,
      icon: 'box',
      route: '/inventory',
      spark: [],
      sparkLabel: '',
    },
  );
  return [...tiles, ...extras].slice(0, 4);
}
