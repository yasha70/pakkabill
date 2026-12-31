// The GSTR-1 code the Android app shares with the website (android/engines/build.mjs builds it as PBG1B).
// No page, React or Excel reader may be reached from here: the app runs it without a browser.
import { cellDate, cellGstin, pickRate, toStateCode, uniqueHeaders } from './cells';

export { parseBook } from './parseBook';
export { buildReturn as build } from './buildReturn';
export { DOC_NAMES as docNames, documentSeries as series } from './series';
export { carryRows } from './carry';
export {
  DOC_SOURCES as docSources,
  MARKETPLACES as marketplaces,
  MORE_OPERATOR_PAN as opPanMore,
  OPERATOR_PAN as opPan,
  REPORT_FILES as kindFiles,
  REPORT_KINDS as kinds,
  REPORT_NAMES as kindNames,
  SOURCE_NAMES as ops,
  completeGstin as opGstin,
} from './sources';
export { addMonths, formatMoney as money, monthLabel, today } from '../lib/format';
export { STATES as states, checkGstin as gstinCheck, cleanGstin as gstinClean } from '../lib/states';
// the readers for files read by their columns (gstr1map.js), by the names the page gives them
export { toStateCode as stateOf };
export const readers = { date: cellDate, state: toStateCode, gstin: cellGstin, rate: pickRate, top: uniqueHeaders };
