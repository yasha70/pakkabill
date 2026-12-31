import { useMemo, useState } from 'react';
import { PlusIcon, SearchIcon } from 'lucide-react';
import { newId } from '../bills/model';
import { isLiveInvoice } from '../bills/summary';
import { navigate } from '../lib/navigation';
import { checkGstin, cleanGstin, stateName } from '../lib/states';
import { useStore } from '../store/StoreProvider';
import { GstLookup } from '../ui/GstLookup';
import { Modal } from '../ui/Modal';
import { confirmDialog } from '../ui/confirm';
import { Button, EmptyState, Field, Input, Money, Select, StateOptions, Textarea } from '../ui/controls';
import { showToast } from '../ui/toast';

export function PartiesScreen() {
  let { data } = useStore();
  let [query, setQuery] = useState('');
  let [party, setParty] = useState(null);
  let a = useMemo(() => {
    let A = new Map();
    data.invoices.forEach((e) => {
      if (!isLiveInvoice(e) || !e.partyId) {
        return;
      }
      let t = A.get(e.partyId) || {
        count: 0,
        total: 0,
      };
      t.count += 1;
      t.total += e.totals.total;
      A.set(e.partyId, t);
    });
    return A;
  }, [data.invoices]);
  let s = query.trim().toLowerCase();
  let i = data.parties
    .filter((e) => !s || [e.name, e.gstin, e.phone].some((e) => (e || '').toLowerCase().includes(s)))
    .sort((e, A) => e.name.localeCompare(A.name));
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Parties</h1>
          <p className="page-sub">Buyers you bill. A GSTIN fills in the state, which decides CGST + SGST or IGST.</p>
        </div>
        <Button
          icon={<PlusIcon size={18} />}
          onClick={() =>
            setParty({
              id: newId(),
              name: '',
              gstin: '',
              stateCode: '',
              address: '',
              phone: '',
              email: '',
              createdAt: Date.now(),
              updatedAt: Date.now(),
            })
          }
        >
          Add party
        </Button>
      </div>
      {data.parties.length === 0 ? (
        <div className="paper">
          <EmptyState title="No parties yet">
            Buyers are saved here automatically when you bill someone new. You can also add them now.
          </EmptyState>
        </div>
      ) : (
        <>
          <label className="search search--page">
            <SearchIcon size={18} aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, GSTIN or phone"
              aria-label="Search parties"
            />
          </label>
          {i.length === 0 ? (
            <div className="paper">
              <EmptyState title="No parties match that search" />
            </div>
          ) : (
            <div className="paper ledger-list">
              {i.map((e) => {
                let A = a.get(e.id);
                return (
                  <button key={e.id} type="button" className="ledger-row" onClick={() => setParty(e)}>
                    <span className="ledger-row__main">
                      <b>{e.name}</b>
                      <span>
                        {e.gstin || 'Unregistered'}
                        {e.stateCode ? `, ${stateName(e.stateCode)}` : ''}
                        {e.phone ? `, ${e.phone}` : ''}
                      </span>
                    </span>
                    <span className="ledger-row__side">
                      <Money value={A?.total || 0} />
                      <small>
                        {A?.count || 0} {A?.count === 1 ? 'bill' : 'bills'}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
      {party && <PartyForm key={party.id} party={party} onClose={() => setParty(null)} />}
    </div>
  );
}
function PartyForm({ party, onClose }) {
  let store = useStore();
  let r = !store.data.parties.some((A) => A.id === party.id);
  let [state, setState] = useState(party);
  let [state2, setState2] = useState({});
  let l = checkGstin(state.gstin);
  let o = async () => {
    if (
      await confirmDialog({
        title: `Delete ${state.name || 'this party'}?`,
        body: 'Past bills keep their buyer details.',
        confirm: 'Delete party',
        danger: true,
      })
    ) {
      store.deleteParty(state.id);
      onClose();
    }
  };
  return (
    <Modal
      open
      title={r ? 'Add party' : 'Edit party'}
      onClose={onClose}
      footer={
        <>
          {!r && (
            <Button variant="ghost" className="is-danger mr-auto" onClick={o}>
              Delete
            </Button>
          )}
          {!r && (
            <Button
              variant="secondary"
              onClick={() => {
                onClose();
                navigate(`/new?party=${state.id}`);
              }}
            >
              New bill
            </Button>
          )}
          <Button
            onClick={() => {
              let e = {};
              if (!state.name.trim()) {
                e.name = 'Add a name';
              }
              if (l.state === 'typing') {
                e.gstin = 'GSTIN is incomplete';
              }
              if (l.state === 'invalid') {
                e.gstin = l.message;
              }
              setState2(e);
              if (!Object.keys(e).length) {
                store.upsertParty({
                  ...state,
                  name: state.name.trim(),
                });
                showToast(r ? 'Party added' : 'Party saved');
                onClose();
              }
            }}
          >
            {r ? 'Add party' : 'Save party'}
          </Button>
        </>
      }
    >
      <div className="grid-2">
        <Field label="Name" error={state2.name} className="span-2">
          <Input
            value={state.name}
            onChange={(e) =>
              setState({
                ...state,
                name: e.target.value,
              })
            }
            autoCapitalize="words"
          />
        </Field>
        <Field
          label="GSTIN"
          error={state2.gstin}
          hint={l.state === 'empty' ? 'Leave empty for an unregistered buyer' : l.message}
          tone={l.state === 'valid' ? 'ok' : l.state === 'checksum' ? 'warn' : undefined}
        >
          <>
            <Input
              value={state.gstin}
              onChange={(e) => {
                let A;
                let t;
                t = checkGstin((A = cleanGstin(e.target.value).slice(0, 15)));
                setState({
                  ...state,
                  gstin: A,
                  stateCode:
                    t.stateCode && (t.state === 'valid' || t.state === 'checksum') ? t.stateCode : state.stateCode,
                });
                return;
              }}
              autoCapitalize="characters"
              spellCheck={false}
              className="mono-ish"
            />
            <GstLookup
              gstin={state.gstin}
              ok={l.state === 'valid'}
              onFill={(d) =>
                setState((p) => ({
                  ...p,
                  name: p.name.trim() ? p.name : d.name || p.name,
                  address: d.address || p.address,
                  stateCode: d.stateCode || p.stateCode,
                }))
              }
            />
          </>
        </Field>
        <Field label="State">
          <Select
            value={state.stateCode}
            onChange={(e) =>
              setState({
                ...state,
                stateCode: e.target.value,
              })
            }
            disabled={l.state === 'valid'}
          >
            <StateOptions placeholder="Select state" />
          </Select>
        </Field>
        <Field label="Phone">
          <Input
            inputMode="tel"
            value={state.phone}
            onChange={(e) =>
              setState({
                ...state,
                phone: e.target.value,
              })
            }
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={state.email}
            onChange={(e) =>
              setState({
                ...state,
                email: e.target.value,
              })
            }
          />
        </Field>
        <Field label="Address" className="span-2">
          <Textarea
            value={state.address}
            onChange={(e) =>
              setState({
                ...state,
                address: e.target.value,
              })
            }
            rows={2}
          />
        </Field>
      </div>
    </Modal>
  );
}
