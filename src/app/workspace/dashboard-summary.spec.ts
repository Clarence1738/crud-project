import { ProductionTrend } from '../core/farm.service';
import { MODULE_ACCENTS } from '../shared/navigation';
import { greeting, heroTiles, monthNetSeries, quickActions, todayLabel, updatedLabel } from './dashboard-summary';
import { Reminders } from './farm-reminders';

const reminders = (over: Partial<Reminders> = {}): Reminders => ({
  overdueTasks: 2,
  healthDue: 1,
  lowStock: 3,
  maintenanceDue: 0,
  month: { income: 50000, expenses: 20000 },
  items: [
    { title: 'Spray maize', detail: 'Task', date: '2026-11-28', overdue: true, route: '/tasks' },
    { title: 'Order feed', detail: 'Task', date: '2026-12-02', overdue: false, route: '/tasks' },
  ],
  ...over,
});

const milk = (today: number, compare: Partial<ProductionTrend['compare'][number]> = {}): ProductionTrend => ({
  kind: 'Milk',
  unit: 'litres',
  species: ['Dairy cattle'],
  series: [10, 12, 11, today].map((total, i) => ({ date: `2026-11-2${i}`, total, Morning: total, Midday: 0, Evening: 0, 'Whole day': 0 })),
  today,
  last7_average: 11,
  change_percent: null,
  by_species: [],
  compare: [
    {
      species: 'Dairy cattle',
      today,
      yesterday: 11,
      yesterday_same_sessions: 11,
      change_percent: null,
      sessions: [{ session: 'Morning', today, yesterday: 11 }],
      animals_today: 2,
      animals_active: 2,
      animals_yesterday: 2,
      per_animal_yesterday: 5.5,
      ...compare,
    },
  ],
});

describe('dashboard summary', () => {
  it('greets by the Nairobi time of day with the first name', () => {
    expect(greeting('Clarence Wachira', new Date('2026-11-30T05:00:00Z'))).toBe('Good morning, Clarence'); // 08:00
    expect(greeting('Clarence', new Date('2026-11-30T11:00:00Z'))).toBe('Good afternoon, Clarence'); // 14:00
    expect(greeting(null, new Date('2026-11-30T16:00:00Z'))).toBe('Good evening'); // 19:00
    expect(todayLabel(new Date('2026-11-30T05:00:00Z'))).toBe('Monday 30 November');
  });

  it('builds the running net for the month up to today', () => {
    const rows = [
      { type: 'Income', amount_kes: 1000, transaction_date: '2026-11-01' },
      { type: 'Expense', amount_kes: 300, transaction_date: '2026-11-03' },
      { type: 'Income', amount_kes: 500, transaction_date: '2026-10-31' }, // last month
      { type: 'Income', amount_kes: 900, transaction_date: '2026-11-05' }, // after today
    ];
    expect(monthNetSeries(rows, '2026-11-04')).toEqual([1000, 1000, 700, 700]);
  });

  it('puts produce first, then overdue work and money, four tiles at most', () => {
    const tiles = heroTiles(reminders(), [milk(12)], [1000, 1500]);
    expect(tiles.map((t) => t.label)).toEqual(['Milk today', 'Overdue tasks', 'Net this month (KES)', 'Health due']);
    expect(tiles[0]).toMatchObject({ value: 12, unit: 'litres', note: '+9.1% vs yesterday', tone: 'up', accent: MODULE_ACCENTS.Livestock });
    expect(tiles[1]).toMatchObject({ value: 2, note: '1 more due this week', tone: 'warn' });
    expect(tiles[2]).toMatchObject({ value: 30000, spark: [1000, 1500] });
  });

  it('stops the sparkline at yesterday while today is still being recorded', () => {
    const [tile] = heroTiles(reminders(), [milk(5, { animals_today: 1 })], []);
    expect(tile.note).toBe('1 of 2 recorded · in progress');
    expect(tile.tone).toBe('neutral');
    expect(tile.spark).toEqual([10, 12, 11]);
  });

  it('labels the last refresh by the Nairobi clock', () => {
    expect(updatedLabel(new Date('2026-11-30T12:24:00Z'))).toBe('Updated 15:24');
  });

  it('offers only what the role may create in the New menu', () => {
    const ids = (farm: Parameters<typeof quickActions>[0]) => quickActions(farm).map((a) => a.id);
    expect(ids({ role: 'Owner', finance_access: true })).toEqual(['task', 'health', 'activity', 'transaction', 'crop', 'farm']);
    expect(ids({ role: 'Manager', finance_access: false })).toEqual(['task', 'health', 'activity', 'crop', 'farm']);
    expect(ids({ role: 'Worker', finance_access: false })).toEqual(['health', 'activity', 'farm']);
    expect(ids(null)).toEqual(['farm']);
  });

  it('shows health and low stock instead of money when finance is hidden and there is no produce', () => {
    const tiles = heroTiles(reminders({ month: null }), [], []);
    expect(tiles.map((t) => t.label)).toEqual(['Overdue tasks', 'Health due', 'Low stock']);
  });
});
