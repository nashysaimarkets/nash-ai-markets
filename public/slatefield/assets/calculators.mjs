const range=(min,max,step='any')=>({min,max,step});
const metric=range(0.001,500);
const amount=range(0,10000000,'0.01');
const show=n=>n.toLocaleString('en-GB',{maximumFractionDigits:3});
const money=n=>n.toLocaleString('en-GB',{style:'currency',currency:'GBP'});

export const calculators={
  'roof-area-and-pitch':{
    title:'Roof area and pitch',core:'plan_takeoff',
    description:'Measure a rectangular roof including overhangs. For a gable, use the full span and a centred ridge. Area includes all slopes, before openings.',
    fields:[['shape','Roof shape',[['gable','Equal-pitch gable'],['mono','Single slope']]],
      ['length','Eaves length (m)',metric],['span','Full horizontal span (m)',metric],['rise','Vertical rise (m)',metric]],
    run(x){
      const r=globalThis.SlatePlanTakeoff.geometry({...x,unit:'m'});
      if(!r.ok)throw Error(r.errors[0]);
      if(r.pitch>=85)throw Error('This calculator covers roof pitches below 85°.');
      return `Roof area ${show(r.surfaceArea)} m² · Pitch ${show(r.pitch)}° · Slope length ${show(r.slope)} m`;
    }
  },
  'slate-and-tile-quantity':{
    title:'Slate and tile quantity',core:'plan_takeoff',
    description:'Use the net slope area and the manufacturer’s covering rate for your exact product and headlap. Enter 1 for loose units.',
    fields:[['grossArea','Net covering area (m²)',range(0.001,30000)],['unitsPerSqm','Slates or tiles per m²',range(0.001,1000)],
      ['wastePct','Waste allowance (%)',range(0,80)],['packSize','Units per pack',range(1,100000,1)]],
    run(x){
      const r=globalThis.SlatePlanTakeoff.covering(x);
      if(!r.ok)throw Error(r.errors[0]);
      return `${show(r.requiredUnits)} units including waste · ${show(r.packs)} whole packs · ${show(r.purchaseUnits)} units to purchase`;
    }
  },
  'mendip-batten-gauge':{
    title:'Marley Mendip batten gauge and headlap',
    description:'Check a measured gauge on a standard 420 mm Marley Mendip. Select the minimum headlap already specified for your roof. Mendip 12.5 has separate guidance.',
    source:'<p><a href="https://www.marley.co.uk/-/media/Files/Product-data-sheets/Mendip_Concrete-Interlocking-Tile.ashx">Marley Mendip product data sheet</a></p>',
    fields:[['specified','Specified minimum headlap',[['75','75 mm'],['100','100 mm']]],
      ['gauge','Measured batten gauge (mm)',range(1,420)]],
    run({specified,gauge}){
      const headlap=420-gauge,maximum=420-specified;
      return `Measured headlap ${show(headlap)} mm · Maximum gauge for this headlap specification ${maximum} mm. ${gauge>maximum?'Gauge exceeds the specified maximum.':'Check minimum gauge, pitch, exposure and fixing against the site specification.'}`;
    }
  },
  'roofing-labour-duration':{
    title:'Roofing labour duration',
    description:'Enter total skilled roofer person-hours, including setup and cleanup. Assume the whole crew can work together for the hours entered.',
    fields:[['hours','Estimated roofer person-hours',range(0.01,100000)],['crew','Number of skilled roofers',range(1,100,1)],['day','Net working hours per roofer per day',range(0.01,24)]],
    run({hours,crew,day}){return `${show(hours/crew)} elapsed working hours · ${show(hours/crew/day)} crew working days`;}
  },
  'roofing-job-price':{
    title:'Roofing job price',core:'commercial_totals',
    description:'Use costs excluding VAT. Materials carry a 20% markup once. Enter labour at your selling rate and include your other charges. Enter the VAT rate for this job.',
    fields:[['materials','Material purchase cost (£)',amount],['labour','Labour charge (£)',amount],['other','Other charges (£)',amount],['vatPct','VAT rate (%)',range(0,100,'0.01')]],
    run({materials,labour,other,vatPct}){
      const r=globalThis.SlateCommercial.calculate(materials+labour+other,{vatPct},materials);
      return `Materials at selling price ${money(r.materialsSell)} · Excluding VAT ${money(r.subtotal)} · VAT ${money(r.vat)} · Total ${money(r.total)}`;
    }
  }
};
