/* Explicit, source-reviewed drawing measurements. No image dimensions are inferred. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.SlatePlanTakeoff=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const round=(n,d=6)=>Math.round((n+Number.EPSILON*Math.max(1,Math.abs(n)))*10**d)/10**d;
  const number=v=>v===null||v===undefined||String(v).trim()===''?null:(Number.isFinite(Number(v))?Number(v):null);
  const text=v=>typeof v==='string'?v.trim():'';
  const bad=errors=>({ok:false,status:'HOLD',errors});
  const metres=(v,unit)=>{const n=number(v);return n===null?null:n*(unit==='ft'?.3048:1);};

  function geometry(input={}){
    const x=input,errors=[];
    if(!['gable','hip','mono'].includes(x.shape))errors.push('Choose a gable, equal-pitch hip or single-slope roof.');
    if(!['m','ft'].includes(x.unit))errors.push('Select metres or feet for the written dimensions.');
    const length=metres(x.length,x.unit),span=metres(x.span,x.unit),rise=metres(x.rise,x.unit),slope=metres(x.slope,x.unit),pitch=number(x.pitch);
    if(length===null||span===null||length<=0||span<=0||length>500||span>500)errors.push('Enter the written eaves length and full span, both positive and at most 500 m.');
    if(errors.length)return bad(errors);
    const projectedArea=length*span,half=x.shape==='mono'?span:span/2,candidates=[];
    if(rise!==null){if(rise<0||rise>500)errors.push('Roof rise is outside the supported range.');else candidates.push({source:'rise',slope:Math.hypot(half,rise),pitch:Math.atan2(rise,half)*180/Math.PI});}
    if(slope!==null){if(slope<half||slope>500)errors.push('The measured slope cannot be shorter than its horizontal run.');else candidates.push({source:'slope',slope,pitch:Math.acos(half/slope)*180/Math.PI});}
    if(pitch!==null){if(pitch<0||pitch>=85)errors.push('Written pitch must be at least 0° and below 85°.');else candidates.push({source:'pitch',slope:half/Math.cos(pitch*Math.PI/180),pitch});}
    if(!candidates.length)return {...bad(['Add a written pitch, roof rise or measured slope length. Projected area alone cannot establish the roof surface.']),projectedArea,surfaceArea:null};
    if(candidates.some(c=>Math.abs(c.slope-candidates[0].slope)>.001||Math.abs(c.pitch-candidates[0].pitch)>.01))errors.push('The supplied rise, slope and pitch conflict. Resolve the drawing before calculating quantities.');
    if(x.shape==='hip'&&length<span)errors.push('For this equal-pitch hip model, eaves length must be at least the full span.');
    if(errors.length)return {...bad(errors),projectedArea,surfaceArea:null};
    const sl=candidates[0].slope,p=candidates[0].pitch,r=Math.sqrt(Math.max(0,sl*sl-half*half));
    let faces,ridge,eaves,verges,hips;
    if(x.shape==='mono'){
      faces=[{name:'Single slope',projectedArea,surfaceArea:length*sl}];
      ridge=0;eaves=length;verges=sl*2;hips=0;
    }else if(x.shape==='gable'){
      faces=[{name:'Front slope',projectedArea:projectedArea/2,surfaceArea:length*sl},{name:'Rear slope',projectedArea:projectedArea/2,surfaceArea:length*sl}];
      ridge=length;eaves=length*2;verges=sl*4;hips=0;
    }else{
      ridge=length-span;eaves=(length+span)*2;verges=0;hips=4*Math.hypot(half,half,r);
      faces=[{name:'Front trapezoid',projectedArea:(length+ridge)*half/2,surfaceArea:(length+ridge)*sl/2},{name:'Rear trapezoid',projectedArea:(length+ridge)*half/2,surfaceArea:(length+ridge)*sl/2},{name:'Left hip',projectedArea:span*half/2,surfaceArea:span*sl/2},{name:'Right hip',projectedArea:span*half/2,surfaceArea:span*sl/2}];
    }
    return {ok:true,status:'CALCULATED',errors:[],shape:x.shape,length,span,rise:r,slope:sl,pitch:p,projectedArea,surfaceArea:faces.reduce((n,f)=>n+f.surfaceArea,0),ridge,eaves,verges,hips,faces,highEdge:x.shape==='mono'?length:0,assumptions:[x.shape==='mono'?'Single slope across the full horizontal span. High-edge flashing is separate from eaves and ridge.':'Centred ridge and equal opposing pitches.','Dimensions include the roof overhangs; no extra overhang is added.','Openings and dormers require separate recorded deductions.']};
  }

  function covering({grossArea,pitch,openings=[],unitsPerSqm,wastePct,packSize}={}){
    const gross=number(grossArea),coverage=number(unitsPerSqm),waste=number(wastePct),pack=number(packSize),errors=[];
    if(gross===null||gross<=0||gross>30000)errors.push('A valid gross roof surface is required.');
    if(coverage===null||coverage<=0||coverage>1000)errors.push('Enter the exact product coverage in pieces per m².');
    if(waste===null||waste<0||waste>80)errors.push('Enter the chosen waste allowance, 0–80%.');
    if(pack===null||!Number.isSafeInteger(pack)||pack<1||pack>100000)errors.push('Enter a whole supplier pack size. Use 1 for individually sold pieces.');
    if(!Array.isArray(openings)||openings.length>100)return bad(['Opening list is invalid.']);
    let deduction=0,perimeter=0;
    for(const o of openings){
      const w=number(o.width),h=number(o.height),count=number(o.count??1);
      if(w===null||h===null||w<=0||h<=0||count===null||!Number.isSafeInteger(count)||count<1||count>100||!['roof','plan'].includes(o.basis)){errors.push('Each opening needs positive dimensions, a whole count and its measurement plane.');continue;}
      let roofHeight=h;
      if(o.basis==='plan'){
        const p=number(pitch);if(p===null||p<0||p>=85){errors.push('Projected openings need a verified pitch.');continue;}
        roofHeight=h/Math.cos(p*Math.PI/180);
      }
      deduction+=w*roofHeight*count;perimeter+=2*(w+roofHeight)*count;
    }
    if(gross!==null&&deduction>=gross)errors.push('Openings must be smaller than the gross surface.');
    if(errors.length)return bad(errors);
    const net=gross-deduction,base=net*coverage,withWaste=base*(1+waste/100),required=Math.ceil(withWaste-1e-9),packs=Math.ceil(required/pack),purchase=packs*pack;
    return {ok:true,errors:[],grossArea:gross,openingArea:deduction,netArea:net,openingPerimeter:perimeter,baseUnits:base,unitsWithWaste:withWaste,requiredUnits:required,packSize:pack,packs,purchaseUnits:purchase,surplusUnits:purchase-required,deductionPolicy:'Covering only. Underlay, battens and flashings retain their own measured quantities.'};
  }

  function eaves({runMm,widthM,firstSpacings,maxGaugeMm,sourceRef,turnerLengths=[]}={}){
    const run=number(runMm),width=number(widthM),gauge=number(maxGaugeMm),errors=[];
    if(run===null||run<=0||run>500000||width===null||width<=0||width>500||gauge===null||gauge<=0||gauge>1000)errors.push('Enter a measured first-to-last batten run, roof width and approved maximum gauge.');
    if(!text(sourceRef))errors.push('Record the manufacturer or roofer setting-out detail reference.');
    if(!Array.isArray(firstSpacings)||firstSpacings.length!==4||firstSpacings.some(v=>number(v)===null||Number(v)<=0||Number(v)>gauge))errors.push('Provide all four eaves spacings, each positive and no greater than the approved gauge.');
    if(errors.length)return bad(errors);
    const first=firstSpacings.map(Number),used=first.reduce((n,v)=>n+v,0);
    if(used>run)return bad(['The four eaves spacings exceed the measured batten run.']);
    const remaining=run-used,extra=remaining?Math.ceil(remaining/gauge-1e-9):0,fieldGauge=extra?remaining/extra:0;
    const spacings=[...first,...Array(extra).fill(fieldGauge)],positions=[0];
    for(const spacing of spacings)positions.push(positions.at(-1)+spacing);
    const cutLengthsKnown=Array.isArray(turnerLengths)&&turnerLengths.length===4&&turnerLengths.every(v=>number(v)!==null&&Number(v)>0&&Number(v)<=2000);
    return {ok:true,errors:[],sourceRef:text(sourceRef),spacings,positions,intervals:spacings.length,battenLines:positions.length,battenLm:positions.length*width,remainingRunMm:remaining,fieldGaugeMm:fieldGauge,turnerLengths:cutLengthsKnown?turnerLengths.map(Number):null,cutScheduleStatus:cutLengthsKnown?'SUPPLIED DIMENSIONS — VERIFY FIXINGS':'INCOMPLETE — supply three turner lengths and the fourth transition length',datum:'Both endpoints are actual batten lines. No cutting lengths are inferred from spacings.'};
  }

  function selectRevision(records,selectedId){
    if(!Array.isArray(records)||!records.length||records.length>60)return bad(['Add drawing source records.']);
    const ids=new Set();
    for(const r of records){if(!r||!text(r.id)||ids.has(r.id)||!text(r.projectId)||!text(r.roofId)||!text(r.revision)||!text(r.sourceRef))return bad(['Each source needs a unique ID, project, roof, revision and page reference.']);ids.add(r.id);}
    const selected=records.find(r=>r.id===selectedId);if(!selected)return bad(['Select the applicable revision explicitly.']);
    for(const r of records){if(r.supersedes){const older=records.find(o=>o.id===r.supersedes);if(!older||older.projectId!==r.projectId||older.roofId!==r.roofId)return bad(['A superseded drawing must belong to the same project and roof.']);}}
    if(records.some(r=>r.supersedes===selected.id))return bad(['This revision is superseded. Select its replacement.']);
    const seen=new Set();let cursor=selected;
    while(cursor){if(seen.has(cursor.id))return bad(['Drawing revision links contain a cycle.']);seen.add(cursor.id);cursor=records.find(r=>r.id===cursor.supersedes);}
    return {ok:true,errors:[],selected,related:records.filter(r=>r.projectId===selected.projectId&&r.roofId===selected.roofId),note:'Alternative drawings and unrelated projects are never summed.'};
  }
  return Object.freeze({number,metres,geometry,covering,eaves,selectRevision,round});
});
