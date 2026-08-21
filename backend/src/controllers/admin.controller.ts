import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { User } from '../models/User';
import { Sale } from '../models/Sale';
import { Recipe } from '../models/Recipe';
import { ChecklistSubmission } from '../models/ChecklistSubmission';
import { isValidObjectId } from '../utils/query';

const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', 'custom'] as const;
type Period = (typeof PERIODS)[number];
const TZ = 'Asia/Kolkata';

const signedQty = {
  $cond: [{ $eq: ['$type', 'REMOVE'] }, { $multiply: ['$quantity', -1] }, '$quantity'],
};

const signedRevenue = {
  $cond: [{ $eq: ['$type', 'REMOVE'] }, { $multiply: ['$revenue', -1] }, '$revenue'],
};

const dateExpr = { $ifNull: ['$verifiedAt', '$createdAt'] };

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function parseDate(value: string, end = false): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return end ? endOfDay(date) : startOfDay(date);
}

function periodBounds(period: Period, from?: string, to?: string): { start: Date; end: Date } {
  const now = new Date();
  if (period === 'custom') {
    const start = parseDate(from ?? '') ?? startOfDay(now);
    const end = parseDate(to ?? '', true) ?? endOfDay(now);
    return start <= end ? { start, end } : { start: end, end: start };
  }

  const start = (() => {
    switch (period) {
      case 'today':
        return startOfDay(now);
      case '7d':
        return startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
      case '30d':
        return startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
      case '3m':
        return startOfDay(new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()));
      case '6m':
        return startOfDay(new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()));
      case '1y':
        return startOfDay(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()));
      default:
        return startOfDay(now);
    }
  })();

  return { start, end: now };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function hourLabel(hour: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const normalized = hour % 12 || 12;
  return `${normalized} ${suffix}`;
}

function dayLabel(date: Date): string {
  return `${pad(date.getDate())} ${date.toLocaleString('en-IN', { month: 'short' })}`;
}

function monthLabel(date: Date): string {
  return date.toLocaleString('en-IN', { month: 'short' });
}

function seriesMeta(period: Period, start: Date, end: Date): { format: string; buckets: { key: string; label: string }[] } {
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
  const buckets: { key: string; label: string }[] = [];

  if (period === 'today' || (period === 'custom' && days <= 1)) {
    for (let hour = 0; hour < 24; hour += 1) {
      buckets.push({ key: pad(hour), label: hourLabel(hour) });
    }
    return { format: '%H', buckets };
  }

  if (period === '7d') {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const cursor = new Date(start);
    while (cursor <= end) {
      const iso = cursor.getDay() || 7;
      buckets.push({ key: String(iso), label: names[iso - 1] });
      cursor.setDate(cursor.getDate() + 1);
    }
    return { format: '%u', buckets };
  }

  if (period === '1y' || days > 92) {
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= end) {
      buckets.push({ key: monthLabel(cursor), label: monthLabel(cursor) });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return { format: '%b', buckets };
  }

  const cursor = new Date(start);
  while (cursor <= end) {
    buckets.push({ key: dayLabel(cursor), label: dayLabel(cursor) });
    cursor.setDate(cursor.getDate() + 1);
  }
  return { format: '%d %b', buckets };
}

function percent(part: number, total: number): number {
  if (!total) {
    return 0;
  }
  return Math.round((part / total) * 1000) / 10;
}

function previousPeriodBounds(period: Period, start: Date, end: Date): { start: Date; end: Date } {
  const prevEnd = new Date(start.getTime() - 1);
  switch (period) {
    case 'today': {
      const day = new Date(start);
      day.setDate(day.getDate() - 1);
      return { start: startOfDay(day), end: endOfDay(day) };
    }
    case '7d':
      return {
        start: startOfDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7)),
        end: prevEnd,
      };
    case '30d':
      return {
        start: startOfDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() - 30)),
        end: prevEnd,
      };
    case '3m':
      return {
        start: startOfDay(new Date(start.getFullYear(), start.getMonth() - 3, start.getDate())),
        end: prevEnd,
      };
    case '6m':
      return {
        start: startOfDay(new Date(start.getFullYear(), start.getMonth() - 6, start.getDate())),
        end: prevEnd,
      };
    case '1y':
      return {
        start: startOfDay(new Date(start.getFullYear() - 1, start.getMonth(), start.getDate())),
        end: prevEnd,
      };
    default: {
      const duration = Math.max(0, end.getTime() - start.getTime());
      return { start: new Date(prevEnd.getTime() - duration), end: prevEnd };
    }
  }
}

