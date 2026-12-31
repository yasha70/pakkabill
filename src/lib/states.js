export let STATES = [
  {
    code: '01',
    name: 'Jammu and Kashmir',
  },
  {
    code: '02',
    name: 'Himachal Pradesh',
  },
  {
    code: '03',
    name: 'Punjab',
  },
  {
    code: '04',
    name: 'Chandigarh',
    ut: true,
  },
  {
    code: '05',
    name: 'Uttarakhand',
  },
  {
    code: '06',
    name: 'Haryana',
  },
  {
    code: '07',
    name: 'Delhi',
  },
  {
    code: '08',
    name: 'Rajasthan',
  },
  {
    code: '09',
    name: 'Uttar Pradesh',
  },
  {
    code: '10',
    name: 'Bihar',
  },
  {
    code: '11',
    name: 'Sikkim',
  },
  {
    code: '12',
    name: 'Arunachal Pradesh',
  },
  {
    code: '13',
    name: 'Nagaland',
  },
  {
    code: '14',
    name: 'Manipur',
  },
  {
    code: '15',
    name: 'Mizoram',
  },
  {
    code: '16',
    name: 'Tripura',
  },
  {
    code: '17',
    name: 'Meghalaya',
  },
  {
    code: '18',
    name: 'Assam',
  },
  {
    code: '19',
    name: 'West Bengal',
  },
  {
    code: '20',
    name: 'Jharkhand',
  },
  {
    code: '21',
    name: 'Odisha',
  },
  {
    code: '22',
    name: 'Chhattisgarh',
  },
  {
    code: '23',
    name: 'Madhya Pradesh',
  },
  {
    code: '24',
    name: 'Gujarat',
  },
  {
    code: '25',
    name: 'Daman and Diu (old code)',
    ut: true,
  },
  {
    code: '26',
    name: 'Dadra and Nagar Haveli and Daman and Diu',
    ut: true,
  },
  {
    code: '27',
    name: 'Maharashtra',
  },
  {
    code: '29',
    name: 'Karnataka',
  },
  {
    code: '30',
    name: 'Goa',
  },
  {
    code: '31',
    name: 'Lakshadweep',
    ut: true,
  },
  {
    code: '32',
    name: 'Kerala',
  },
  {
    code: '33',
    name: 'Tamil Nadu',
  },
  {
    code: '34',
    name: 'Puducherry',
  },
  {
    code: '35',
    name: 'Andaman and Nicobar Islands',
    ut: true,
  },
  {
    code: '36',
    name: 'Telangana',
  },
  {
    code: '37',
    name: 'Andhra Pradesh',
  },
  {
    code: '38',
    name: 'Ladakh',
    ut: true,
  },
  {
    code: '97',
    name: 'Other Territory',
    ut: true,
  },
];
let stateByCode = new Map(STATES.map((e) => [e.code, e]));
export let stateName = (e) => (e && stateByCode.get(e)?.name) || '';
export let stateLabel = (e) => (e && stateByCode.has(e) ? `${e}-${stateName(e)}` : '');
export let isUnionTerritory = (e) => !!e && !!stateByCode.get(e)?.ut;
let GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export let GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][A-Z][0-9A-Z]$/;
export let cleanGstin = (e) => (e || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
export function checkGstin(e) {
  let A = cleanGstin(e);
  if (!A) {
    return {
      state: 'empty',
      message: '',
    };
  }
  if (A.length < 15) {
    return {
      state: 'typing',
      message: `${15 - A.length} more characters`,
    };
  }
  if (A.length > 15) {
    return {
      state: 'invalid',
      message: 'A GSTIN has exactly 15 characters',
    };
  }
  let t = A.slice(0, 2);
  let r = A.slice(2, 12);
  if (GSTIN_PATTERN.test(A)) {
    if (stateByCode.has(t)) {
      if (
        (function (e) {
          let A = 2;
          let t = 0;
          for (let r = e.length - 1; r >= 0; r--) {
            let n = A * GSTIN_CHARS.indexOf(e[r]);
            A = A === 2 ? 1 : 2;
            t += n = Math.floor(n / 36) + (n % 36);
          }
          return GSTIN_CHARS[(36 - (t % 36)) % 36];
        })(A.slice(0, 14)) !== A[14]
      ) {
        return {
          state: 'checksum',
          message: "Last character doesn't match. Check for a typo.",
          stateCode: t,
          pan: r,
        };
      } else {
        return {
          state: 'valid',
          message: `${stateName(t)}, PAN ${r}`,
          stateCode: t,
          pan: r,
        };
      }
    } else {
      return {
        state: 'invalid',
        message: `${t} is not a GST state code`,
      };
    }
  } else {
    return {
      state: 'invalid',
      message: 'Pattern should look like 24AAAAA0000A1Z5',
    };
  }
}
export let stateWithCode = (e) => (e ? `${stateName(e)} (${e})` : '');
