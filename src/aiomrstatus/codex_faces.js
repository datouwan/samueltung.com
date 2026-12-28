// Original, decorative portraits. One symbol per identity, shared across roles and history.
const ink="#193343";
const specs=[
 ["Lead","#88dece","#ffc590",ink,"#155668",
 "M11 32Q5 11 23 9Q33 0 48 11Q59 14 53 35L48 24Q36 24 28 16Q25 23 16 24L14 34Z",
 '<path d="M15 14Q22 5 35 9" stroke="#fff" opacity=".45" stroke-width="3" fill="none"/><path d="M20 54L32 57L44 54V63L32 59L20 63Z" fill="#ffca64"/><path d="M49 4v12M43 10h12" stroke="#fff" stroke-width="2.5"/>'],
 ["Pauli","#ffda87","#edaa77","#53352e","#1b615d",
 "M12 33Q5 26 12 19Q8 10 22 10Q28 0 36 8Q48 3 49 15Q59 17 51 33L47 22Q41 25 32 18Q27 24 17 22L15 33Z", glasses(true)],
 ["Hegel","#a7c8ef","#e6a270","#f5eee2","#3c456a",
 "M12 39Q3 33 9 25Q3 18 16 14Q21 2 33 10Q51 5 54 21Q60 33 51 39L46 22Q38 14 20 20L16 36Z",
 '<path fill="#9d4c3b" d="M21 54L32 57L43 54L40 64H24Z"/>'],
 ["Lagrange","#fbb9a6","#ad694c","#392a36","#7a3954",
 "M11 40Q2 26 11 17Q13 8 24 9Q34 -1 43 10Q55 11 56 29L51 44L48 28Q38 25 29 14Q26 23 16 26L14 40Z",
 '<path d="M11 22Q13 8 28 8Q46 6 53 21" stroke="#ffc16a" stroke-width="4" fill="none"/><g fill="#ffde80"><circle cx="12" cy="40" r="3"/><circle cx="52" cy="40" r="3"/></g>'],
 ["Ohm","#b6e5d0","#f2b384","#78412d","#315268",
 "M11 33Q6 13 17 12L13 7L24 9L26 3L33 9Q56 2 52 33L47 20Q32 26 19 19L14 32Z", glasses(false)],
 ["Avicenna","#b5dce9","#bd764b","#342936","#1d696b",
 "M11 31Q2 10 27 6Q55 1 55 22L50 32L48 23L15 23Z",
 '<path d="M9 21Q14 0 36 6Q54 7 55 21L51 25Q32 18 12 26Z" fill="#ffedc9"/><path d="M12 22Q27 13 48 11" stroke="#dfba87" stroke-width="3" fill="none"/><path d="M15 34Q32 49 49 34Q47 54 32 56Q17 53 15 34" fill="#342936"/><path d="M28 44Q32 47 36 44" stroke="#f6bd8b" stroke-width="2" fill="none"/>'],
 ["Volta","#cfc1f5","#f6be92","#e9ecf4","#524568",
 "M12 35L5 25L10 22L6 10L17 12L21 3L30 10L40 2L44 10L56 8L52 19L59 21L51 35L47 21L39 24L32 16L17 22Z",
 '<path d="M26 52L32 57L38 52L34 64H30Z" fill="#ffb653"/>'],
 ["Averroes","#edd59d","#d38a62","#47333a","#835035",
 "M11 34Q4 5 32 6Q58 7 53 34L47 22L19 20Z",glasses(true)]
];
function glasses(round){
 return '<g stroke="#193343" fill="none" stroke-width="2.3"><rect x="15" y="26" width="14" height="12" rx="'+(round?6:3)+'"/><rect x="35" y="26" width="14" height="12" rx="'+(round?6:3)+'"/><path d="M29 31h6"/></g>';
}
export const faces='<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>'+specs.map(([name,bg,skin,hair,coat,shape,detail])=>
 `<symbol id="face-${name}" viewBox="0 0 64 64">
 <rect width="64" height="64" fill="${bg}"/>
 <path d="M6 68Q8 51 32 51Q56 51 58 68" fill="${coat}"/>
 <path d="M20 52L32 64L44 52" fill="#fff"/>
 <g fill="${skin}"><circle cx="15" cy="32" r="5"/><circle cx="49" cy="32" r="5"/><rect x="14" y="10" width="36" height="43" rx="18"/></g>
 <path d="${shape}" fill="${hair}"/>
 <g stroke="${ink}" stroke-linecap="round" fill="none"><path d="M23 31v2M41 31v2" stroke-width="3.6"/><path d="M27 42Q32 46 37 42" stroke-width="2.1"/></g>
 ${detail}</symbol>`).join("")+'</defs></svg>';
