import qrcode from 'qrcode-generator';

window.pbQR = (e, A = 6, t = 2) => {
  let a = qrcode(0, 'M');
  a.addData(e);
  a.make();
  let s = a.getModuleCount();
  let i = (s + t * 2) * A;
  let l = document.createElement('canvas');
  l.width = i;
  l.height = i;
  let o = l.getContext('2d');
  o.fillStyle = '#ffffff';
  o.fillRect(0, 0, i, i);
  o.fillStyle = '#000000';
  for (let e = 0; e < s; e++) {
    for (let r = 0; r < s; r++) {
      if (a.isDark(e, r)) {
        o.fillRect((r + t) * A, (e + t) * A, A, A);
      }
    }
  }
  return l.toDataURL('image/png');
};
