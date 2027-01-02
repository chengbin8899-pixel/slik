const form = document.querySelector("#brief-form");
const product = document.querySelector("#product");
const output = document.querySelector("#brief-output");
const status = document.querySelector("#brief-status");
const build = document.querySelector("#build-brief");
const copy = document.querySelector("#copy-brief");
const download = document.querySelector("#download-brief");
const email = document.querySelector("#email-brief");

const requestedProduct = new URLSearchParams(window.location.search).get("product");
if ([...product.options].some((option) => option.value === requestedProduct)) {
  product.value = requestedProduct;
}
const field = id => document.getElementById(id);
const fabricFields = field('fabric-fields');
function setUnits(){
 const mm = product.selectedOptions[0].dataset.weight;
 fabricFields.hidden = !mm;
 field('unit').textContent = mm ? 'Metres' : 'Pieces';
 field('weight').value = mm || '';
 fabricFields.querySelectorAll('input,select').forEach(el => el.disabled = !mm);
}

setUnits();
build.disabled = false;

const split = field('split'), total = field('quantity'), splitMessage = field('split-note');
const wa=field('send-wa'), direct=field('direct');
function validateSplit(){
  split.disabled=!fabricFields.hidden;
  field('splits').hidden=split.disabled;
  const nums=split.value.trim().split(/[,，+]/).map(s=>s.trim());
  let error='', message='Example: 25, 25, 25, 25 for four artworks. Enter quantities in artwork order.';
  if(!split.disabled && split.value.trim()){
    const sum=nums.reduce((v,x)=>v+Number(x),0);
    if(!nums.every(x=>/^[1-9][0-9]{0,7}$/.test(x)))error='Enter whole pieces separated by commas.';
    else if(total.value && Number(total.value)!==sum)error='Your split totals '+sum+' pieces. Check the estimated quantity.';
    else message=nums.length+' design or colour lines · '+sum+' pieces. Minimums require confirmation.';
  }
  split.setCustomValidity(error);
  splitMessage.textContent=error||message;
}
function invalidate(){
  validateSplit();
  for(const el of [wa,copy,download,email])el.disabled=true;
  if(direct)direct.hidden=true;
  if(output.value){output.value='';status.textContent='Generate again to include your changes.'}
}
form.addEventListener('input',invalidate);
form.addEventListener('change',invalidate);
validateSplit();
wa.addEventListener('click',()=>{
 const link=wa.dataset.href;
 if(!/^https:\/\/wa\.me\/\d+$/.test(link))return;
 const msg=encodeURIComponent(output.value);
 if(msg.length>1750){status.textContent='Copy your full brief, then paste it into WhatsApp.';window.open(link,'_blank','noopener');return}
 window.open(link+'?text='+msg,'_blank','noopener');
 status.textContent='Review the brief in WhatsApp and press Send there.';
});
if(direct)direct.addEventListener('click',async()=>{
   if(!field('reply').value.trim()){field('reply').focus();status.textContent='Add a reply email and generate your brief again, or include it in the online form.';return}
   const panel=field('online-panel');
   panel.open=true;
   panel.scrollIntoView({block:'start'});

 try{await navigator.clipboard.writeText(output.value);field('paste-info').textContent='Copied. Paste the brief below, including '+form.dataset.ref+', then press Submit.'}
 catch{output.select();status.textContent='Copy the selected text and paste it into the request form.'}
});

