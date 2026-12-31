import * as XLSX from 'xlsx';
import { cellDate, cellGstin, pickRate, toStateCode, uniqueHeaders } from './cells';
import { parseBook } from './parseBook';

export let fixSheetRange = (e) => {
  if (!e) {
    return e;
  }
  let A = 0;
  let t = 0;
  let r = (e) => {
    let A = 0;
    for (let t of e) {
      A = A * 26 + t.charCodeAt(0) - 64;
    }
    return A;
  };
  for (let n in e) {
    let e = /^([A-Z]+)(\d+)$/.exec(n);
    if (e) {
      A = Math.max(A, r(e[1]));
      t = Math.max(t, +e[2]);
    }
  }
  if (!A) {
    return e;
  }
  let n = '';
  for (let e = A; e > 0; e = Math.floor((e - 1) / 26)) {
    n = String.fromCharCode(65 + ((e - 1) % 26)) + n;
  }
  e['!ref'] = `A1:${n}${t}`;
  return e;
};
export async function readReport(e) {
  let A;
  let t = {
    id: `${e.name}-${e.size}-${e.lastModified}`,
    name: e.name,
    note: '',
    source: 'meesho',
    kind: null,
    tcs: [],
    docs: [],
    period: '',
    message: '',
  };
  try {
    A = XLSX.read(await e.arrayBuffer(), {
      type: 'array',
      cellDates: true,
    });
  } catch {
    return {
      ...t,
      message: "Couldn't open this file. Use the .xlsx or .csv file exactly as downloaded.",
    };
  }
  let pbR = parseBook(A, t);
  if (pbR.kind || !window.pbG1Map) {
    return pbR;
  }
  let pbM = await window.pbG1Map({
    file: t,
    book: A,
    rows: (e) =>
      sheetRows(fixSheetRange(A.Sheets[e]), {
        header: 1,
        raw: true,
        defval: '',
      }),
    h: {
      date: cellDate,
      state: toStateCode,
      gstin: cellGstin,
      rate: pickRate,
      top: uniqueHeaders,
    },
  });
  if (pbM && pbM.kind) {
    return pbM;
  } else {
    return {
      ...t,
      message: (pbM && pbM.message) || pbR.message,
    };
  }
}
export let sheetRows = XLSX.utils.sheet_to_json;
