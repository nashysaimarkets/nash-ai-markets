/* One commercial calculation for measured, repair and materials-adjusted quotes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.SlateCommercial=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const round=n=>Math.round((n+Number.EPSILON*Math.max(1,Math.abs(n)))*100)/100;
  const MATERIAL_MARKUP_PCT=20;
  const materialKeys=new Set(['batten','membrane','nails','ridge','hip','zincRidge','zincHip','dryRidge','misc','extras','sarking','sarkingFixings','battenFixings','insulation']);
  function isMaterial(line){return !!line&&(materialKeys.has(line.key)||/^(covering:|clips:|material:|counterBatten:)/.test(line.key||''));}
  function materialBasis(lines){if(!Array.isArray(lines))throw Error('Invalid material cost schedule.');return round(lines.filter(isMaterial).reduce((n,l)=>{if(typeof l.cost!=='number'||!Number.isFinite(l.cost)||l.cost<0)throw Error('Invalid material purchase cost.');return n+l.cost;},0));}
  function calculate(directCost,settings={},materialCost=0){
    const read=(key,fallback)=>Object.hasOwn(settings,key)?settings[key]:fallback;
    const overhead=read('overheadMarkupPct',read('overheadPct',0)),cont=read('contingencyPct',0),vatPct=read('vatPct',0),profitPct=read('profitPct',0),profitMode=read('profitMode','markup');
    const values=[directCost,materialCost,overhead,cont,vatPct,profitPct];
    if(values.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0)||directCost>1e9||overhead>100||cont>100||vatPct>100||profitPct>100||!['markup','margin'].includes(profitMode)||profitMode==='margin'&&profitPct>=100)throw Error('Review commercial percentages: margin must be below 100%; all amounts must be finite and non-negative.');
    const direct=round(directCost),materialPurchaseCost=round(materialCost);
    if(materialPurchaseCost>direct)throw Error('Material cost cannot exceed the direct job cost.');
    const materialsMarkup=round(materialPurchaseCost*MATERIAL_MARKUP_PCT/100),materialsSell=round(materialPurchaseCost+materialsMarkup),markup=round(direct*overhead/100),contingency=round(direct*cont/100),costBase=round(direct+markup+contingency);
    const generalSubtotal=profitMode==='margin'?round(costBase/(1-profitPct/100)):round(costBase+round(costBase*profitPct/100));
    const profit=round(generalSubtotal-costBase),subtotal=round(generalSubtotal+materialsMarkup),vat=round(subtotal*vatPct/100),total=round(subtotal+vat);
    if(!Number.isFinite(total)||total>1e9)throw Error('Quote total is outside the supported range.');
    return {pricingVersion:2,directCost:direct,materialPurchaseCost,materialsMarkupPct:MATERIAL_MARKUP_PCT,materialsMarkup,materialsSell,markup,overhead:markup,contingency,costBase,profit,profitMode,profitPct,subtotal,vat,total};
  }
  return Object.freeze({calculate,round,isMaterial,materialBasis,MATERIAL_MARKUP_PCT});
});
