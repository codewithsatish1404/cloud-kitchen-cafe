export function formatCategory(value: string): string {
  if (!value) {
    return 'Uncategorized';
  }

  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatPrice(price: number | null | undefined): string {
  if (price == null || !Number.isFinite(price)) {
    return '—';
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatQtyPrice(quantity: number, unitPrice: number | null | undefined): string {
  const qty = Number.isFinite(quantity) ? quantity : 0;
  return `${qty}x × ${formatPrice(unitPrice)}`;
}
