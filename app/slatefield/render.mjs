import { calculators } from '../../public/slatefield/assets/calculators.mjs';

const origin = 'https://www.nashaimarkets.com';
const base = '/slatefield';
const assets = base + '/assets';
const app = 'https://slatefield.nashaimarkets.com';
const entries = Object.entries(calculators);
export const calculatorRoutes = [origin + base, ...entries.map(([slug]) => origin + base + '/' + slug)];
const logo = '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="M4 21.4L16 8L28 21.4" stroke="#d4b17c" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 21V27M16 15V27M23 21V27" stroke="#d4b17c" stroke-width="2.1" stroke-linecap="round"/></svg>';
const descriptions = {
  'roof-area-and-pitch':'Find the slope area and pitch from three site measurements.',
  'slate-and-tile-quantity':'Allow for waste and round your order up to whole packs.',
  'mendip-batten-gauge':'Compare a measured gauge with the specified headlap.',
  'roofing-labour-duration':'Turn roofer person-hours into working hours and crew days.',
  'roofing-job-price':'See materials markup, labour, VAT and the customer total.'
};
function landing() {
  const links = entries.map(([slug,c]) => `<li><a href="${base}/${slug}">${c.title}</a><p>${descriptions[slug]}</p></li>`).join('');
  return `<section class="hero"><div><h1>Roof surveys and quotes for roofers</h1><p>Take roof photos or start from a drawing. Review the repairs, materials and labour, then prepare your customer’s quote in SLATEFIELD.</p><a class="button" href="${app}">Open SLATEFIELD</a></div><aside aria-label="Worked roofing example"><h2>A gable roof, measured</h2><dl><div><dt>Eaves length</dt><dd>10 m</dd></div><div><dt>Full span</dt><dd>8 m</dd></div><div><dt>Rise</dt><dd>3 m</dd></div></dl><p class="measure">100 m²</p><p>Both slopes, before openings</p><a href="${base}/roof-area-and-pitch">Calculate your roof area</a></aside></section><section class="tools"><h2>Free roofing calculators</h2><p>Use your own measurements and rates. No sign-in needed.</p><ul>${links}</ul></section>`;
}
function form(slug,c) {
  const controls=c.fields.map(([name,label,options])=>{
    const input=Array.isArray(options)
      ? `<select name="${name}" required><option value="">Choose</option>${options.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`
      : `<input type="number" name="${name}" min="${options.min}" max="${options.max}" step="${options.step}" required>`;
    return `<label>${label}${input}</label>`;
  }).join('');
  return `<article><a href="${base}">All roofing calculators</a><h1>${c.title}</h1><p>${c.description}</p><form data-tool="${slug}">${controls}<button>Calculate</button></form><output aria-live="polite"></output>${c.source||''}<noscript>Enable JavaScript to calculate.</noscript><footer><h2>Build a roofing quote</h2><p>Bring your job photos, quantities and labour into one customer quote.</p><a class="button" href="${app}">Open SLATEFIELD</a></footer></article>${c.core?`<script src="${assets}/${c.core}.js"></script>`:''}<script type="module" src="${assets}/form.mjs"></script>`;
}
export function roofingPage(request, slug='') {
  if(slug && !Object.hasOwn(calculators,slug))return new Response('Page not found',{status:404});
  const c=calculators[slug];
  const title=(c?c.title:'Roofing survey app and free roofing calculators')+' | SLATEFIELD';
  const description=c?c.description:'Estimate roof area, slate and tile quantities, labour and job prices with free UK roofing calculators. Open SLATEFIELD to turn a roof survey into a customer quote.';
  const url=origin+base+(slug?'/'+slug:'');
  const html=`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><link rel="stylesheet" href="${assets}/style.css"></head><body><header><div><a class="brand" href="${base}">${logo} SLATEFIELD</a><a href="/">NASH AI Markets</a></div></header><main>${c?form(slug,c):landing()}</main></body></html>`;
  const headers={'content-type':'text/html; charset=utf-8'};
  if(new URL(request.url).origin!==origin)headers['X-Robots-Tag']='noindex, follow';
  return new Response(html,{headers});
}
