import { forwardRef, useId, useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { classNames, formatMoney } from '../lib/format';
import { STATES } from '../lib/states';

export function Button({ variant = 'primary', size = 'md', icon, className, children, type = 'button', ...s }) {
  return (
    <button
      type={type}
      className={classNames('pb-btn', `pb-btn--${variant}`, size === 'sm' && 'pb-btn--sm', className)}
      {...s}
    >
      {icon}
      {children && <span>{children}</span>}
    </button>
  );
}
export function IconButton({ label, className, children, ...r }) {
  return (
    <button type="button" aria-label={label} title={label} className={classNames('pb-icon-btn', className)} {...r}>
      {children}
    </button>
  );
}
export function Field({ label, hint, error, children, className, tone }) {
  return (
    <label className={classNames('pb-field', error && 'has-error', className)}>
      <span className="pb-field__label">{label}</span>
      {children}
      {error ? (
        <span className="pb-field__msg is-error">{error}</span>
      ) : hint ? (
        <span className={classNames('pb-field__msg', tone && `is-${tone}`)}>{hint}</span>
      ) : null}
    </label>
  );
}
export let Input = forwardRef(function ({ className, ...A }, t) {
  return <input ref={t} className={classNames('pb-input', className)} autoComplete="off" {...A} />;
});
export let Textarea = forwardRef(function ({ className, rows = 2, ...t }, r) {
  return <textarea ref={r} rows={rows} className={classNames('pb-input pb-textarea', className)} {...t} />;
});
export function Select({ className, children, ...t }) {
  return (
    <span className={classNames('pb-select', className)}>
      <select className="pb-input" {...t}>
        {children}
      </select>
      <ChevronDownIcon aria-hidden className="pb-select__chev" size={16} />
    </span>
  );
}
export function Segmented({ value, options, onChange, label, size, className }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={classNames('pb-seg', size === 'sm' && 'pb-seg--sm', className)}
    >
      {options.map((A) => (
        <button
          key={A.value}
          type="button"
          role="radio"
          aria-checked={A.value === value}
          className={classNames('pb-seg__opt', A.value === value && 'is-on')}
          onClick={() => onChange(A.value)}
        >
          {A.label}
        </button>
      ))}
    </div>
  );
}
export function Switch({ checked, onChange, label, hint }) {
  let n = useId();
  return (
    <div className="pb-switch-row">
      <button
        id={n}
        type="button"
        role="switch"
        aria-checked={checked}
        className={classNames('pb-switch', checked && 'is-on')}
        onClick={() => onChange(!checked)}
      >
        <span className="pb-switch__knob" />
      </button>
      <label htmlFor={n} className="pb-switch-row__text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </label>
    </div>
  );
}
export let Money = ({ value, className }) => (
  <span className={classNames('pb-money', className)}>
    <span className="pb-money__sym">₹</span>
    {formatMoney(value)}
  </span>
);
export function Suggest({ value, onChange, items, match, render, onPick, inputProps, emptyHint }) {
  let [flag, setFlag] = useState(false);
  let [state, setState] = useState(0);
  let f = useId();
  let d = value.trim().toLowerCase();
  let h = (d ? items.filter((e) => match(e, d)) : items).slice(0, 7);
  let p = flag && (h.length > 0 || (!!emptyHint && !d));
  let g = (e) => {
    onPick(e);
    setFlag(false);
  };
  return (
    <div className="pb-suggest">
      <Input
        value={value}
        role="combobox"
        aria-expanded={p}
        aria-controls={f}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange(e.target.value);
          setFlag(true);
          setState(0);
        }}
        onFocus={() => setFlag(true)}
        onBlur={() => setTimeout(() => setFlag(false), 120)}
        onKeyDown={(e) => {
          if (p) {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setState((e) => Math.min(e + 1, h.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setState((e) => Math.max(e - 1, 0));
            } else if (e.key === 'Enter' && h[state]) {
              e.preventDefault();
              g(h[state]);
            } else if (e.key === 'Escape') {
              setFlag(false);
            }
          }
        }}
        {...inputProps}
      />
      {p && (
        <ul id={f} role="listbox" className="pb-suggest__list">
          {h.length === 0 && emptyHint ? <li className="pb-suggest__empty">{emptyHint}</li> : null}
          {h.map((e, A) => (
            <li
              key={A}
              role="option"
              aria-selected={A === state}
              className={classNames('pb-suggest__opt', A === state && 'is-active')}
              onMouseDown={(A) => {
                A.preventDefault();
                g(e);
              }}
              onMouseEnter={() => setState(A)}
            >
              {render(e)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
export function EmptyState({ title, children, actions }) {
  return (
    <div className="pb-empty">
      <div className="pb-empty__art" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {actions && <div className="pb-empty__actions">{actions}</div>}
    </div>
  );
}
export let StateOptions = ({ placeholder }) => (
  <>
    <option value="">{placeholder}</option>
    {STATES.map((e) => (
      <option key={e.code} value={e.code}>
        {e.code} {e.name}
      </option>
    ))}
  </>
);
