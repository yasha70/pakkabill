import { useState } from 'react';
import { PlusIcon, SearchIcon, SparklesIcon } from 'lucide-react';
import { ITEM_PRESETS, newId } from '../bills/model';
import { formatMoney, toNumber } from '../lib/format';
import { GST_RATES, UNITS } from '../lib/units';
import { useStore } from '../store/StoreProvider';
import { Modal } from '../ui/Modal';
import { confirmDialog } from '../ui/confirm';
import { Button, EmptyState, Field, Input, Select } from '../ui/controls';
import { showToast } from '../ui/toast';

let newProduct = () => ({
  id: newId(),
  name: '',
  hsn: '',
  unit: 'PCS',
  rate: 0,
  taxMode: 'apparel',
  gstRate: 5,
  createdAt: Date.now(),
  updatedAt: Date.now(),
});
export function ItemsScreen() {
  let store = useStore();
  let { data } = store;
  let [query, setQuery] = useState('');
  let [item, setItem] = useState(null);
  let s = query.trim().toLowerCase();
  let i = data.products
    .filter((e) => !s || e.name.toLowerCase().includes(s) || e.hsn.startsWith(s))
    .sort((e, A) => e.name.localeCompare(A.name));
  let l = ITEM_PRESETS.filter((e) => !data.products.some((A) => A.name.toLowerCase() === e.name.toLowerCase()));
  let o = () => {
    let A = Date.now();
    store.upsertProducts(
      l.map((e) => ({
        ...e,
        id: newId(),
        createdAt: A,
        updatedAt: A,
      })),
    );
    showToast(`Added ${l.length} blouse items. Open each one to set your price.`);
  };
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Items</h1>
          <p className="page-sub">What you sell, with HSN codes and GST. Pick them while billing instead of typing.</p>
        </div>
        <div className="head-actions">
          {l.length > 0 && data.products.length > 0 && (
            <Button variant="secondary" icon={<SparklesIcon size={17} />} onClick={o}>
              Add blouse presets
            </Button>
          )}
          <Button icon={<PlusIcon size={18} />} onClick={() => setItem(newProduct())}>
            Add item
          </Button>
        </div>
      </div>
      {data.products.length === 0 ? (
        <div className="paper">
          <EmptyState
            title="No items yet"
            actions={
              <>
                <Button icon={<SparklesIcon size={17} />} onClick={o}>
                  Add readymade blouse presets
                </Button>
                <Button variant="secondary" icon={<PlusIcon size={18} />} onClick={() => setItem(newProduct())}>
                  Add an item
                </Button>
              </>
            }
          >
            Presets add cotton, silk and synthetic readymade blouses (HSN 6206) and knitted blouses (HSN 6106) on the
            garment GST slab. You set the prices.
          </EmptyState>
        </div>
      ) : (
        <>
          <label className="search search--page">
            <SearchIcon size={18} aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or HSN"
              aria-label="Search items"
            />
          </label>
          {i.length === 0 ? (
            <div className="paper">
              <EmptyState title="No items match that search" />
            </div>
          ) : (
            <div className="paper ledger-list">
              {i.map((e) => (
                <button key={e.id} type="button" className="ledger-row" onClick={() => setItem(e)}>
                  <span className="ledger-row__main">
                    <b>{e.name}</b>
                    <span>
                      {'HSN '}
                      {e.hsn || 'not set'}
                      {', '}
                      {e.unit}
                      {', '}
                      {e.taxMode === 'apparel' ? 'Garment 5% or 18%' : `${e.gstRate}% GST`}
                    </span>
                  </span>
                  <span className="ledger-row__side">
                    {e.rate ? <span className="pb-money">₹{formatMoney(e.rate)}</span> : <small>No price</small>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {item && <ItemForm key={item.id} item={item} onClose={() => setItem(null)} />}
    </div>
  );
}
function ItemForm({ item, onClose }) {
  let store = useStore();
  let r = !store.data.products.some((A) => A.id === item.id);
  let [state, setState] = useState(item);
  let [state2, setState2] = useState(item.rate ? String(item.rate) : '');
  let [error, setError] = useState('');
  let c = async () => {
    if (
      await confirmDialog({
        title: `Delete ${state.name || 'this item'}?`,
        body: 'Bills that already use it stay as they are.',
        confirm: 'Delete item',
        danger: true,
      })
    ) {
      store.deleteProduct(state.id);
      onClose();
    }
  };
  return (
    <Modal
      open
      title={r ? 'Add item' : 'Edit item'}
      onClose={onClose}
      footer={
        <>
          {!r && (
            <Button variant="ghost" className="is-danger mr-auto" onClick={c}>
              Delete
            </Button>
          )}
          <Button
            onClick={() => {
              if (state.name.trim()) {
                store.upsertProduct({
                  ...state,
                  name: state.name.trim(),
                  rate: toNumber(state2),
                });
                showToast(r ? 'Item added' : 'Item saved');
                onClose();
              } else {
                setError('Name the item');
              }
            }}
          >
            {r ? 'Add item' : 'Save item'}
          </Button>
        </>
      }
    >
      <div className="grid-2">
        <Field label="Item name" error={error} className="span-2">
          <Input
            value={state.name}
            onChange={(e) =>
              setState({
                ...state,
                name: e.target.value,
              })
            }
            placeholder="Readymade blouse, cotton, maroon"
          />
        </Field>
        <Field label="HSN code" hint="6206 for readymade blouses, 6106 if knitted">
          <Input
            inputMode="numeric"
            maxLength={8}
            value={state.hsn}
            onChange={(e) =>
              setState({
                ...state,
                hsn: e.target.value.replace(/[^0-9]/g, ''),
              })
            }
          />
        </Field>
        <Field label="Unit">
          <Select
            value={state.unit}
            onChange={(e) =>
              setState({
                ...state,
                unit: e.target.value,
              })
            }
          >
            {UNITS.map((e) => (
              <option key={e.code} value={e.code}>
                {e.code}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Price" hint="Leave empty if it changes every time">
          <Input
            inputMode="decimal"
            value={state2}
            onChange={(e) => setState2(e.target.value.replace(/[^0-9.]/g, ''))}
            placeholder="0.00"
          />
        </Field>
        <Field label="MRP" hint="Printed price with all taxes. Optional">
          <Input
            inputMode="decimal"
            value={state.mrp || ''}
            onChange={(e) =>
              setState({
                ...state,
                mrp: e.target.value.replace(/[^0-9.]/g, ''),
              })
            }
            placeholder="0.00"
          />
        </Field>
        <Field label="Item code" hint="Your SKU or design number. Optional">
          <Input
            value={state.sku || ''}
            maxLength={30}
            onChange={(e) =>
              setState({
                ...state,
                sku: e.target.value,
              })
            }
          />
        </Field>
        <Field
          label="GST"
          hint={state.taxMode === 'apparel' ? '5% up to ₹2,500 a piece after discount, 18% above' : undefined}
        >
          <Select
            value={state.taxMode === 'apparel' ? 'apparel' : String(state.gstRate)}
            onChange={(e) =>
              setState(
                e.target.value === 'apparel'
                  ? {
                      ...state,
                      taxMode: 'apparel',
                    }
                  : {
                      ...state,
                      taxMode: 'fixed',
                      gstRate: Number(e.target.value),
                    },
              )
            }
          >
            <option value="apparel">Garment (auto)</option>
            {GST_RATES.map((e) => (
              <option key={e} value={String(e)}>
                {e}%
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}
