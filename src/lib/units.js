export let UNITS = [
  {
    code: 'PCS',
    uqc: 'PCS-PIECES',
  },
  {
    code: 'NOS',
    uqc: 'NOS-NUMBERS',
  },
  {
    code: 'SET',
    uqc: 'SET-SETS',
  },
  {
    code: 'PRS',
    uqc: 'PRS-PAIRS',
  },
  {
    code: 'MTR',
    uqc: 'MTR-METERS',
  },
  {
    code: 'KGS',
    uqc: 'KGS-KILOGRAMS',
  },
  {
    code: 'DOZ',
    uqc: 'DOZ-DOZENS',
  },
  {
    code: 'BOX',
    uqc: 'BOX-BOX',
  },
  {
    code: 'BDL',
    uqc: 'BDL-BUNDLES',
  },
  {
    code: 'OTH',
    uqc: 'OTH-OTHERS',
  },
];
export let unitUqc = (e) => UNITS.find((A) => A.code === e)?.uqc || 'OTH-OTHERS';
export let GST_RATES = [0, 0.25, 3, 5, 12, 18, 28, 40];
export let UPI_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/;
export let IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
