const inrFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export const inr = (n) => `₹${inrFmt.format(Math.round(Number(n) || 0))}`;

export const pad2 = (n) => String(n).padStart(2, '0');

export const dateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

// "Today", "Yesterday", "3 days ago", then a plain date.
export function timeAgo(iso) {
  const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((startOf(new Date()) - startOf(new Date(iso))) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
