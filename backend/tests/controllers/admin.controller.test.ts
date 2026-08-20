import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockReq, mockRes } from '../helpers/http';

const User = vi.hoisted(() => ({
  findOne: vi.fn(),
  countDocuments: vi.fn(),
}));
const Sale = vi.hoisted(() => ({
  countDocuments: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock('../../src/models/User', () => ({ User }));
vi.mock('../../src/models/Sale', () => ({ Sale }));
vi.mock('../../src/models/Recipe', () => ({ Recipe: { countDocuments: vi.fn() } }));
vi.mock('../../src/models/ChecklistSubmission', () => ({
  ChecklistSubmission: { countDocuments: vi.fn().mockResolvedValue(0), find: vi.fn(), deleteMany: vi.fn() },
}));

import { adminBadges, updateWorkerStatus } from '../../src/controllers/admin.controller';

const WORKER_ID = '507f1f77bcf86cd799439011';

describe('admin controller', () => {
  beforeEach(() => {
    User.findOne.mockReset();
    User.countDocuments.mockReset();
    Sale.countDocuments.mockReset();
    Sale.deleteMany.mockReset();
    Sale.deleteMany.mockResolvedValue({ deletedCount: 0 });
  });

  it('rejects an invalid worker action or id', async () => {
    const res = mockRes();
    await updateWorkerStatus(mockReq({ params: { id: 'bad' }, body: { action: 'approve' } }), res);
    expect(res.statusCode).toBe(400);
  });

  it('approves a pending worker', async () => {
    const worker = {
      _id: WORKER_ID,
      name: 'Sam',
      email: 'sam@cafe.com',
      role: 'WORKER',
      status: 'PENDING',
      refreshTokens: ['old'],
      save: vi.fn().mockResolvedValue(undefined),
    };
    User.findOne.mockResolvedValue(worker);
    const res = mockRes();
    await updateWorkerStatus(mockReq({ params: { id: WORKER_ID }, body: { action: 'approve' } }), res);
    expect(worker.status).toBe('ACTIVE');
    expect(res.body).toMatchObject({ worker: { status: 'ACTIVE', email: 'sam@cafe.com' } });
  });

  it('clears refresh tokens when a worker is rejected', async () => {
    const worker = {
      _id: WORKER_ID,
      name: 'Sam',
      email: 'sam@cafe.com',
      role: 'WORKER',
      status: 'PENDING',
      refreshTokens: ['hashed'],
      save: vi.fn().mockResolvedValue(undefined),
    };
    User.findOne.mockResolvedValue(worker);
    await updateWorkerStatus(mockReq({ params: { id: WORKER_ID }, body: { action: 'reject' } }), mockRes());
    expect(worker.status).toBe('REJECTED');
    expect(worker.refreshTokens).toEqual([]);
  });

  it('deletes a worker and pending sales on deactivate', async () => {
    const worker = {
      _id: WORKER_ID,
      name: 'Sam',
      email: 'sam@cafe.com',
      role: 'WORKER',
      status: 'ACTIVE',
      deleteOne: vi.fn().mockResolvedValue(undefined),
    };
    User.findOne.mockResolvedValue(worker);
    const res = mockRes();
    await updateWorkerStatus(mockReq({ params: { id: WORKER_ID }, body: { action: 'deactivate' } }), res);
    expect(Sale.deleteMany).toHaveBeenCalledWith({ submittedBy: WORKER_ID, status: 'PENDING' });
    expect(worker.deleteOne).toHaveBeenCalled();
    expect(res.body).toMatchObject({ worker: { status: 'DEACTIVATED', email: 'sam@cafe.com' } });
  });

  it('returns pending sale and worker badge counts', async () => {
    Sale.countDocuments.mockResolvedValue(3);
    User.countDocuments.mockResolvedValue(2);
    const res = mockRes();
    await adminBadges(mockReq(), res);
    expect(res.body).toEqual({ pendingSales: 3, pendingWorkers: 2, checklistCount: 0 });
  });
});
