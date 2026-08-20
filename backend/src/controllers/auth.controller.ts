import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { signAccessToken } from '../middleware/auth';
import { User } from '../models/User';
import { clearAuthCookies, readCookie, REFRESH_COOKIE, setAuthCookies } from '../utils/cookies';
import { hashToken, isValidEmail, signRefreshToken, verifyRefreshToken } from '../utils/tokens';

const DUMMY_PASSWORD_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeOXhEoEhEoEhEoEhEoEhEoEhEoEhEoEhE';
const MAX_PASSWORD_LENGTH = 128;
const MAX_NAME_LENGTH = 80;

function publicUser(user: { _id: unknown; name: string; email: string; role: string; status: string }) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
  };
}

async function issueTokens(userId: string, role: 'ADMIN' | 'WORKER', email: string) {
  const accessToken = signAccessToken({ sub: userId, role, email });
  const refreshToken = signRefreshToken(userId);
  await User.findByIdAndUpdate(userId, {
    $push: { refreshTokens: { $each: [hashToken(refreshToken)], $slice: -8 } },
  });
  return { accessToken, refreshToken };
}

export async function registerWorker(req: Request, res: Response): Promise<void> {
  const name = String(req.body?.name ?? '').trim().slice(0, MAX_NAME_LENGTH);
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (name.length < 2 || !isValidEmail(email) || password.length < 8 || password.length > MAX_PASSWORD_LENGTH) {
    res.status(400).json({ message: 'Enter a valid name, email, and password (min 8 characters).' });
    return;
  }

  const exists = await User.findOne({ email }).lean();
  if (exists || email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
    res.status(409).json({ message: 'An account with this email already exists.' });
    return;
  }

  await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'WORKER',
    status: 'PENDING',
    refreshTokens: [],
  });

  res.status(201).json({
    message: 'Your registration is pending admin approval.',
    status: 'PENDING',
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!isValidEmail(email) || !password || password.length > MAX_PASSWORD_LENGTH) {
    res.status(400).json({ message: 'Enter a valid email and password.' });
    return;
  }

  const user = await User.findOne({ email }).select('+passwordHash').maxTimeMS(4000);
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !passwordOk) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  if (user.status === 'PENDING') {
    res.status(403).json({
      code: 'PENDING',
      message: 'Your registration is pending admin approval.',
    });
    return;
  }

  if (user.status !== 'ACTIVE') {
    res.status(403).json({ message: 'This account is not active.' });
    return;
  }

  const tokens = await issueTokens(String(user._id), user.role as 'ADMIN' | 'WORKER', user.email);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.json({ user: publicUser(user) });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const refreshToken = readCookie(req, REFRESH_COOKIE);
  if (!refreshToken) {
    res.status(401).json({ message: 'Please sign in to continue.' });
    return;
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const hashed = hashToken(refreshToken);
    const user = await User.findOne({ _id: payload.sub, refreshTokens: hashed, status: 'ACTIVE' });
    if (!user) {
      res.status(401).json({ message: 'Please sign in to continue.' });
      return;
    }

    user.refreshTokens = user.refreshTokens.filter((token) => token !== hashed);
    const accessToken = signAccessToken({
      sub: String(user._id),
      role: user.role as 'ADMIN' | 'WORKER',
      email: user.email,
    });
    const nextRefresh = signRefreshToken(String(user._id));
    user.refreshTokens.push(hashToken(nextRefresh));
    if (user.refreshTokens.length > 8) {
      user.refreshTokens = user.refreshTokens.slice(-8);
    }
    await user.save();
    setAuthCookies(res, accessToken, nextRefresh);
    res.json({ user: publicUser(user) });
  } catch {
    res.status(401).json({ message: 'Please sign in to continue.' });
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  const refreshToken = readCookie(req, REFRESH_COOKIE);
  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      await User.findByIdAndUpdate(payload.sub, { $pull: { refreshTokens: hashToken(refreshToken) } });
    } catch {
      /* Cookie is still cleared below. */
    }
  }
  clearAuthCookies(res);
  res.json({ message: 'Signed out.' });
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await User.findById(req.user?.id).select('name email role status').lean();
  if (!user) {
    res.status(401).json({ message: 'Please sign in to continue.' });
    return;
  }
  res.json({ user: publicUser(user) });
}
