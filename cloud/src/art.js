// Original vector artwork, generated once when the Worker loads.
const paths = {
 copilot:"M10 3l2.6 7.4L20 13l-7.4 2.6L10 23l-2.6-7.4L0 13l7.4-2.6L10 3ZM19 1v6m-3-3h6",
 activity:"M2 12h5l3-9 4 18 3-9h5",
 games:"M8 6h8q4 0 5 7l1 4q0 5-6-1H8q-6 6-6 1l1-4q1-7 5-7ZM6 11h4m-2-2v4m7-1h.2m2-2h.2",
 media:"M3 3h18v18H3zM3 17l5-5 4 4 4-6 5 6M8 8h.1",
 links:"M9 15l6-6m-4-2 2-2a4.3 4.3 0 0 1 6 6l-2 2m-4 4-2 2a4.3 4.3 0 0 1-6-6l2-2",
 rotator:"M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5",
 schedule:"M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2",
 profiles:"M3 4h7v7H3zm11 0h7v7h-7zM3 15h7v6H3zm14-1v8m-4-4h8",
 place:"M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
 backup:"M5 18a5 5 0 0 1 0-10 7 7 0 0 1 14 1 4.5 4.5 0 0 1 0 9M12 12v10m-4-4 4 4 4-4",
 spotify:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 7.5c2.7-1 5.6-.8 8 .7M8.3 13.4c2.2-.8 4.5-.6 6.5.6M8.6 16c1.7-.6 3.5-.5 5 .4",
 listening:"M3 16v-4a9 9 0 1 1 18 0v4M3 13h4v7H3zm14 0h4v7h-4z",
 watching:"M2 5h20v13H2zM9 21h6",
 streaming:"M8 8a6 6 0 0 0 0 8m8 0a6 6 0 0 0 0-8M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14M12 11a1 1 0 1 0 .01 0",
 competing:"M7 3h10v6a5 5 0 1 1-10 0zM7 5H3q0 7 5 6m9-6h4q0 7-5 6m-4 3v6m-4 1h8",
 eye:"M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
 code:"M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18",
 play:"M6 4l13 8-13 8z",
 timer:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
 menu:"M3 6h18M3 12h18M3 18h18",
};
export const icons = Object.fromEntries(Object.entries(paths).map(([id,d])=>[id,
  `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`]));

// Xyz RPC logo: lavender cat face (owner-supplied artwork, traced to
// clean SVG shapes) on the dark tile. Same artwork as assets/logo.svg,
// /logo.svg, /favicon.svg and every header/avatar mascot.
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Xyz RPC logo"><title>Xyz RPC</title><rect width="64" height="64" rx="14" fill="#100f20"/><g transform="translate(7 10) scale(1.25)"><path fill="#c4b6ff" d="M5.5 6Q5 4 7.5 5L13 9Q20 7.5 27 9L32.5 5Q35 4 34.5 6L35 18Q35 31 20 31Q5 31 5 18Z"/><ellipse cx="12" cy="18.5" rx="1.3" ry="2.3" fill="#22183c"/><ellipse cx="28" cy="18.5" rx="1.3" ry="2.3" fill="#22183c"/><path stroke="#22183c" fill="none" stroke-width="1.7" stroke-linecap="round" d="M17.8 22Q19 23.8 20 22.4Q21 23.8 22.2 22"/><path stroke="#f2a0c4" stroke-width="2.2" stroke-linecap="round" d="M7.5 22.5h3m19 0h3"/></g></svg>`;
export const logo = LOGO_SVG;

export const mascot = `<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#c4b6ff" d="M5.5 6Q5 4 7.5 5L13 9Q20 7.5 27 9L32.5 5Q35 4 34.5 6L35 18Q35 31 20 31Q5 31 5 18Z"/><ellipse cx="12" cy="18.5" rx="1.3" ry="2.3" fill="#22183c"/><ellipse cx="28" cy="18.5" rx="1.3" ry="2.3" fill="#22183c"/><path stroke="#22183c" fill="none" stroke-width="1.7" stroke-linecap="round" d="M17.8 22Q19 23.8 20 22.4Q21 23.8 22.2 22"/><path stroke="#f2a0c4" stroke-width="2.2" stroke-linecap="round" d="M7.5 22.5h3m19 0h3"/></svg>`;

function landscape(){
  let seed=83;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const stars=Array.from({length:240},(_,i)=>{
    const x=Math.round(rand()*1440),y=Math.round(rand()*480);
    return i%14 ? `<circle cx="${x}" cy="${y}" r="${i%3?0.9:1.6}" opacity="${(rand()*.75+.2).toFixed(2)}"/>`
      : `<path d="M${x} ${y}l2 7 6 1-6 1-2 7-2-7-6-1 6-1Z"/>`;
  }).join("");
  const ridge=(level,depth,color,trees)=>{
    let path="",pines="";
    for(let x=0;x<=1440;x+=8){
      const y=Math.round(level+depth*(Math.sin(x*.009+level)+.34*Math.cos(x*.026)+.15*Math.sin(x*.056))+rand()*10);
      path+=x+","+y+" ";
      if(trees){
        const h=Math.round((rand()*.8+.25)*trees*(.4+Math.abs(x-720)/720));
        pines+=`<use href="#fir" transform="translate(${x} ${y+6}) scale(${h/100})"/>`;
      }
    }
    return `<g fill="${color}"><polygon points="0,700 ${path}1440,700"/>${pines}</g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 700" preserveAspectRatio="none">
  <defs>
    <radialGradient id="sky" cx=".69" cy=".83" r=".79"><stop stop-color="#ffb996"/><stop offset=".18" stop-color="#cf7bc5"/><stop offset=".38" stop-color="#7550c1"/><stop offset=".68" stop-color="#302567"/><stop offset="1" stop-color="#100f21"/></radialGradient>
    <linearGradient id="orb" x2=".5" y2="1"><stop stop-color="#fff4da"/><stop offset="1" stop-color="#fc8db6"/></linearGradient>
    <path id="fir" d="M0-100l8 31-4-2 10 22-6-2 11 23-7-3L23 0h-46l11-31-7 3 11-23-6 2 10-22-4 2Z"/>
  </defs>
  <rect width="1440" height="700" fill="url(#sky)"/>
  <g fill="#fff1fe">${stars}</g>
  <g transform="translate(1290 118) rotate(-25)">
    <circle r="88" fill="#ffc6da" opacity=".08"/><circle r="73" fill="#ffc6da" opacity=".12"/>
    <circle r="62" fill="url(#orb)"/>
    <path fill="#fff0e2" d="M-61-11C-225 13 225 13 61-11C264 24-264 24-61-11"/>
    <path d="M-76-12C-218 20 218 20 76-12" fill="none" stroke="#ffd4fd" stroke-width="2"/>
  </g>
  <path d="M720 135l128-62-124 64Zm-155 300 83-35-81 37ZM990 86l88-35-86 37Z" fill="#ffe6ff" opacity=".85"/>
  ${ridge(503,55,"#7245a3",0)}${ridge(551,42,"#493186",0)}
  ${ridge(598,36,"#2b2156",48)}${ridge(659,37,"#100f20",134)}
  </svg>`;
}
export const sky="data:image/svg+xml,"+encodeURIComponent(landscape());
