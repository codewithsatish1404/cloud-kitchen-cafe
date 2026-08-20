import { Request, Response } from 'express';
import { User } from '../models/User';
import { Method } from '../models/Method';
import { ChecklistSubmission } from '../models/ChecklistSubmission';
import { isBlankKitchenField, parseAssemblyWorkflow, parseOptionCards } from '../utils/kitchen';

export async function listKitchenMethods(_req: Request, res: Response): Promise<void> {
  const methods = await Method.find()
    .select('category sauce fillings method')
    .sort({ category: 1 })
    .lean()
    .maxTimeMS(8000);

  res.json({
    stations: methods.map((item) => ({
      category: item.category,
      sauces: parseOptionCards(item.sauce),
      fillings: parseOptionCards(item.fillings),
      assembly: parseAssemblyWorkflow(item.method),
      hasSauceGuide: !isBlankKitchenField(item.sauce),
      hasFillingGuide: !isBlankKitchenField(item.fillings),
      notes: typeof item.method === 'string' ? item.method.split('\n').filter((line) => line.trim().startsWith('✔')).map((line) => line.replace(/^[✔\s]+/, '').trim()).slice(0, 6) : [],
    })),
  });
}

const SECTION_TITLES = {
  daily: 'Daily checklist',
  weekly: 'Weekly checklist',
  monthly: 'Monthly checklist',
} as const;

type ChecklistSectionId = keyof typeof SECTION_TITLES;

function isChecklistSection(id: string): id is ChecklistSectionId {
  return id === 'daily' || id === 'weekly' || id === 'monthly';
}

export async function submitChecklist(req: Request, res: Response): Promise<void> {
  const sectionId = String(req.body?.sectionId ?? '').trim();
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!isChecklistSection(sectionId)) {
    res.status(400).json({ message: 'Choose a valid checklist section.' });
    return;
  }

  const sectionTitle = SECTION_TITLES[sectionId];

  const items = rawItems
    .map((item: { id?: string; label?: string; detail?: string; checked?: boolean }) => ({
      id: String(item?.id ?? '').trim().slice(0, 40),
      label: String(item?.label ?? '').trim().slice(0, 160),
      detail: String(item?.detail ?? '').trim().slice(0, 400),
      checked: Boolean(item?.checked),
    }))
    .filter((item: { id: string; label: string }) => item.id && item.label);

  if (!items.length) {
    res.status(400).json({ message: 'Checklist items are required.' });
    return;
  }

  if (!items.some((item: { checked: boolean }) => item.checked)) {
    res.status(400).json({ message: 'Check at least one item before submitting.' });
    return;
  }

  const actor = await User.findById(req.user?.id).select('name').lean();
  const submittedByName = actor?.name?.trim() || req.user?.email || 'Staff';

  const record = await ChecklistSubmission.create({
    submittedBy: req.user?.id,
    submittedByName,
    sectionId,
    sectionTitle,
    items,
  });

  res.status(201).json({
    message: `${sectionTitle} submitted.`,
    checklist: {
      id: String(record._id),
      sectionId: record.sectionId,
      sectionTitle: record.sectionTitle,
      createdAt: record.createdAt,
    },
  });
}
