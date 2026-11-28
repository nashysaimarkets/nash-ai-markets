import {calculators} from './calculators.mjs';
const form=document.querySelector('form');
const output=document.querySelector('output');
form.addEventListener('input',()=>{output.textContent='';});
form.addEventListener('submit',event=>{
  event.preventDefault();
  const values={};
  for(const field of form.elements){
    if(field.name)values[field.name]=field.type==='number'?field.valueAsNumber:field.value;
  }
  try {output.textContent=calculators[form.dataset.tool].run(values);}
  catch(error){output.textContent=error.message;}
});
