// "Search or jump to" (Ctrl K or Cmd K): screens, common actions, bills and parties from one box.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FilePlusIcon, LockIcon, PlusIcon, ReceiptTextIcon, SearchIcon } from 'lucide-react';
import { UsersIcon } from '../ui/icons';
import { planLimit, useAccount } from '../lib/account';
import { classNames, formatDate, formatMoney } from '../lib/format';
import { navigate } from '../lib/navigation';
import { useStore } from '../store/StoreProvider';
import { PAGES } from './navItems';

const ACTIONS = [
  { id: 'new', label: 'New bill', words: 'create invoice add', Icon: PlusIcon, path: '/new' },
  { id: 'estimate', label: 'New estimate', words: 'create quotation', Icon: FilePlusIcon, path: '/new?type=estimate' },
];
const SCREENS = Object.entries(PAGES).map(([id, page]) => ({ id, ...page }));

function find(data, query) {
  const text = query.trim().toLowerCase();
  const fits = (...parts) => parts.some((part) => (part || '').toLowerCase().includes(text));
  const groups = [
    ['Create', ACTIONS.filter((a) => fits(a.label, a.words))],
    ['Go to', SCREENS.filter((p) => fits(p.label, p.words))],
  ];
  if (text) {
    groups.unshift(
      [
        'Bills',
        data.invoices
          .filter((bill) => fits(bill.number, bill.buyer.name, bill.buyer.phone, bill.buyer.gstin))
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 5)
          .map((bill) => ({
            id: 'bill-' + bill.id,
            label: `${bill.number} · ${bill.buyer.name || 'No name'}`,
            note: `₹${formatMoney(bill.totals.total)}, ${formatDate(bill.date)}`,
            Icon: ReceiptTextIcon,
            path: '/bill/' + bill.id,
          })),
      ],
      [
        'New bill for',
        data.parties
          .filter((party) => fits(party.name, party.phone, party.gstin))
          .slice(0, 4)
          .map((party) => ({ id: 'party-' + party.id, label: party.name, Icon: UsersIcon, path: '/new?party=' + party.id })),
      ],
    );
  }
  let index = 0;
  return groups.filter(([, items]) => items.length).map(([title, items]) => [title, items.map((item) => ({ ...item, index: index++ }))]);
}

export function CommandMenu({ onClose }) {
  const { data } = useStore();
  const account = useAccount();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const dialog = useRef(null);
  const groups = useMemo(() => find(data, query), [data, query]);
  const flat = groups.flatMap(([, items]) => items);

  useEffect(() => {
    const box = dialog.current;
    box.showModal();
    return () => box.close();
  }, []);
  useEffect(() => {
    dialog.current.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [active, query]);

  const open = (item) => {
    onClose();
    navigate(item.path);
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (flat.length) setActive((active + step + flat.length) % flat.length);
    } else if (event.key === 'Enter' && flat[active]) {
      event.preventDefault();
      open(flat[active]);
    }
  };

  return createPortal(
    <dialog
      ref={dialog}
      className="cmd"
      aria-label="Search or jump to"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => event.target === dialog.current && onClose()}
    >
      <div className="cmd__box">
        <label className="cmd__search">
          <SearchIcon size={18} aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search bills, parties and tools"
            role="combobox"
            aria-label="Search bills, parties and tools"
            aria-expanded="true"
            aria-controls="cmd-list"
            aria-activedescendant={flat[active] ? 'cmd-' + flat[active].id : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className="cmd__esc" onClick={onClose}>
            Close
          </button>
        </label>
        <div className="cmd__list" id="cmd-list" role="listbox" aria-label="Results">
          {groups.map(([title, items]) => (
            <div key={title} role="group" aria-label={title}>
              <div className="cmd__title" aria-hidden>
                {title}
              </div>
              {items.map((item) => (
                <div
                  key={item.id}
                  id={'cmd-' + item.id}
                  role="option"
                  aria-selected={item.index === active}
                  className={classNames('cmd__item', item.index === active && 'is-active')}
                  onMouseMove={() => item.index !== active && setActive(item.index)}
                  onClick={() => open(item)}
                >
                  <item.Icon size={18} aria-hidden />
                  <span>{item.label}</span>
                  {item.note && <small>{item.note}</small>}
                  {planLimit(item.id, account, 0)?.lock && (
                    <small className="side__lock">
                      <LockIcon size={12} aria-hidden />
                      Pro
                    </small>
                  )}
                </div>
              ))}
            </div>
          ))}
          {!flat.length && <p className="cmd__none">Nothing matches "{query}". Try a bill number, a party or a tool name.</p>}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
