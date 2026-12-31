import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { addMonths, monthLabel, today } from '../lib/format';
import { IconButton } from '../ui/controls';

export function StatusPill({ inv }) {
  if (inv.docType === 'estimate') {
    return <span className="pill pill--est">Estimate</span>;
  }
  if (inv.status === 'cancelled') {
    return <span className="pill pill--void">Cancelled</span>;
  }
  if (inv.status === 'paid') {
    return <span className="pill pill--paid">Paid</span>;
  }
  let A = inv.dueDate && inv.dueDate < today();
  return <span className="pill pill--due">{A ? 'Overdue' : 'Unpaid'}</span>;
}
export function MonthSwitch({ value, onChange }) {
  let t = today().slice(0, 7);
  return (
    <div className="month-switch">
      <IconButton label="Previous month" onClick={() => onChange(addMonths(value, -1))}>
        <ChevronLeftIcon size={20} />
      </IconButton>
      <span className="month-switch__label">{monthLabel(value)}</span>
      <IconButton label="Next month" onClick={() => onChange(addMonths(value, 1))} disabled={value >= t}>
        <ChevronRightIcon size={20} />
      </IconButton>
    </div>
  );
}