function growthPercent(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return current === 0 && previous === 0 ? 0 : null;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function rangeMatch(start: Date, end: Date) {
  return {
    status: 'VERIFIED',
    submittedBy: { $ne: null },
    $expr: { $and: [{ $gte: [dateExpr, start] }, { $lte: [dateExpr, end] }] },
  };
}

type SoldAggRow = {
  _id: { day: string; week: string; month: string; category: string };
  itemsSold: number;
  revenue: number;
  orders: number;
};

type SoldBucket = {
  key: string;
  label: string;
  rows: { category: string; itemsSold: number; revenue: number; orders: number }[];
};

function foldSold(rows: SoldAggRow[], field: 'day' | 'week' | 'month', labelFor: (key: string) => string): SoldBucket[] {
  const buckets = new Map<string, SoldBucket>();
  for (const row of rows) {
    const key = row._id[field];
    if (!key) {
      continue;
    }
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { key, label: labelFor(key), rows: [] };
      buckets.set(key, bucket);
    }
    bucket.rows.push({
      category: row._id.category || 'uncategorized',
      itemsSold: Math.max(0, row.itemsSold ?? 0),
      revenue: Math.max(0, row.revenue ?? 0),
      orders: Math.max(0, row.orders ?? 0),
    });
  }
  return [...buckets.values()]
    .map((bucket) => ({
      ...bucket,
      rows: bucket.rows.sort((a, b) => b.itemsSold - a.itemsSold || b.revenue - a.revenue),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function daySummaryLabel(key: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) {
    return key;
  }
  return dayLabel(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function weekSummaryLabel(key: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(key);
  if (!match) {
    return key;
  }
  return `Week ${Number(match[2])}, ${match[1]}`;
}

function monthSummaryLabel(key: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(key);
  if (!match) {
    return key;
  }
  return monthLabel(new Date(Number(match[1]), Number(match[2]) - 1, 1)) + ` ${match[1]}`;
}

const TEST_WORKER_FILTER = {
  $nor: [
    { email: { $regex: /(^e2e\.|@cafe\.test$)/i } },
    { name: { $regex: /^E2E Worker\b/i } },
  ],
};

function workerListFilter(): Record<string, unknown> {
  if (process.env.NODE_ENV === 'test') {
    return { role: 'WORKER' };
  }
  return { role: 'WORKER', ...TEST_WORKER_FILTER };
}

export async function listWorkers(_req: Request, res: Response): Promise<void> {
  const workers = await User.find({ ...workerListFilter(), status: { $ne: 'DEACTIVATED' } })
    .select('name email status createdAt')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    workers: workers.map((worker) => ({
      id: String(worker._id),
      name: worker.name,
      email: worker.email,
      status: worker.status,
      createdAt: worker.createdAt,
    })),
  });
}

export async function updateWorkerStatus(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id ?? '');
  const action = String(req.body?.action ?? '');
  const statusMap: Record<string, 'ACTIVE' | 'REJECTED' | 'DEACTIVATED'> = {
    approve: 'ACTIVE',
    reject: 'REJECTED',
    deactivate: 'DEACTIVATED',
  };

  const status = statusMap[action];
  if (!status || !isValidObjectId(id)) {
    res.status(400).json({ message: 'Invalid action.' });
    return;
  }

  const worker = await User.findOne({ _id: id, role: 'WORKER' });
  if (!worker) {
    res.status(404).json({ message: 'Worker not found.' });
    return;
  }

  if (action === 'deactivate') {
    const workerId = worker._id;
    await Sale.deleteMany({ submittedBy: workerId, status: 'PENDING' });
    await worker.deleteOne();
    res.json({
      worker: {
        id: String(workerId),
        name: worker.name,
        email: worker.email,
        status: 'DEACTIVATED',
      },
    });
    return;
  }

  worker.status = status;
  if (status !== 'ACTIVE') {
    worker.refreshTokens = [];
  }
  await worker.save();
  res.json({
    worker: {
      id: String(worker._id),
      name: worker.name,
      email: worker.email,
      status: worker.status,
    },
  });
}

export async function adminBadges(_req: Request, res: Response): Promise<void> {
  const [pendingSales, pendingWorkers, checklistCount] = await Promise.all([
    Sale.countDocuments({ status: 'PENDING' }),
    User.countDocuments({ ...workerListFilter(), status: 'PENDING' }),
    ChecklistSubmission.countDocuments(),
  ]);
  res.json({ pendingSales, pendingWorkers, checklistCount });
}

export async function analytics(req: Request, res: Response): Promise<void> {
  const rawPeriod = String(req.query.period ?? 'today').toLowerCase();
  const period: Period = PERIODS.includes(rawPeriod as Period) ? (rawPeriod as Period) : 'today';
  const { start, end } = periodBounds(period, String(req.query.from ?? ''), String(req.query.to ?? ''));
  const previous = previousPeriodBounds(period, start, end);
  const { format, buckets } = seriesMeta(period, start, end);

  const match = rangeMatch(start, end);
  const previousMatch = rangeMatch(previous.start, previous.end);

  const aggOpts = { maxTimeMS: 15000 } as const;

  const rangeDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
  const detailList = period === 'today' || (period === 'custom' && rangeDays <= 1);

  const [
    totalsRows,
    previousTotalsRows,
    topRecipes,
    categoryPerformance,
    grouped,
    hourRows,
    verifiedSales,
    soldAgg,
    recipeCount,
  ] = await Promise.all([
    Sale.aggregate(
      [
        { $match: match },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: signedRevenue },
            orderCount: { $sum: { $cond: [{ $eq: ['$type', 'ADD'] }, 1, 0] } },
            totalItemsSold: { $sum: signedQty },
            customers: { $addToSet: '$submittedBy' },
          },
        },
      ],
      aggOpts
    ),
    Sale.aggregate(
      [
        { $match: previousMatch },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: signedRevenue },
            orderCount: { $sum: { $cond: [{ $eq: ['$type', 'ADD'] }, 1, 0] } },
          },
        },
      ],
      aggOpts
    ),
    Sale.aggregate(
      [
        { $match: match },
        {
          $group: {
            _id: '$recipeId',
            name: { $last: '$recipeName' },
            category: { $last: '$category' },
            orders: { $sum: { $cond: [{ $eq: ['$type', 'ADD'] }, 1, 0] } },
            itemsSold: { $sum: signedQty },
            revenue: { $sum: signedRevenue },
            unitPrice: { $last: '$unitPrice' },
          },
        },
        { $match: { orders: { $gt: 0 } } },
        { $sort: { orders: -1, revenue: -1 } },
        { $limit: 10 },
      ],
      aggOpts
    ),
    Sale.aggregate(
      [
        { $match: match },
        {
          $group: {
            _id: '$category',
            revenue: { $sum: signedRevenue },
            orders: { $sum: { $cond: [{ $eq: ['$type', 'ADD'] }, 1, 0] } },
          },
        },
        { $match: { revenue: { $gt: 0 } } },
        { $sort: { revenue: -1 } },
      ],
      aggOpts
    ),
    Sale.aggregate(
      [
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format, date: dateExpr, timezone: TZ } },
            revenue: { $sum: signedRevenue },
            orders: { $sum: { $cond: [{ $eq: ['$type', 'ADD'] }, 1, 0] } },
          },
        },
      ],
      aggOpts
    ),
    Sale.aggregate(
      [
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: '%H', date: dateExpr, timezone: TZ } },
            orders: { $sum: { $cond: [{ $eq: ['$type', 'ADD'] }, 1, 0] } },
          },
        },
      ],
      aggOpts
    ),
    detailList
      ? Sale.aggregate([{ $match: match }, { $sort: { verifiedAt: -1, createdAt: -1 } }], aggOpts)
      : Promise.resolve([] as Record<string, never>[]),
    Sale.aggregate(
      [
        { $match: match },
        {
          $group: {
            _id: {
              day: { $dateToString: { format: '%Y-%m-%d', date: dateExpr, timezone: TZ } },
              week: { $dateToString: { format: '%G-W%V', date: dateExpr, timezone: TZ } },
              month: { $dateToString: { format: '%Y-%m', date: dateExpr, timezone: TZ } },
              category: { $ifNull: ['$category', 'uncategorized'] },
            },
            itemsSold: { $sum: signedQty },
            revenue: { $sum: signedRevenue },
            orders: { $sum: { $cond: [{ $eq: ['$type', 'ADD'] }, 1, 0] } },
          },
        },
      ],
      aggOpts
    ),
    Recipe.countDocuments().maxTimeMS(8000),
  ]);

  const totals = totalsRows[0];
  const totalRevenue = Math.max(0, totals?.totalRevenue ?? 0);
  const orderCount = Math.max(0, totals?.orderCount ?? 0);
  const totalItemsSold = Math.max(0, totals?.totalItemsSold ?? 0);
  const aov = orderCount ? Math.round((totalRevenue / orderCount) * 100) / 100 : 0;
  const customerCount = Array.isArray(totals?.customers) ? totals.customers.filter(Boolean).length : 0;
  const previousRevenue = Math.max(0, previousTotalsRows[0]?.totalRevenue ?? 0);
  const previousOrders = Math.max(0, previousTotalsRows[0]?.orderCount ?? 0);
  const saleGrowthPercent = growthPercent(totalRevenue, previousRevenue);
  const ordersGrowthPercent = growthPercent(orderCount, previousOrders);

  const groupedMap = new Map(grouped.map((item) => [item._id, item]));
  const series = buckets.map((bucket) => {
    const row = groupedMap.get(bucket.key);
    return {
      label: bucket.label,
      revenue: Math.max(0, row?.revenue ?? 0),
      orders: Math.max(0, row?.orders ?? 0),
    };
  });

  const hourMap = new Map(hourRows.map((row) => [row._id, row.orders]));
  const peakHours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: hourLabel(hour),
    orders: Math.max(0, hourMap.get(pad(hour)) ?? 0),
  }));

  res.json({
    period,
    totalRevenue,
    orderCount,
    totalItemsSold,
    aov,
    recipeCount,
    customerCount,
    saleGrowthPercent,
    ordersGrowthPercent,
    series,
    topRecipes: topRecipes.map((item) => ({
      id: String(item._id),
      name: item.name,
      category: item.category,
      orders: item.orders,
      itemsSold: Math.max(0, item.itemsSold),
      unitPrice:
        item.itemsSold > 0 ? Math.round(item.revenue / item.itemsSold) : Math.max(0, item.unitPrice ?? 0),
      revenue: Math.max(0, item.revenue),
      percent: percent(item.orders, orderCount),
      imageUrl: `/api/recipes/${String(item._id)}/image`,
    })),
    categoryPerformance: categoryPerformance.map((item) => ({
      category: item._id || 'uncategorized',
      revenue: Math.max(0, item.revenue),
      orders: item.orders,
      percent: percent(item.revenue, totalRevenue),
    })),
    peakHours,
    verifiedSales: verifiedSales.map((sale) => ({
      id: String(sale._id),
      recipeName: sale.recipeName,
      category: sale.category,
      quantity: sale.quantity,
      unitPrice: sale.unitPrice ?? 0,
      revenue: sale.revenue,
      type: sale.type,
      submittedByName: sale.submittedByName || 'Staff',
      verifiedAt: sale.verifiedAt || sale.createdAt,
      status: sale.status,
    })),
    itemsByCategory: {
      daily: foldSold(soldAgg, 'day', daySummaryLabel),
      weekly: foldSold(soldAgg, 'week', weekSummaryLabel),
      monthly: foldSold(soldAgg, 'month', monthSummaryLabel),
    },
  });
}