function generateBrief() {
  validateSplit(); if (!form.reportValidity()) return;
  const quantity = document.querySelector("#quantity").value;
  const market = document.querySelector("#market").value.trim();
  const notes = document.querySelector("#requirements").value.trim();
  if(!form.dataset.ref)form.dataset.ref='YT-'+Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
  output.value = [
    "Yantivelle Silk | Project brief", "Buyer reference: "+form.dataset.ref,
    "",
    "Product: " + product.selectedOptions[0].text,
    "Estimated quantity: " + (quantity || (!split.disabled && split.value.trim() ? split.value.split(/[,，+]/).reduce((n,x)=>n+Number(x),0) : "To be confirmed")),
    "Unit: " + field('unit').textContent,
    ...(fabricFields.hidden ? [] : ['weight','width','finish','shade','sample'].map((id,i) =>
      ['Momme','Usable width (cm)','Finish','Colour split','Sample'][i]+': '+(field(id).value||'To discuss'))),
    "Destination market: " + (market || "To be confirmed"),
    "",
    ...(!split.disabled && split.value.trim()?['Pieces by design/colour: '+split.value.trim()]:[]),
    ...Array.from(form.querySelectorAll('[data-spec]')).filter(el=>el.value.trim()).map(el=>el.dataset.spec+': '+el.value.trim()),
    'Priority: '+field('goal').value,
    'Arrival: '+(field('arrival').value||'Flexible'),
    'Packaging: '+field('pack').value,
    ...(field('reply').value?['Reply to: '+field('reply').value]:[]),
    'Please confirm the minimum per variation, sample and courier charges, credit terms, unit price, production time after approval and transit separately.',
    "Project requirements:",
    notes || "To be confirmed",
  ].join("\n");
  copy.disabled = false;
  download.disabled = false;
  email.disabled = false;
  wa.disabled=false; if(direct)direct.hidden=false; status.textContent = "Brief ready. Choose a channel to send it.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  generateBrief();
});
build.addEventListener("click", generateBrief);
form.addEventListener("input", () => {
  if (!output.value) return;
  copy.disabled = true;
  download.disabled = true;
  email.disabled = true;
  status.textContent = "Generate again to include your changes.";
});

copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    status.textContent = "Brief copied.";
  } catch {
    output.focus();
    output.select();
    status.textContent = "Text selected. Use your copy shortcut.";
  }
});

