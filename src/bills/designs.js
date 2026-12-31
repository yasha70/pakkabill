export let BILL_DESIGNS = [
  {
    v: 'carbon',
    l: 'Carbon',
    d: 'Clean and clear. The default.',
  },
  {
    v: 'modern',
    l: 'Modern',
    d: 'Colour header across the top.',
  },
  {
    v: 'classic',
    l: 'Classic',
    d: 'Centred, with a double frame.',
  },
  {
    v: 'ledger',
    l: 'Ledger',
    d: 'Boxed lines, like an account book.',
  },
  {
    v: 'plain',
    l: 'Plain',
    d: 'Simple, saves ink.',
  },
  {
    v: 'trader',
    l: 'Trader',
    d: 'The full GST tax invoice format, every part in a box.',
  },
  {
    v: 'compact',
    l: 'Compact',
    d: 'Small type and tight rows. Fits 30+ items on one page.',
  },
  {
    v: 'billbook',
    l: 'Bill book',
    d: 'Like a printed bill book, with Rs. and P. columns.',
  },
  {
    v: 'minimal',
    l: 'Minimal',
    d: 'Black type, thin lines, lots of white. Saves ink.',
  },
  {
    v: 'corporate',
    l: 'Corporate',
    d: 'Colour band down the side and a boxed total.',
  },
  {
    v: 'bold',
    l: 'Bold',
    d: 'Solid colour table header and a big total bar.',
  },
  {
    v: 'royal',
    l: 'Royal',
    d: 'Gold frame and serif titles.',
    pro: 1,
  },
  {
    v: 'elegant',
    l: 'Elegant',
    d: 'Serif type with lots of space.',
    pro: 1,
  },
  {
    v: 'boutique',
    l: 'Boutique',
    d: 'Rounded and warm, with a thank-you line.',
    pro: 1,
  },
  {
    v: 'studio',
    l: 'Studio',
    d: 'Bold type and a big total.',
    pro: 1,
  },
  {
    v: 'utsav',
    l: 'Utsav',
    d: 'Festive toran border in marigold colours.',
    pro: 1,
  },
  {
    v: 'prism',
    l: 'Prism',
    d: 'Slanted colour header.',
    pro: 1,
  },
  {
    v: 'sapphire',
    l: 'Sapphire',
    d: 'Full colour header with a gold line.',
    pro: 1,
  },
  {
    v: 'rangoli',
    l: 'Rangoli',
    d: 'Festive rangoli corners in pink, marigold and teal.',
    pro: 1,
  },
  {
    v: 'zari',
    l: 'Zari',
    d: 'Woven saree-border bands in maroon and gold.',
    pro: 1,
  },
];
export let PRO_DESIGNS = BILL_DESIGNS.filter((e) => e.pro).map((e) => e.v);
let DEFAULT_COLUMNS = {
  hsn: true,
  sku: false,
  desc: false,
  size: false,
  color: false,
  mrp: false,
  unit: false,
  rinc: false,
  split: false,
};
export let COLUMN_CHOICES = [
  ['hsn', 'HSN code'],
  ['sku', 'Item code'],
  ['desc', 'Description'],
  ['size', 'Size'],
  ['color', 'Colour'],
  ['mrp', 'MRP'],
  ['unit', 'Unit column'],
  ['rinc', 'Rate with GST'],
  ['split', 'Tax split per item'],
];
export let billColumns = (e) => {
  let A = {
    ...DEFAULT_COLUMNS,
  };
  let t = e && e.cols;
  if (t && typeof t == 'object') {
    for (let e in DEFAULT_COLUMNS) {
      if (typeof t[e] == 'boolean') {
        A[e] = t[e];
      }
    }
  }
  return A;
};
export let hasExtraColumns = (e) => {
  let A = billColumns(e);
  return ['desc', 'sku', 'size', 'color', 'mrp'].some((e) => A[e]);
};
export let ACCENTS = [
  {
    name: 'Royal navy',
    value: '#252B6E',
  },
  {
    name: 'Bottle green',
    value: '#12714B',
  },
  {
    name: 'Carbon',
    value: '#2B3494',
  },
  {
    name: 'Peacock',
    value: '#0B6E74',
  },
  {
    name: 'Kattha',
    value: '#7A3E1D',
  },
  {
    name: 'Mehendi',
    value: '#4C6A1C',
  },
  {
    name: 'Jamun',
    value: '#5A2B6F',
  },
  {
    name: 'Graphite',
    value: '#30343B',
  },
];