export async function resetAnalytics(req: Request, res: Response): Promise<void> {
  const identity = String(req.body?.email ?? req.body?.username ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!identity || !password) {
    res.status(400).json({ message: 'Enter your email and password to reset analytics.' });
    return;
  }

  const admin = await User.findById(req.user?.id);
  if (!admin || admin.role !== 'ADMIN') {
    res.status(403).json({ message: 'Admin access required.' });
    return;
  }

  const emailMatch = admin.email.toLowerCase() === identity;
  const nameMatch = admin.name.trim().toLowerCase() === identity;
  if (!emailMatch && !nameMatch) {
    res.status(401).json({ message: 'Email or username does not match this admin account.' });
    return;
  }

  if (!(await bcrypt.compare(password, admin.passwordHash))) {
    res.status(401).json({ message: 'Invalid password.' });
    return;
  }

  const result = await Sale.deleteMany({});
  res.json({
    message: 'Analytics reset. Sales data now starts from zero.',
    deleted: result.deletedCount ?? 0,
  });
}

export async function listChecklists(_req: Request, res: Response): Promise<void> {
  const records = await ChecklistSubmission.find()
    .select('submittedByName sectionId sectionTitle items createdAt')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.json({
    checklists: records.map((record) => ({
      id: String(record._id),
      submittedByName: record.submittedByName,
      sectionId: record.sectionId,
      sectionTitle: record.sectionTitle,
      items: record.items,
      createdAt: record.createdAt,
    })),
  });
}

export async function resetChecklists(req: Request, res: Response): Promise<void> {
  const identity = String(req.body?.email ?? req.body?.username ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!identity || !password) {
    res.status(400).json({ message: 'Enter your email and password to reset checklists.' });
    return;
  }

  const admin = await User.findById(req.user?.id);
  if (!admin || admin.role !== 'ADMIN') {
    res.status(403).json({ message: 'Admin access required.' });
    return;
  }

  const emailMatch = admin.email.toLowerCase() === identity;
  const nameMatch = admin.name.trim().toLowerCase() === identity;
  if (!emailMatch && !nameMatch) {
    res.status(401).json({ message: 'Email or username does not match this admin account.' });
    return;
  }

  if (!(await bcrypt.compare(password, admin.passwordHash))) {
    res.status(401).json({ message: 'Invalid password.' });
    return;
  }

  const result = await ChecklistSubmission.deleteMany({});
  res.json({
    message: 'All checklist submissions have been cleared.',
    deleted: result.deletedCount ?? 0,
  });
}
