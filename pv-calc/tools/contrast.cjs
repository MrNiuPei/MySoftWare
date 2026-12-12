const lum = c => { const a = c.map(v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; };
const rgb = h => { const n = h.replace('#',''); return [parseInt(n.slice(0,2),16), parseInt(n.slice(2,4),16), parseInt(n.slice(4,6),16)]; };
const cr = (f,b) => { const L1 = lum(rgb(f)), L2 = lum(rgb(b)); return +(((Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05))).toFixed(2); };
const bgs = ['#FFFFFF','#EDF1F3','#F4F6F7'];
const cands = ['#9A5B00','#8A5200','#7A4A00','#B54708','#9A4000','#0A7C99','#1A7F37','#0969DA','#8E4468','#0072B2','#5F6E75','#47565C'];
cands.forEach(c => console.log(c, bgs.map(b => b + ':' + cr(c,b)).join('  ')));
const dk = ['#F2C14E','#56B4E9','#CC79A7','#E08A3C','#3FB950','#7C8D95'];
['#141B1E','#1B2429','#0E1416'].forEach(b => console.log('DARK', b, dk.map(c => c + ':' + cr(c,b)).join('  ')));