download.addEventListener("click", () => {
  const file = new Blob([output.value], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "Yantivelle-Silk-project-brief.txt";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = "Download started.";
});

email.addEventListener("click", () => {
  const subject = encodeURIComponent("Yantivelle Silk inquiry: " + product.selectedOptions[0].text);
  const body = encodeURIComponent(output.value.replace(/\n/g, "\r\n"));
  if(body.length+subject.length>1800){status.textContent="Long brief: copy the full text into an email to "+email.dataset.email;output.select();return;}
  window.location.href = "mailto:" + email.dataset.email + "?subject=" + subject + "&body=" + body;
});

;(()=>{const hints={"silk-square-scarf": "Sample review: From artwork to a finished scarf\nFocus: Custom silk scarves for corporate gifts\nPlease quote sample costs, lead time and minimum quantity per design.", "scarf-buying-guide": "Sample review: 65 cm vs 90 cm silk scarf for artwork\nFocus: Bespoke silk scarves for museums\nPlease quote sample costs, lead time and minimum quantity per design.", "65cm-printed-silk-square": "Sample review: Framing a 65 cm printed silk square\nHow much room does the border need?\nPlease quote sample costs, lead time and minimum quantity per design.", "90cm-double-sided-silk-scarf": "Sample review: Checking a two-sided design\nFocus: Double sided silk scarf printing\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-scarf-border-proof": "Sample review: Before you release the artwork\nFocus: Silk scarf artwork template\nPlease quote sample costs, lead time and minimum quantity per design.", "private-label": "Sample review: Planning a private label collection\nFocus: Private label silk accessories\nPlease quote sample costs, lead time and minimum quantity per design.", "skinny-silk-ribbon-scarf": "Sample review: Designing a skinny silk ribbon scarf\nWhat shows when tied?\nPlease quote sample costs, lead time and minimum quantity per design.", "53cm-silk-bandana": "Sample review: Try the fold before printing\nFocus: Custom silk bandanas\nPlease quote sample costs, lead time and minimum quantity per design.", "70cm-silk-satin-square": "Sample review: Working with a reflective surface\nWhere should the signature sit?\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-jacquard-square": "Sample review: Reading a woven motif\nHow does the design change in motion?\nPlease quote sample costs, lead time and minimum quantity per design.", "110cm-oversized-silk-square": "Sample review: Two ways to view a large print\nHow does the pattern fall over the shoulder?\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-sleep-mask": "Sample review: Choosing a mask for a retail or travel range\nFocus: Private label silk sleep masks\nPlease quote sample costs, lead time and minimum quantity per design.", "classic-silk-sleep-mask": "Sample review: A starting point for a custom silk sleep mask\nWhat should the wearer check?\nPlease quote sample costs, lead time and minimum quantity per design.", "adjustable-silk-eye-mask": "Sample review: Testing an adjustable silk eye mask\nWhere does the slider rest?\nPlease quote sample costs, lead time and minimum quantity per design.", "3d-contoured-silk-eye-mask": "Sample review: Checking the shape after packing\nDoes the contour recover?\nPlease quote sample costs, lead time and minimum quantity per design.", "wide-band-silk-wrap-sleep-mask": "Sample review: Compare the band at the temple\nWhat changes during side sleeping?\nPlease quote sample costs, lead time and minimum quantity per design.", "embroidered-silk-sleep-mask": "Sample review: Checking the stitched logo\nFocus: Custom embroidered silk sleep masks\nPlease quote sample costs, lead time and minimum quantity per design.", "custom-printed-silk-sleep-mask": "Sample review: Placing a print on a curved panel\nHow should I crop the design?\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-eye-mask-travel-pouch-set": "Sample review: Branded silk sleep masks for travel kits\nWill the mask fit the pouch?\nPlease quote sample costs, lead time and minimum quantity per design.", "sleep-mask-buying-guide": "Sample review: Adjustable vs fixed strap silk sleep mask\nFocus: Silk eye mask sample checklist\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-shawl": "Sample review: Choosing silk shawls and wraps\nHow do I order custom silk shawls wholesale?\nPlease quote sample costs, lead time and minimum quantity per design.", "shawl-buying-guide": "Sample review: Silk chiffon vs georgette shawl\nFocus: How to compare silk shawl samples\nPlease quote sample costs, lead time and minimum quantity per design.", "lightweight-silk-chiffon-shawl": "Sample review: Reviewing sheer fabric\nDoes the print remain visible?\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-satin-evening-wrap": "Sample review: Check the finish in evening light\nWhich side faces out?\nPlease quote sample costs, lead time and minimum quantity per design.", "printed-silk-georgette-shawl": "Sample review: Checking the repeat\nDoes the design meet at the ends?\nPlease quote sample costs, lead time and minimum quantity per design.", "ombre-silk-chiffon-wrap": "Sample review: Placing the colour transition\nWhere should the fade begin?\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-crepe-de-chine-long-scarf": "Sample review: Following the grain\nWill a stripe hang straight?\nPlease quote sample costs, lead time and minimum quantity per design.", "woven-silk-jacquard-stole": "Sample review: Private label silk stoles\nWhere should the label go?\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-fabrics": "Sample review: Comparing fabric quotes\nSilk fabric by the metre or by the yard?\nPlease quote sample costs, lead time and minimum quantity per design.", "19-momme-silk-charmeuse": "Sample review: Testing a satin face\nFocus: 19 momme silk charmeuse fabric\nPlease quote sample costs, lead time and minimum quantity per design.", "14-momme-silk-twill": "Sample review: Silk twill fabric for scarf printing\nWhat should a test print show?\nPlease quote sample costs, lead time and minimum quantity per design.", "16-momme-silk-crepe-de-chine": "Sample review: Comparing texture and movement\nHow much cloth should I sample?\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-pillowcase": "Sample review: Building a pillowcase range\nFocus: Private label silk pillowcases\nPlease quote sample costs, lead time and minimum quantity per design.", "silk-scrunchies": "Sample review: Planning a colour assortment\nFocus: Private label silk scrunchies\nPlease quote sample costs, lead time and minimum quantity per design.", "collection": "Sample review: Choosing your first sample\nFocus: Custom silk scarf printing\nPlease quote sample costs, lead time and minimum quantity per design."};const k=new URLSearchParams(location.search).get("check");if(Object.prototype.hasOwnProperty.call(hints,k)&&!field("requirements").value)field("requirements").value=hints[k]})();

const panel=field('online-panel');
panel.addEventListener('toggle',()=>{
 if(panel.open&&!field('rfq-frame').src)field('rfq-frame').src=field('rfq-frame').dataset.src;
});
field('quick-link').addEventListener('click',()=>panel.open=true);
const plan=new URLSearchParams(location.search).get('plan');
if(requestedProduct==='90cm-double-sided-silk-scarf'&&plan&&/^[1-9]\d{0,5}(,[1-9]\d{0,5}){0,15}$/.test(plan)){
 split.value=plan;total.value=plan.split(',').reduce((s,v)=>s+Number(v),0);validateSplit();
}

;(()=>{
 const host=field('style-details'),saved=new Map();
 const common=['quantity','split','pack','requirements','width','weight','finish','shade','sample','goal'];
 const scarf=[['Print direction','Single face','Double-sided','Woven design'],['Edge finish','Hand rolled','Machine finished'],['Artwork stage','Concept only','Artwork ready','Revised proof']];
 const mask=[['Colour route','Choose from available shades','Match a supplied colour','Print my artwork'],['Strap preference','Covered elastic','Adjustable','Wide wrap'],['Branding','Embroidery','Printed logo','Woven label','No logo']];
 const shawl=[['Design','Solid colour','Printed artwork','Gradient','Woven pattern'],['Finish','Rolled edge','Fringe','Other finish']];
 const pillow=[['Closure','Envelope','Concealed zip'],['Set format','Single case','Pair','Coordinated gift set']];
 const hair=[['Assortment','One shade','Mixed shades','Matching accessory set'],['Presentation unit','Single','Set of three','Other set size']];
 const fieldsFor=key=>key==='silk-pillowcase'?pillow:key==='silk-scrunchies'?hair:groups[key];
 const groups={};
 for(const [i,set] of [scarf,mask,shawl].entries())for(const o of product.querySelectorAll('optgroup')[i].children)groups[o.value]=set;
 const route={scarf:['silk-square-scarf','Finished sample'],mask:['silk-sleep-mask','Finished sample'],shawl:['silk-shawl','Finished sample'],cloth:['14-momme-silk-twill','Swatch card']};
 const from=new URLSearchParams(location.search).get('review');
 const initial=Object.hasOwn(route,from)&&route[from][0]===product.value?route[from]:null;
 let last;
 function render(){
  const key=product.value;
  if(last===key)return;
  if(last){
   const state={};
   for(const id of common)state[id]=field(id).value;
   for(const el of host.querySelectorAll('[data-spec]'))state[el.dataset.spec]=el.value;
   state.ref=form.dataset.ref;
   saved.set(last,state);
  }
  const prev=saved.get(key);
  if(last||prev){
   for(const id of common){
    const el=field(id);
    if(prev)el.value=prev[id];
    else if(el.tagName==='SELECT')el.selectedIndex=0;
    else el.value='';
   }
   delete form.dataset.ref;
   if(prev?.ref)form.dataset.ref=prev.ref;
  }
  const set=fieldsFor(key);
  host.replaceChildren();
  host.hidden=!set;
  if(set){
   const h=document.createElement('summary');h.textContent='Sample details · optional';host.append(h);
   const tip=document.createElement('p');tip.textContent='Choose what to request. Availability, minimums and charges need confirmation.';host.append(tip);
   const choices=[['Sample requested','Fabric swatch',...(set===scarf||set===shawl?['Print strike-off']:[]),'Finished sample','No sample yet'],...set];
   if(key==='ombre-silk-chiffon-wrap'||key==='silk-shawl')choices.push(['Fade direction','Along the length','Across the width','No gradient']);
   const ask=set===mask?'Colour reference and logo position':set===shawl?'Finished size and colour placement':set===scarf?'Size, fabric and colour reference':set===hair?'Band width and colours per set':'Case size and colour reference';
   choices.push([ask]);
   for(const [label,...options] of choices){
    const wrap=document.createElement('label');wrap.textContent=label;
    const el=document.createElement(options.length?'select':'input');el.dataset.spec=label;
    if(options.length){el.add(new Option('To discuss',''));for(const opt of options)el.add(new Option(opt,opt))}
    else el.maxLength=140;
    el.value=prev?.[label]||'';
    if(last===undefined&&initial&&label==='Sample requested')el.value=initial[1];
    wrap.append(el);host.append(wrap);
   }
   host.open=true;
  }
  if(last===undefined&&initial)field('goal').value='Sample and courier costs';
  if(last!==undefined)field('switch-note').textContent=prev?'Restored this style’s details. Check the quantity and unit.':'Check the unit. Each style keeps its own quantities and sample notes on this page.';
  last=key;
 }
 render();
 product.addEventListener('change',()=>{render();setUnits();if(saved.has(last))field('weight').value=saved.get(last).weight;invalidate()});
})();
