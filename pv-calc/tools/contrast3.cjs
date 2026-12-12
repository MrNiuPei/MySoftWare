const lum = c => { const a = c.map(v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; };
const rgb = h => { const n = h.replace('#',''); return [parseInt(n.slice(0,2),16), parseInt(n.slice(2,4),16), parseInt(n.slice(4,6),16)]; };
const cr = (f,b) => +(((Math.max(lum(rgb(f)),lum(rgb(b)))+0.05)/(Math.min(lum(rgb(f)),lum(rgb(b)))+0.05))).toFixed(2);
['#16702F','#12652A','#0F7A35','#009E73','#0E6E68','#3A6EA5'].forEach(c => console.log(c, ['FFFFFF','EDF1F3','E1E7EA'].map(b => b + ':' + cr(c,'#'+b)).join('  ')));
