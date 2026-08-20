import { environment } from '../../../environments/environment';

export function resolveApiUrl(url: string): string {
  const base = environment.apiBase.replace(/\/$/, '');
  if (!base || !url.startsWith('/api/')) {
    return url;
  }
  return `${base}${url}`;
}
