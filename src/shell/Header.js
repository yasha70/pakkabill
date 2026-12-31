// The bar across the top on computers: search, connection and the plan.
import { SearchIcon } from 'lucide-react';
import { PlanStatus } from './PlanStatus';

const MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');

export function Header({ online, onSearch }) {
  return (
    <header className="deskbar">
      <button type="button" className="deskbar__search" onClick={onSearch} aria-haspopup="dialog">
        <SearchIcon size={18} aria-hidden />
        <span>Search bills, parties and tools</span>
        <kbd>{MAC ? '⌘K' : 'Ctrl K'}</kbd>
      </button>
      <div className="deskbar__right">
        {!online && (
          <span className="deskbar__net" title="Everything still works and bills are saved on this device.">
            Offline
          </span>
        )}
        <PlanStatus />
      </div>
    </header>
  );
}
