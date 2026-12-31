import { BILL_DESIGNS, COLUMN_CHOICES, billColumns } from './designs';
import { classNames } from '../lib/format';

export function DesignPicker({ value, onChange, row }) {
  let r = !window.pbPro || window.pbPro();
  let n = BILL_DESIGNS.find((A) => A.v === value);
  let a = (
    <div className={classNames('dpick', row && 'dpick--row')} role="radiogroup" aria-label="Bill design">
      {BILL_DESIGNS.map((n) => (
        <button
          key={n.v}
          type="button"
          role="radio"
          aria-checked={value === n.v}
          title={n.d}
          className={classNames('dpick__o', value === n.v && 'is-on')}
          onClick={() => onChange(n.v)}
        >
          <span className={'dpick__mini dm--' + n.v} aria-hidden>
            <i className="dm-h" />
            <i className="dm-t" />
            <i className="dm-r" />
            <i className="dm-r" />
            <i className="dm-r" />
            <i className="dm-g" />
          </span>
          <span className="dpick__name">
            {n.l}
            {n.pro && !r ? <small className="dpick__pro">Pro</small> : null}
          </span>
        </button>
      ))}
    </div>
  );
  if (row) {
    return a;
  } else {
    return (
      <div className="dpick-wrap">
        {a}
        {n ? (
          <p className="dpick__cap">
            <b>{n.l}</b>
            {'. '}
            {n.d}
          </p>
        ) : null}
      </div>
    );
  }
}
export function ColumnChips({ value, onChange, b2b, comp }) {
  let n = billColumns({
    cols: value,
  });
  return (
    <div className="colpick" role="group" aria-label="Columns on the bill">
      {COLUMN_CHOICES.filter(([e]) => !comp || (e !== 'split' && e !== 'rinc')).map(([e, r]) => {
        let a = e === 'hsn' && !!b2b;
        let s = n[e] || a;
        return (
          <button
            key={e}
            type="button"
            aria-pressed={s}
            disabled={a}
            title={a ? 'Bills to GST-registered buyers must show the HSN code' : undefined}
            className={classNames('colpick__o', s && 'is-on')}
            onClick={() =>
              onChange({
                ...n,
                [e]: !n[e],
              })
            }
          >
            {r}
          </button>
        );
      })}
    </div>
  );
}
