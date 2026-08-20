import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { User } from '../models/User';
import { clearAuthCookies } from '../utils/cookies';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../utils/password-policy';

const DUMMY_PASSWORD_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeOXhEoEhEoEhEoEhEoEhEoEhEoEhEoEhE';

export async function changePassword(req: Request, res: Response): Promise<void> {
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? '');

  if (!isStrongPassword(newPassword)) {
    res.status(400).json({ message: PASSWORD_POLICY_MESSAGE });
    return;
  }

  const user = await User.findById(req.user?.id).select('passwordHash role status').maxTimeMS(4000);
  if (!user || user.status !== 'ACTIVE' || user.role !== 'ADMIN') {
    res.status(403).json({ message: 'Admin access required.' });
    return;
  }

  const passwordOk = await bcrypt.compare(currentPassword, user.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!passwordOk) {
    res.status(401).json({ message: 'Current password is incorrect.' });
    return;
  }

  if (currentPassword === newPassword) {
    res.status(400).json({ message: 'Choose a new password that is different from the current one.' });
    return;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.refreshTokens = [];
  await user.save();
  clearAuthCookies(res);
  res.json({ message: 'Password changed successfully. Please log in again.' });
}
