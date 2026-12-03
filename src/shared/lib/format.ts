import type { OnlineOrderStatus } from '../../domain/models';

export function toUtcYmd(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function formatBdt(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-6) {
    return `BDT ${Math.round(rounded)}`;
  }
  return `BDT ${rounded.toFixed(2)}`;
}

export function formatDistanceKm(km: number): string {
  return `${km.toFixed(1)} km`;
}

export function formatTimestamp(isoString: string): string {
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) {
    return isoString;
  }
  try {
    return new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  }
}

export function formatRelativeAge(isoString: string, nowMs: number = Date.now()): string {
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) {
    return 'Unknown';
  }
  const diffMs = Math.max(0, nowMs - ms);
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) {
    return 'Just now';
  }
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 48) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function getOrderStatusLabel(status: OnlineOrderStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Order Confirmed';
    case 'review_and_stock_confirmed':
      return 'Rx & Stock Confirmed';
    case 'invoice_issued':
      return 'Invoice Issued';
    case 'dispatched':
      return 'Dispatched';
    case 'completed':
      return 'Completed';
    case 'declined':
      return 'Declined';
  }
}
