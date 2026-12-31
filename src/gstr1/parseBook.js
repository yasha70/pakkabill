import {
  RETURN_WORDS,
  SALE_WORDS,
  cellDate,
  cellGstin,
  cellNumber,
  cellText,
  headerKey,
  pad,
  pickField,
  pickRate,
  toStateCode,
  uniqueHeaders,
} from './cells';
import { fixSheetRange, sheetRows } from './readReport';

export function parseBook(e, A) {
  let t = {
    rows: [],
    docs: [],
  };
  for (let A of e.SheetNames) {
    let r = sheetRows(e.Sheets[A], {
      header: 1,
      raw: true,
      defval: '',
    });
    for (let e = 0; e < Math.min(r.length, 15); e++) {
      let A = (r[e] || []).map(headerKey);
      if (
        A.includes('creditnotedebitnoteid') ||
        (A.includes('documenttype') && A.includes('taxablevalue') && A.includes('documentsubtype'))
      ) {
        t = (function (e, A, t) {
          let r = [];
          let n = [];
          e.slice(A + 1).forEach((e) => {
            let A = Object.fromEntries(t.map((A, t) => [A, e[t]]));
            let a = cellNumber(pickField(A, 'taxablevalue'));
            let s =
              cellNumber(pickField(A, 'igstamount')) +
              cellNumber(pickField(A, 'cgstamount')) +
              cellNumber(pickField(A, 'sgstamount', 'utgstamount'));
            if (!a && !s) {
              return;
            }
            let i = cellText(pickField(A, 'documenttype')).toLowerCase();
            let l = cellText(pickField(A, 'creditnotedebitnoteid', 'creditnoteid', 'debitnoteid'));
            let o = cellDate(pickField(A, 'invoicedate', 'documentdate'));
            let c = cellText(pickField(A, 'customersdeliverystate', 'customerdeliverystate'));
            r.push({
              kind: a < 0 || s < 0 ? 'returns' : 'sales',
              source: 'flipkart',
              bucket: 'cashback',
              cbType: i.includes('debit') ? 'debit' : 'credit',
              buyerGstin: '',
              invNo: l,
              invDate: o,
              gstin: cellGstin(pickField(A, 'sellergstin')),
              etin: '',
              order: cellText(pickField(A, 'orderid')),
              hsn: cellText(pickField(A, 'hsncode', 'hsn')).replace(/\D/g, ''),
              qty: 0,
              rate: pickRate(
                [
                  cellNumber(pickField(A, 'cgstrate')),
                  cellNumber(pickField(A, 'sgstrate', 'utgstrate')),
                  cellNumber(pickField(A, 'igstrate')),
                ],
                a,
                s,
              ),
              taxable: Math.abs(a),
              tax: Math.abs(s),
              total: Math.abs(cellNumber(pickField(A, 'invoiceamount')) || a + s),
              stateRaw: c,
              pos: toStateCode(c),
              period: o.slice(0, 7),
            });
            if (l) {
              n.push({
                source: 'flipkart',
                type: i.includes('debit') ? 'debit' : 'credit',
                order: '',
                hsn: '',
                number: l,
                date: o,
                desc: '',
              });
            }
          });
          return {
            rows: r,
            docs: n,
          };
        })(r, e, A);
        break;
      }
    }
  }
  for (let r of e.SheetNames) {
    let n = sheetRows(fixSheetRange(e.Sheets[r]), {
      header: 1,
      raw: true,
      defval: '',
    });
    for (let e = 0; e < Math.min(n.length, 15); e++) {
      let r = (n[e] || []).map(headerKey);
      let a = (function (e, A) {
        if (e.includes('totaltaxablesalevalue') && e.includes('taxamount')) {
          return {
            source: 'meesho',
            kind: e.includes('cancelreturndate') || /return/i.test(A) ? 'returns' : 'sales',
          };
        }
        if (e.includes('invoiceno') && (e.includes('suborderno') || e.includes('type'))) {
          return {
            source: 'meesho',
            kind: 'invoices',
          };
        } else if (
          e.includes('transactiontype') &&
          (e.includes('hsnsac') || e.includes('taxexclusivegross') || e.includes('totaltaxamount'))
        ) {
          return {
            source: 'amazon',
            kind: 'mixed',
          };
        } else if (
          (e.includes('eventtype') || e.includes('eventsubtype')) &&
          (e.includes('hsncode') || e.includes('taxablevalue'))
        ) {
          return {
            source: 'flipkart',
            kind: 'mixed',
          };
        } else if (e.includes('buyerinvoiceid') && (e.includes('taxablevalue') || e.includes('hsncode'))) {
          return {
            source: 'flipkart',
            kind: 'mixed',
          };
        } else {
          return null;
        }
      })(r, A.name);
      if (r.includes('gstinofecommerceoperator') && r.includes('netvalue')) {
        let t = (e) => r.indexOf(e);
        let pbI = {
          eco: t('gstinofecommerceoperator'),
          per: t('taxperiodofgstr8'),
          gross: t('grossvalue'),
          ret: t('suppliesreturned'),
          net: t('netvalue'),
          tax: t('amountoftaxcollectedbyecommerceoperators'),
          pos: t('pos'),
          act: t('action'),
        };
        let pbM = {
          jan: '01',
          feb: '02',
          mar: '03',
          apr: '04',
          may: '05',
          jun: '06',
          jul: '07',
          aug: '08',
          sep: '09',
          oct: '10',
          nov: '11',
          dec: '12',
        };
        let pbRows = n
          .slice(e + 1)
          .map((e) => e || [])
          .filter((e) => cellGstin(e[pbI.eco]))
          .map((e) => {
            let A = /([a-z]{3})\D*(\d{4})/i.exec(cellText(e[pbI.per]));
            let t = cellText(e[pbI.pos]);
            return {
              etin: cellGstin(e[pbI.eco]),
              period: A
                ? `${A[2]}-${pbM[A[1].toLowerCase()] || '00'}`
                : ((e) =>
                    /^\d{4}-\d{2}/.test(e)
                      ? e.slice(0, 7)
                      : /^(\d{2})(\d{4})$/.test(e)
                        ? e.slice(2) + '-' + e.slice(0, 2)
                        : '')(cellText(e[pbI.per])),
              gross: cellNumber(e[pbI.gross]),
              returned: cellNumber(e[pbI.ret]),
              net: cellNumber(e[pbI.net]),
              igst: cellNumber(e[pbI.tax]),
              cgst: cellNumber(e[pbI.tax + 1]),
              sgst: cellNumber(e[pbI.tax + 2]),
              stateRaw: t,
              pos: toStateCode(t),
              action: cellText(e[pbI.act]),
            };
          });
        return {
          ...A,
          source: 'portal',
          kind: 'portaltcs',
          tcs: [],
          docs: [],
          portal: pbRows,
          note: `${pbRows.length} TCS entries reported by e-commerce operators in GSTR-8.`,
          period: uniqueHeaders(pbRows.map((e) => e.period)),
        };
      }
      if (!a) {
        continue;
      }
      let s = n
        .slice(e + 1)
        .filter((e) => (e || []).some((e) => cellText(e) !== ''))
        .map((e) => Object.fromEntries(r.map((A, t) => [A, e[t]])));
      if (a.kind === 'invoices') {
        let e = s.map((e) => {
          let A = cellText(pickField(e, 'type', 'documenttype')).toLowerCase();
          return {
            source: 'meesho',
            type: A.includes('credit')
              ? 'credit'
              : A.includes('debit')
                ? 'debit'
                : A.includes('invoice') || !A
                  ? 'invoice'
                  : 'other',
            order: cellText(pickField(e, 'suborderno', 'subordernum', 'orderid')),
            hsn: cellText(pickField(e, 'hsn', 'hsncode')).replace(/\D/g, ''),
            number: cellText(pickField(e, 'invoiceno', 'documentno')),
            date: cellDate(pickField(e, 'invoicedate', 'orderdate', 'date')),
            desc: cellText(pickField(e, 'productdescription', 'description')),
          };
        });
        return {
          ...A,
          source: 'meesho',
          kind: a.kind,
          docs: e.filter((e) => e.number),
          period: uniqueHeaders(e.map((e) => e.date.slice(0, 7))),
        };
      }
      if (a.source !== 'meesho') {
        let e = [];
        let pbCan = [];
        for (let A of s) {
          let t = cellNumber(
            pickField(A, 'taxexclusivegross', 'taxablevalue', 'totaltaxablevalue', 'taxablevaluers', 'principalamount'),
          );
          let r = cellNumber(pickField(A, 'cgsttax', 'cgstamount'));
          let n =
            cellNumber(pickField(A, 'sgsttax', 'sgstamount', 'sgstamountorutgstasapplicable', 'utgstamount')) +
            cellNumber(A.utgsttax);
          let s = cellNumber(pickField(A, 'igsttax', 'igstamount'));
          let i = cellNumber(pickField(A, 'totaltaxamount')) || r + n + s;
          let pbTy = cellText(pickField(A, 'transactiontype'))
            .toLowerCase()
            .replace(/[^a-z]/g, '');
          if (a.source === 'amazon' && pbTy === 'cancel') {
            pbCan.push({
              invNo: cellText(pickField(A, 'invoicenumber')),
              period: cellDate(pickField(A, 'invoicedate', 'orderdate')).slice(0, 7),
            });
            continue;
          }
          if (!t && !i) {
            continue;
          }
          let l = (function (e, A) {
            let t = e.toLowerCase().replace(/[^a-z]/g, '');
            if (t && /returncancel|returnreversal/.test(t)) {
              return 'sales';
            } else if (t && RETURN_WORDS.some((e) => t.includes(e))) {
              return 'returns';
            } else {
              if (t) {
                SALE_WORDS.some((e) => t.includes(e));
              }
              if (A < 0) {
                return 'returns';
              } else {
                return 'sales';
              }
            }
          })(cellText(pickField(A, 'transactiontype', 'eventtype', 'eventsubtype', 'type')), t || i);
          let o = pickRate(
            [
              cellNumber(pickField(A, 'cgstrate')),
              cellNumber(pickField(A, 'sgstrate')) + cellNumber(A.utgstrate),
              cellNumber(pickField(A, 'igstrate')),
            ],
            t,
            i,
          );
          let c =
            (l === 'returns' && cellDate(pickField(A, 'creditnotedate'))) ||
            cellDate(pickField(A, 'invoicedate', 'buyerinvoicedate', 'orderdate', 'shipmentdate', 'eventdate'));
          e.push({
            kind: l,
            source: a.source,
            bucket: 'main',
            itemDesc: cellText(pickField(A, 'itemdescription', 'productdescription', 'producttitle', 'productname')),
            exempt: /exempt/i.test(cellText(pickField(A, 'producttaxcode'))),
            buyerGstin: cellGstin(
              pickField(A, 'customerbilltogstid', 'buyergstin', 'customergstin', 'billtogstin', 'businessgstnumber'),
            ),
            invNo:
              (l === 'returns' && cellText(pickField(A, 'creditnoteno'))) ||
              cellText(pickField(A, 'invoicenumber', 'buyerinvoiceid', 'invoiceno', 'creditnoteno')),
            invDate: c,
            cnNo: l === 'returns' ? cellText(pickField(A, 'creditnoteno')) : '',
            cnDate: l === 'returns' ? cellDate(pickField(A, 'creditnotedate')) : '',
            gstin: cellGstin(pickField(A, 'sellergstin', 'gstin')),
            etin: cellGstin(pickField(A, 'ecommercegstin', 'ecotcsgstin', 'ecogstin')),
            order: cellText(pickField(A, 'orderid', 'suborderno', 'shipmentid')),
            hsn: cellText(pickField(A, 'hsnsac', 'hsncode', 'hsn')).replace(/\D/g, ''),
            qty: Math.abs(cellNumber(pickField(A, 'quantity', 'itemquantity', 'qty'))) || 1,
            rate: o,
            taxable: Math.abs(t),
            tax: Math.abs(i),
            total: Math.abs(cellNumber(pickField(A, 'invoiceamount', 'totalinvoicevalue')) || t + i),
            stateRaw: cellText(
              pickField(
                A,
                'shiptostate',
                'customersdeliverystate',
                'customerdeliverystate',
                'placeofsupply',
                'shiptostatecode',
                'customersbillingstate',
              ),
            ),
            pos: '',
            period: c.slice(0, 7),
          });
        }
        e.forEach((e) => (e.pos = toStateCode(e.stateRaw)));
        let pbCanSet = new Set(pbCan.map((e) => e.invNo).filter(Boolean));
        let pbDropped = e.filter((e) => e.kind === 'sales' && pbCanSet.has(e.invNo)).length;
        e = e.filter((e) => e.kind !== 'sales' || !pbCanSet.has(e.invNo));
        let r = [...e, ...t.rows];
        let n = [
          t.rows.length
            ? `${t.rows.length} cash-back credit and debit notes were found on a second sheet and are included. Turn them off below if your CA handles them separately.`
            : '',
          pbCanSet.size
            ? `${pbCanSet.size} cancelled ${pbCanSet.size === 1 ? 'order' : 'orders'} (Transaction Type "Cancel") left out of the sales${pbDropped ? ` together with ${pbDropped} matching shipment ${pbDropped === 1 ? 'row' : 'rows'}` : ''}, and shown as cancelled invoices in Table 13.`
            : '',
        ]
          .filter(Boolean)
          .join(' ');
        let pbDesc = new Map();
        e.forEach((e) => {
          if (e.hsn && e.itemDesc && !pbDesc.has(e.hsn)) {
            pbDesc.set(e.hsn, e.itemDesc);
          }
        });
        return {
          ...A,
          source: a.source,
          kind: 'mixed',
          tcs: r,
          docs: [
            ...t.docs,
            ...[...pbDesc].map(([e, A]) => ({
              source: a.source,
              type: 'desc',
              order: '',
              hsn: e,
              number: '',
              date: '',
              desc: A,
            })),
          ],
          note: n,
          cancelled: pbCan.filter((e) => e.invNo),
          period: uniqueHeaders((r.length ? r : pbCan).map((e) => e.period)),
        };
      }
      let i = s.map((e) => {
        let A = cellNumber(pickField(e, 'monthnumber', 'month'));
        let t = [pickField(e, 'cancelreturndate'), pickField(e, 'manifestdate'), pickField(e, 'orderdate')]
          .map(cellDate)
          .filter(Boolean);
        let r = 0;
        for (let e of t) {
          if (+e.slice(5, 7) === A) {
            r = +e.slice(0, 4);
            break;
          }
        }
        r ||= cellNumber(pickField(e, 'financialyear', 'year')) || (t[0] ? +t[0].slice(0, 4) : 0);
        let n = cellText(pickField(e, 'endcustomerstatenew', 'endcustomerstate', 'customerstate', 'placeofsupply'));
        return {
          kind: a.kind,
          source: 'meesho',
          bucket: 'main',
          buyerGstin: '',
          invNo: '',
          invDate: t[0] || '',
          gstin: cellGstin(pickField(e, 'gstin', 'suppliergstin')),
          etin: cellGstin(pickField(e, 'ecotcsgstin', 'ecogstin', 'tcsgstin')),
          order: cellText(pickField(e, 'subordernum', 'suborderno', 'orderid')),
          hsn: cellText(pickField(e, 'hsncode', 'hsn')).replace(/\D/g, ''),
          qty: cellNumber(pickField(e, 'quantity', 'qty')),
          rate: cellNumber(pickField(e, 'gstrate', 'taxrate')),
          taxable: cellNumber(pickField(e, 'totaltaxablesalevalue')),
          tax: cellNumber(pickField(e, 'taxamount')),
          total: cellNumber(pickField(e, 'totalinvoicevalue')),
          stateRaw: n,
          pos: toStateCode(n),
          period: A && r ? `${r}-${pad(A)}` : t[0]?.slice(0, 7) || '',
        };
      });
      return {
        ...A,
        source: 'meesho',
        kind: a.kind,
        tcs: i,
        period: uniqueHeaders(i.map((e) => e.period)),
      };
    }
  }
  return {
    ...A,
    message: "This doesn't look like a sales or GST report PakkaBill can read. Use the file exactly as downloaded.",
  };
}
