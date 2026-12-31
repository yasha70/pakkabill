import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { emptyBusiness, emptyData, newBill, newId, newItem, nextBillNumber, withTotals } from '../bills/model';
import { addDays, today } from '../lib/format';
import { COLLECTIONS, openStorage, readKey, writeKey } from './storage';

let StoreContext = createContext(null);
export function StoreProvider({ children }) {
  let [ready, setReady] = useState(false);
  let [storage, setStorage] = useState('memory');
  let [data, setData] = useState(emptyData);
  let latest = useRef(false);
  useEffect(() => {
    let e = true;
    (async () => {
      let A = await openStorage();
      let r = emptyData();
      for (let e of COLLECTIONS) {
        try {
          let A = await readKey(e);
          if (A !== undefined) {
            r[e] = A;
          }
        } catch {}
      }
      r.business = {
        ...emptyBusiness(),
        ...r.business,
      };
      r.meta = {
        ...emptyData().meta,
        ...r.meta,
      };
      if (e) {
        setStorage(A);
        setData(r);
        latest.current = true;
        setReady(true);
      }
    })();
    return () => {
      e = false;
    };
  }, []);
  let latestValue = useRef(null);
  useEffect(() => {
    if (!latest.current) {
      return;
    }
    let current = latestValue.current;
    latestValue.current = data;
    if (current) {
      for (let A of COLLECTIONS) {
        if (current[A] !== data[A]) {
          writeKey(A, data[A]).catch(() => undefined);
        }
      }
    }
  }, [data]);
  let o = useCallback((e, A) => {
    setData((t) => ({
      ...t,
      [e]: A(t[e]),
    }));
  }, []);
  let c = useMemo(
    () => ({
      ready,
      storage,
      data,
      saveBusiness: (e) => o('business', () => e),
      upsertParty: (e) =>
        o('parties', (A) => {
          let t = A.findIndex((A) => A.id === e.id);
          let r = {
            ...e,
            updatedAt: Date.now(),
          };
          if (t < 0) {
            return [r, ...A];
          } else {
            return A.map((A) => (A.id === e.id ? r : A));
          }
        }),
      deleteParty: (e) => o('parties', (A) => A.filter((A) => A.id !== e)),
      upsertProduct: (e) =>
        o('products', (A) => {
          let t = A.findIndex((A) => A.id === e.id);
          let r = {
            ...e,
            updatedAt: Date.now(),
          };
          if (t < 0) {
            return [r, ...A];
          } else {
            return A.map((A) => (A.id === e.id ? r : A));
          }
        }),
      upsertProducts: (e) =>
        o('products', (A) => {
          let t = new Map(A.map((e) => [e.id, e]));
          e.forEach((e) =>
            t.set(e.id, {
              ...e,
              updatedAt: Date.now(),
            }),
          );
          return [...e.filter((e) => !A.some((A) => A.id === e.id)), ...A.map((e) => t.get(e.id))];
        }),
      deleteProduct: (e) => o('products', (A) => A.filter((A) => A.id !== e)),
      upsertInvoice: (e) =>
        o('invoices', (A) => {
          let t = withTotals({
            ...e,
            updatedAt: Date.now(),
          });
          if (A.findIndex((A) => A.id === e.id) < 0) {
            return [t, ...A];
          } else {
            return A.map((A) => (A.id === e.id ? t : A));
          }
        }),
      deleteInvoice: (e) => o('invoices', (A) => A.filter((A) => A.id !== e)),
      setStatus: (e, A) =>
        o('invoices', (t) =>
          t.map((t) =>
            t.id === e
              ? {
                  ...t,
                  status: A,
                  paidOn: A === 'paid' ? t.paidOn || today() : '',
                  updatedAt: Date.now(),
                }
              : t,
          ),
        ),
      replaceAll: (e, A = false) =>
        setData((t) => ({
          ...e,
          meta: {
            ...t.meta,
            sample: A,
            created: t.meta.created || Date.now(),
          },
        })),
      loadSample: () => {
        let e;
        let A;
        let t;
        let r;
        let n;
        let a;
        let i;
        let l;
        let o;
        let c;
        let u;
        let f;
        return setData(
          ((e = Date.now()),
          (A = {
            ...emptyBusiness(),
            name: 'Rangrez Blouse House',
            gstin: '24AAXFR4821K1ZO',
            stateCode: '24',
            address: 'Shop 14, Textile Market, Ring Road\nSurat, Gujarat 395002',
            phone: '98765 43210',
            email: 'orders@rangrez.example',
            bankName: 'State Bank of India',
            accountName: 'Rangrez Blouse House',
            accountNo: '000000000000',
            ifsc: 'SBIN0000000',
            upi: 'demo@example',
            prefix: 'RBH',
          }),
          (r = (t = (A, t, r, n, a) => ({
            id: newId(),
            name: A,
            gstin: t,
            stateCode: r,
            address: n,
            phone: a,
            email: '',
            createdAt: e,
            updatedAt: e,
          }))('Meera Boutique', '24AAKFM3307Q1ZZ', '24', 'Near Law Garden\nAhmedabad, Gujarat 380006', '98765 00001')),
          (n = t('Kalyani Fashions', '27ABCFK7719D1ZC', '27', 'Laxmi Road\nPune, Maharashtra 411030', '98765 00002')),
          (a = t('Anita Sharma', '', '24', 'Adajan, Surat, Gujarat', '98765 00003')),
          (l = [
            (i = (A, t, r, n, a, s = 5) => ({
              id: newId(),
              name: A,
              hsn: t,
              unit: r,
              rate: n,
              taxMode: a,
              gstRate: s,
              createdAt: e,
              updatedAt: e,
            }))('Cotton blouse, readymade', '620630', 'PCS', 450, 'apparel'),
            i('Silk brocade blouse', '620610', 'PCS', 1850, 'apparel'),
            i('Bridal zari blouse', '620610', 'PCS', 3200, 'apparel'),
            i('Knitted stretch blouse', '610620', 'PCS', 380, 'apparel'),
            i('Blouse fabric, cotton', '5208', 'MTR', 180, 'fixed', 5),
          ]),
          (o = (e, A, t = 0) =>
            newItem({
              name: e.name,
              hsn: e.hsn,
              unit: e.unit,
              rate: String(e.rate),
              qty: String(A),
              discount: t ? String(t) : '',
              taxMode: e.taxMode,
              gstRate: e.gstRate,
            })),
          (c = {
            business: A,
            parties: [r, n, a],
            products: l,
            invoices: [],
            meta: {
              lastBackup: '',
              sample: true,
              created: e,
            },
          }),
          (u = today()),
          (f = (t, r, n, a = {}) => {
            let s = addDays(u, -t);
            let i = a.docType || 'invoice';
            let l = newBill(c, {
              date: s,
              docType: i,
              number: nextBillNumber(c.invoices, i, s, A),
              partyId: r.id,
              buyer: {
                name: r.name,
                gstin: r.gstin,
                stateCode: r.stateCode,
                address: r.address,
                phone: r.phone,
                email: '',
              },
              pos: r.stateCode,
              items: n,
              createdAt: e - t * 86400000,
              updatedAt: e - t * 86400000,
              ...a,
            });
            c.invoices = [withTotals(l), ...c.invoices];
          })(40, r, [o(l[0], 20), o(l[1], 6)], {
            status: 'paid',
            paidOn: addDays(u, -35),
          }),
          f(26, n, [o(l[1], 10, 5), o(l[2], 2)], {
            status: 'paid',
            paidOn: addDays(u, -20),
            transport: {
              mode: 'Road',
              vehicle: 'GJ05 AB 1234',
              transporter: 'Shree Roadlines',
              lr: 'LR 5521',
              eway: '',
            },
          }),
          f(12, a, [o(l[2], 1), o(l[0], 2)], {
            status: 'paid',
            paidOn: addDays(u, -12),
            inclusive: true,
          }),
          f(3, r, [o(l[3], 30), o(l[0], 15), o(l[4], 25)], {
            dueDate: addDays(u, 12),
          }),
          f(1, n, [o(l[1], 24, 8), o(l[2], 4)], {
            docType: 'estimate',
            notes: 'Rates valid for 15 days.',
          }),
          c),
        );
      },
      clearAll: () =>
        setData({
          ...emptyData(),
          meta: {
            lastBackup: '',
            sample: false,
            created: Date.now(),
          },
        }),
      markBackup: () =>
        o('meta', (e) => ({
          ...e,
          lastBackup: new Date().toISOString(),
        })),
    }),
    [ready, storage, data, o],
  );
  return <StoreContext.Provider value={c}>{children}</StoreContext.Provider>;
}
export function useStore() {
  let e = useContext(StoreContext);
  if (!e) {
    throw Error('useStore outside provider');
  }
  return e;
}
