// SPDX-License-Identifier: MPL-2.0
// 実際の Plus Editor に今出ている画面（メニュー・引出し・入力欄など）を、位置・色・文字のままSVGへ写す。
/** ページの中で動かす。clip は写す範囲、marks は赤い枠で囲む四角。ステージはVMの値から描く。 */
export async function screen({clip,marks=[]}){
 const NS='http://www.w3.org/2000/svg',round=n=>Math.round(n*10)/10,skipped=[];
 const el=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))if(v!==''&&v!=null)e.setAttribute(k,typeof v==='number'?round(v):v);return e};
 const clear=c=>!c||c==='transparent'||/rgba\(.*, 0\)$/.test(c)||/\/ 0\)$/.test(c);
 const hit=r=>r.right>clip.x&&r.left<clip.x+clip.width&&r.bottom>clip.y&&r.top<clip.y+clip.height;
 const files=new Map();
 const read=async src=>{if(!files.has(src))files.set(src,await (async()=>{
  const m=src.match(/^data:image\/svg\+xml[^,]*?(;base64)?,(.*)$/s);
  if(m)return m[1]?new TextDecoder().decode(Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))):decodeURIComponent(m[2]);
  if(/\.svg([?#]|$)/.test(src)||src.startsWith('blob:')){const r=await fetch(src).catch(()=>null);const t=r?.ok?await r.text():'';return t.includes('<svg')?t:null}
  return null})());return files.get(src)};
 const DROP=new Set(['script','style','foreignobject','title','desc','metadata','defs','filter','mask','clippath','pattern','lineargradient','radialgradient','animate','animatetransform']);
 const PROPS=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-dasharray','font-family','font-size','font-weight','opacity','dominant-baseline','text-anchor','fill-rule'];
 /** グラデーションは最初の色、模様は無地にする（url() は会話の図で使えない）。 */
 const flat=(v,node)=>{const id=v.match(/url\("?[^#]*#([^")]+)"?\)/)?.[1],stop=id&&node.ownerDocument.getElementById(id)?.querySelector('stop');
  return stop?stop.getAttribute('stop-color')||stop.style.stopColor||'#9aa7b8':node.classList?.contains('blocklyMainBackground')?'#f9f9f9':'none'};
 /** 画像にかかった明るさ・白黒の効果を、色へ反映する。 */
 const dye=(e,filter)=>{const k=+(filter.match(/brightness\(([\d.]+)\)/)?.[1]??1),gray=/grayscale\(1\)/.test(filter);if(k===1&&!gray)return e;
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.canvas.width=c.canvas.height=1;
  for(const n of [e,...e.querySelectorAll('*')])for(const a of ['fill','stroke']){const v=n.getAttribute(a);if(!v||v==='none')continue;c.fillStyle='#000';c.fillStyle=v;c.fillRect(0,0,1,1);let [r,g,b]=c.getImageData(0,0,1,1).data;if(gray)r=g=b=.2126*r+.7152*g+.0722*b;n.setAttribute(a,`rgb(${[r,g,b].map(x=>Math.min(255,Math.round(x*k))).join(',')})`)}
  return e};
 /** SVGの部品を写す。live は画面に出ているもの（計算後の色を使う）。 */
 async function copy(node,live,inherited={}){
  if(node.nodeType===3)return document.createTextNode(node.textContent.replace(/\u00a0/g,' '));
  if(node.nodeType!==1||DROP.has(node.localName.toLowerCase()))return null;
  const style=live?getComputedStyle(node):null;
  if(style&&(style.display==='none'||style.visibility==='hidden'))return null;
  if(node.localName==='image'){
   const t=await read(new URL(node.getAttribute('href')??node.getAttribute('xlink:href')??'',location.href).href);
   if(!t){skipped.push('image');return null}
   const inner=await picture(t,0,0,0,0);for(const n of ['x','y','width','height'])if(node.getAttribute(n))inner.setAttribute(n,node.getAttribute(n));
   if(!node.getAttribute('transform'))return inner;const g=el('g',{transform:node.getAttribute('transform')});g.append(inner);return g;
  }
  const e=el(node.localName);
  for(const a of node.attributes){const n=a.localName.toLowerCase(),v=a.value;
   if(!live&&(n==='fill'||n==='stroke')&&/url\(/.test(v)){e.setAttribute(n,flat(v,node));continue}
   if(['class','style','id','filter','src','mask','clip-path','href'].includes(n)||/^(on|data-|aria-)/.test(n)||/url\(|@import/i.test(v)||a.prefix==='xmlns'||n==='xmlns'||/^(inkscape|sodipodi|sketch|serif|xml|vectornator|bx)$/.test(a.prefix??''))continue;
   e.setAttribute(a.localName,v)}
  if(!live)for(const m of (node.getAttribute('style')??'').matchAll(/([a-z-]+)\s*:\s*([^;]+)/g))if(PROPS.includes(m[1]))e.setAttribute(m[1],/url\(/.test(m[2])?flat(m[2],node):m[2].trim());
  const own={};
  if(style){
   for(const p of PROPS){const v=style.getPropertyValue(p);own[p]=v;if(v&&/url\(/.test(v)){if(p==='fill'||p==='stroke')e.setAttribute(p,flat(v,node))}else if(v&&inherited[p]!==v)e.setAttribute(p,v)}
   // The hat uses the independent CSS scale property around the connection notch.
   // Preserve that scale and any local Blockly translation without scaling the body.
   const scaled=style.scale!=='none'&&node.parentElement?.matches('[data-tw-plus-placement="hat"]');
   if(scaled||(style.transform!=='none'&&!node.getAttribute('transform'))){
    const m=scaled?node.parentElement.getScreenCTM().inverse().multiply(node.getScreenCTM()):new DOMMatrix(style.transform);
    e.setAttribute('transform',`matrix(${[m.a,m.b,m.c,m.d,m.e,m.f].map(n=>Math.round(n*1000)/1000).join(' ')})`);
   }
  }
  for(const c of node.childNodes){const k=await copy(c,live,own);if(k)e.append(k)}
  if(live&&node.localName==='path'&&style.markerEnd!=='none'&&node.getTotalLength()){ // 線の先の矢印。
   const L=node.getTotalLength(),a=node.getPointAtLength(L),b=node.getPointAtLength(Math.max(0,L-4)),all=el('g');
   all.append(e,el('path',{d:'M0 0 L-9 -5 L-9 5 z',fill:style.stroke,'fill-opacity':style.strokeOpacity,transform:`translate(${round(a.x)} ${round(a.y)}) rotate(${Math.round(Math.atan2(a.y-b.y,a.x-b.x)*180/Math.PI)})`}));return all}
  if(live&&(/blocklyStackGlow/.test(node.getAttribute('filter')??'')||/tw-script-contour/.test(style.filter))){ // 選んだスクリプトの青い枠。
   const all=el('g');for(const [color,width] of [['#1a5fff',11],['#ffffff',5]]){const line=e.cloneNode(true);for(const t of line.querySelectorAll('text,image,svg'))t.remove();for(const n of line.querySelectorAll('path,rect')){n.setAttribute('stroke',color);n.setAttribute('stroke-width',width);n.setAttribute('stroke-linejoin','round')}all.append(line)}
   all.append(e);return all}
  return e;
 }
 /** 画像の中の <style> の指定を、部品ごとの style に移す。 */
 const styled=root=>{for(const st of root.querySelectorAll('style'))for(const m of st.textContent.matchAll(/([^{}]+)\{([^}]*)\}/g))try{for(const n of root.querySelectorAll(m[1].trim()))n.setAttribute('style',m[2]+';'+(n.getAttribute('style')??''))}catch{}return root};
 async function picture(source,x,y,w,h){
  const root=styled(new DOMParser().parseFromString(source,'image/svg+xml').documentElement),e=await copy(root,false);
  for(const n of ['x','y','width','height'])e.removeAttribute(n);
  for(const [k,v] of Object.entries({x,y,width:w,height:h}))e.setAttribute(k,round(v));
  if(!root.getAttribute('viewBox')&&root.getAttribute('width'))e.setAttribute('viewBox',`0 0 ${parseFloat(root.getAttribute('width'))} ${parseFloat(root.getAttribute('height'))}`);
  return e;
 }
 const word=(out,s,r,style)=>{
  if(!s.trim())return;const size=parseFloat(style.fontSize);
  const t=el('text',{x:r.left,y:r.top+r.height/2+size*.36,'font-family':'sans-serif','font-size':size,'font-weight':+style.fontWeight>=600?'bold':'',fill:style.color,textLength:r.width,lengthAdjust:'spacingAndGlyphs'});
  t.textContent=s.trimEnd();out.append(t);
 };
 function texts(node,out,style){
  const s=node.textContent,range=document.createRange();let line=null;
  const flush=()=>{if(line)word(out,line.s,{left:line.l,top:line.t,width:line.r-line.l,height:line.h},style);line=null};
  for(let i=0;i<s.length;i++){range.setStart(node,i);range.setEnd(node,i+1);const r=range.getClientRects()[0];if(!r||!r.width)continue;
   if(line&&Math.abs(r.top-line.t)>3)flush();
   if(!line){if(!s[i].trim())continue;line={s:'',l:r.left,t:r.top,h:r.height,r:r.right}}
   line.s+=s[i];if(s[i].trim())line.r=Math.max(line.r,r.right)}
  flush();
 }
 /** 1色で型抜きした印（mask-image）を、その色の絵として描く。 */
 const stencil=async(style,x,y,w,h)=>{const m=(style.maskImage||'').match(/^url\("?(.*?)"?\)$/s);if(!m||clear(style.backgroundColor))return null;const t=await read(m[1].replace(/\\"/g,'"'));if(!t)return null;
  const e=await picture(t,x,y,w,h);for(const n of [e,...e.querySelectorAll('*')])for(const a of ['fill','stroke'])if(n.getAttribute(a)&&n.getAttribute(a)!=='none')n.setAttribute(a,style.backgroundColor);if(!e.getAttribute('fill'))e.setAttribute('fill',style.backgroundColor);return e};
 /** ::before・::after の飾り（型抜きの絵、短い文字、線、三角の矢印）。 */
 const badge=async(node,r,style,out)=>{for(const which of ['::before','::after']){
  const s=getComputedStyle(node,which);if(s.content==='none'||s.content==='normal'||s.display==='none'||s.visibility==='hidden')continue;
  const w=parseFloat(s.width)||0,h=parseFloat(s.height)||0,b=['Top','Right','Bottom','Left'].map(k=>s['border'+k+'Style']==='none'?0:parseFloat(s['border'+k+'Width'])),color=k=>s['border'+['Top','Right','Bottom','Left'][k]+'Color'],W=w+b[1]+b[3],H=h+b[0]+b[2],abs=s.position==='absolute';
  const inner=(parseFloat(style.borderLeftWidth)||0)+(parseFloat(style.paddingLeft)||0),edge=(parseFloat(style.borderRightWidth)||0)+(parseFloat(style.paddingRight)||0);
  const text=s.content.match(/^"(.+)"$/)?.[1],size=parseFloat(s.fontSize);
  let x=abs?r.left+(parseFloat(s.left)||0):which==='::before'||W>r.width*.8?r.left+inner:r.right-edge-(text?size*.8:W),y=abs?r.top+(parseFloat(s.top)||0):r.top+(r.height-H)/2;
  const move=/^matrix/.test(s.transform)?new DOMMatrix(s.transform):null;if(move){x+=move.e;y+=move.f}
  if(text){if(text.length<3)word(out,text,{left:x,top:abs?y:r.top,width:size*.8,height:abs?H||size:r.height},s);continue}
  if(w&&h){const e=await stencil(s,x,y,w,h);if(e){out.append(e);continue}}
  const lit=b.map((n,k)=>n&&!clear(color(k)));
  if(!w&&!h&&lit.filter(Boolean).length===1&&b.filter(Boolean).length>1){const k=lit.indexOf(true),q=[[[0,0],[W,0],[W/2,H]],[[W,0],[W,H],[0,H/2]],[[0,H],[W,H],[W/2,0]],[[0,0],[0,H],[W,H/2]]][k];out.append(el('path',{d:q.map(([a,c],i)=>(i?'L':'M')+round(x+a)+' '+round(y+c)).join(' ')+' z',fill:color(k)}));continue}
  const cut=s.clipPath.match(/^polygon\((.*)\)$/);
  if(cut&&w&&h&&!clear(s.backgroundColor)){const n=(v,m)=>v.includes('%')?parseFloat(v)/100*m:parseFloat(v);out.append(el('path',{d:cut[1].split(',').map((q,i)=>{const [a,c]=q.trim().split(/\s+/);return (i?'L':'M')+round(x+n(a,w))+' '+round(y+n(c,h))}).join(' ')+' z',fill:s.backgroundColor}));continue}
  const turn=move?Math.round(Math.atan2(move.b,move.a)*180/Math.PI):0,g=turn?el('g',{transform:`rotate(${turn} ${round(x+W/2)} ${round(y+H/2)})`}):out;
  if(w&&h&&!clear(s.backgroundColor))g.append(el('rect',{x,y,width:W,height:H,rx:Math.min(parseFloat(s.borderTopLeftRadius)||0,W/2,H/2)||'',fill:s.backgroundColor}));
  for(const [k,q] of [[0,[x,y,W,b[0]]],[1,[x+W-b[1],y,b[1],H]],[2,[x,y+H-b[2],W,b[2]]],[3,[x,y,b[3],H]]])if(lit[k]&&q[2]&&q[3])g.append(el('rect',{x:q[0],y:q[1],width:q[2],height:q[3],fill:color(k)}));
  if(g!==out&&g.childNodes.length)out.append(g)}};
 const modal=[];
 async function paint(node,out,ctx,late=false){
  if(node.nodeType===3){const st=getComputedStyle(node.parentElement);if(st.visibility!=='hidden')texts(node,out,st);return}
  if(node.nodeType!==1)return;
  if(node.localName==='dialog'&&node.matches(':modal')){modal.push(node);return}
  const style=getComputedStyle(node);
  if(!late&&ctx.set.has(node))return;
  if(late&&own(node,style)){await context(node,out,style);return}
  await body(node,out,ctx,style);
 }
 // CSSの重なり順：位置を指定した部品は、いちばん近い重なりのまとまりの中で、z-index の順（同じなら文書の順）に描く。
 const flex=node=>node.parentElement&&/flex|grid/.test(getComputedStyle(node.parentElement).display);
 const own=(node,s)=>(s.position!=='static'||flex(node))&&!isNaN(parseInt(s.zIndex))||/fixed|sticky/.test(s.position)||+s.opacity<1||s.transform!=='none'||s.isolation==='isolate';
 function collect(root,node,list){
  for(const c of node.children){
   if(c instanceof SVGElement)continue;const s=getComputedStyle(c);if(s.display==='none'||c.localName==='dialog'&&c.matches(':modal'))continue;
   const o=own(c,s);
   if(o||s.position!=='static'){
    const clips=[];if(s.position!=='fixed')for(let p=c.parentElement;p&&p!==root;p=p.parentElement){const ps=getComputedStyle(p);if((ps.overflowX!=='visible'||ps.overflowY!=='visible')&&!(s.position==='absolute'&&c.offsetParent&&!p.contains(c.offsetParent)))clips.push(p.getBoundingClientRect());if(ps.position==='fixed')break}
    list.push({node:c,z:parseInt(s.zIndex)||0,clips,i:list.length})}
   if(!o)collect(root,c,list)}
  return list;
 }
 async function context(root,out,style){
  const list=collect(root,root,[]).sort((a,b)=>a.z-b.z||a.i-b.i),ctx={set:new Set(list.map(x=>x.node))},g=el('g');out.append(g);
  await body(root,g,ctx,style);
  for(const x of list){let into=g;for(const r of x.clips.reverse()){if(!r.width||!r.height){into=null;break}const e=el('svg',{x:r.left,y:r.top,width:r.width,height:r.height,viewBox:`${round(r.left)} ${round(r.top)} ${round(r.width)} ${round(r.height)}`});into.append(e);into=e}
   if(into)await paint(x.node,into,ctx,true)}
 }
 async function body(node,out,ctx,style){
  if((!node.checkVisibility()&&style.display!=='contents')||style.display==='none'||+style.opacity===0||['SCRIPT','STYLE','NOSCRIPT','TEMPLATE'].includes(node.tagName))return;
  const r=node.getBoundingClientRect(),shown=style.visibility!=='hidden'&&r.width>0&&r.height>0&&hit(r);
  if(+style.opacity<1){const g=el('g',{opacity:+style.opacity});out.append(g);out=g}
  if(shown&&!(node instanceof SVGElement)){
   const corners=['TopLeft','TopRight','BottomRight','BottomLeft'].map(c=>Math.min(parseFloat(style['border'+c+'Radius'])||0,r.width/2,r.height/2)),radius=corners.every(c=>c===corners[0])?corners[0]:0;
   const box=(i,attrs)=>{const x=r.left+i,y=r.top+i,w=Math.max(0,r.width-2*i),h=Math.max(0,r.height-2*i);if(corners.every(c=>c===corners[0]))return el('rect',{x,y,width:w,height:h,rx:radius||'',...attrs});const [a,b,c,d]=corners.map(round);
    return el('path',{d:`M${round(x+a)} ${round(y)} H${round(x+w-b)} q${b} 0 ${b} ${b} V${round(y+h-c)} q0 ${c} ${-c} ${c} H${round(x+d)} q${-d} 0 ${-d} ${-d} V${round(y+a)} q0 ${-a} ${a} ${-a} z`,...attrs})};
   const b=['Top','Right','Bottom','Left'].map(s=>style['border'+s+'Style']==='none'||clear(style['border'+s+'Color'])?0:parseFloat(style['border'+s+'Width']));
   const same=b.every(x=>x===b[0]),bg=clear(style.backgroundColor)?'none':style.backgroundColor;
   const cut=await stencil(style,r.left,r.top,r.width,r.height);
   const spin=/^matrix\(/.test(style.transform)&&node.tagName!=='IMG'&&!node.childNodes.length?Math.round(Math.atan2(new DOMMatrix(style.transform).b,new DOMMatrix(style.transform).a)*180/Math.PI):0;
   if(cut){out.append(cut);return}
   const shape=style.clipPath.match(/^polygon\((.*)\)$/);
   if(shape&&bg!=='none'){const at=(v,n)=>v.includes('%')?parseFloat(v)/100*n:parseFloat(v);out.append(el('path',{d:shape[1].split(',').map((q,i)=>{const [a,c]=q.trim().split(/\s+/);return (i?'L':'M')+round(r.left+at(a,r.width))+' '+round(r.top+at(c,r.height))}).join(' ')+' z',fill:bg}));return}
   if(spin){ // 45度回した四角の角で描いた矢印など。
    const w=node.offsetWidth,h=node.offsetHeight,x=r.left+(r.width-w)/2,y=r.top+(r.height-h)/2,g=el('g',{transform:`rotate(${spin} ${round(x+w/2)} ${round(y+h/2)})`});
    if(bg!=='none')g.append(el('rect',{x,y,width:w,height:h,fill:bg}));
    for(const [i,q] of [[0,[x,y,w,b[0]]],[1,[x+w-b[1],y,b[1],h]],[2,[x,y+h-b[2],w,b[2]]],[3,[x,y,b[3],h]]])if(b[i])g.append(el('rect',{x:q[0],y:q[1],width:q[2],height:q[3],fill:style['border'+['Top','Right','Bottom','Left'][i]+'Color']}));
    out.append(g);return}
   if(style.boxShadow!=='none'&&!clear(style.boxShadow.match(/^rgba?\([^)]*\)/)?.[0])&&!/inset/.test(style.boxShadow)&&bg!=='none')out.append(el('rect',{x:r.left-2,y:r.top,width:r.width+4,height:r.height+3,rx:radius+2,fill:'#000000','fill-opacity':'0.12'}));
   if(bg!=='none'||(same&&b[0]))out.append(box(same?b[0]/2:0,{fill:bg,'stroke-dasharray':same&&b[0]&&style.borderTopStyle==='dashed'?'6 4':'',stroke:same&&b[0]?style.borderTopColor:'','stroke-width':same&&b[0]?b[0]:''}));
   if(!same)for(const [i,q] of [[0,[r.left,r.top,r.width,b[0]]],[1,[r.right-b[1],r.top,b[1],r.height]],[2,[r.left,r.bottom-b[2],r.width,b[2]]],[3,[r.left,r.top,b[3],r.height]]])if(b[i])out.append(el('rect',{x:q[0],y:q[1],width:q[2],height:q[3],fill:style['border'+['Top','Right','Bottom','Left'][i]+'Color']}));
   const across=style.backgroundImage.match(/^linear-gradient\((to left|to right|270deg|90deg), (.*)\)$/);
   if(across&&r.width>40){const c=document.createElement('canvas').getContext('2d'),n=24,stops=across[2].match(/(rgba?\([^)]*\)|#\w+)/g)??[],g=c.createLinearGradient(0,0,n,0),back=/left|270/.test(across[1]);c.canvas.width=n;stops.forEach((x,i)=>g.addColorStop(back?1-i/(stops.length-1):i/(stops.length-1),x));c.fillStyle=g;c.fillRect(0,0,n,1);for(let i=0;i<n;i++){const [R,G,B]=c.getImageData(i,0,1,1).data;out.append(el('rect',{x:r.left+i*r.width/n,y:r.top+1,width:r.width/n+.6,height:r.height-2,fill:`rgb(${R},${G},${B})`}))}}
   const image=style.backgroundImage.match(/^url\("?(.*?)"?\)/s);
   if(image){const t=await read(image[1].replace(/\\"/g,'"'));if(t){const k=Math.min(r.width,r.height,parseFloat(style.backgroundSize)||999);out.append(await picture(t,r.left+(r.width-k)/2,r.top+(r.height-k)/2,k,k))}}
  }
  if(shown&&!(node instanceof SVGElement))await badge(node,r,style,out);
  if(node.tagName==='IMG'){if(shown){
   if(/^matrix\(/.test(style.transform)){const m=new DOMMatrix(style.transform),turn=Math.round(Math.atan2(m.b,m.a)*180/Math.PI),t=turn&&await read(node.currentSrc||node.src);if(t){const w=node.offsetWidth,h=node.offsetHeight,x=r.left+(r.width-w)/2,y=r.top+(r.height-h)/2,g=el('g',{transform:`rotate(${turn} ${round(x+w/2)} ${round(y+h/2)})`});g.append(dye(await picture(t,x,y,w,h),style.filter));out.append(g);return}}
   const t=await read(node.currentSrc||node.src);if(t){const [a,b,c,d]=['Top','Right','Bottom','Left'].map(x=>parseFloat(style['padding'+x])+(parseFloat(style['border'+x+'Width'])||0));out.append(dye(await picture(t,r.left+d,r.top+a,r.width-b-d,r.height-a-c),style.filter))}else skipped.push('img '+(node.alt||node.src.slice(0,60)))}return}
  if(node.localName==='svg'){if(shown){const e=await copy(node,true);for(const n of ['x','y','width','height','transform'])e.removeAttribute(n);for(const [k,v] of Object.entries({x:r.left,y:r.top,width:r.width,height:r.height}))e.setAttribute(k,round(v));if(!node.getAttribute('viewBox'))e.setAttribute('viewBox',`0 0 ${round(r.width)} ${round(r.height)}`);out.append(e);for(const t of node.querySelectorAll('foreignObject textarea'))if(t.checkVisibility()&&t.value)await body(t,out,ctx,getComputedStyle(t))}return}
  if(node.tagName==='CANVAS'){
   if(shown&&node===window.vm?.runtime.renderer?.canvas){const {stageWidth:sw,stageHeight:sh}=vm.runtime,g=el('svg',{x:r.left,y:r.top,width:r.width,height:r.height,viewBox:`0 0 ${sw} ${sh}`});g.append(el('rect',{width:sw,height:sh,fill:'#ffffff'}));
    for(const t of vm.runtime.executableTargets.filter(t=>t.isStage||t.visible).sort((a,b)=>(b.isStage-a.isStage)||a.getLayerOrder()-b.getLayerOrder())){const skin=vm.runtime.renderer._allDrawables[t.drawableID]?.skin?.id,c=t.getCostumes().find(c=>c.skinId===skin)??t.getCostumes()[t.currentCostume];if(c.dataFormat!=='svg'){skipped.push('bitmap '+t.getName());continue}
     const k=t.isStage?1:t.size/100,turn=t.isStage||t.rotationStyle!=='all around'?0:t.direction-90,h=el('g',{transform:`translate(${round(sw/2+(t.x||0))},${round(sh/2-(t.y||0))}) rotate(${round(turn)}) scale(${k}) translate(${-c.rotationCenterX},${-c.rotationCenterY})`}),root=new DOMParser().parseFromString(c.asset.decodeText(),'image/svg+xml').documentElement;
     h.append(await copy(root,false));g.append(h)}
    out.append(g)}
   else if(shown&&/paper-canvas/.test(node.className)&&vm.editingTarget.isStage){ // 背景の編集画面。開いたときの倍率（縦540が収まる大きさ）で中央に描く。
    const k=r.height/540,w=480*k,h=360*k;out.append(await picture(vm.editingTarget.getCostumes()[vm.editingTarget.currentCostume].asset.decodeText(),r.left+(r.width-w)/2,r.top+(r.height-h)/2,w,h))}
   else if(shown)skipped.push('canvas')
   return}
  if(['INPUT','TEXTAREA'].includes(node.tagName)){
   if(shown&&['checkbox','radio'].includes(node.type)){if(style.appearance!=='none'){const c=r.width/2,round_=node.type==='radio';out.append(el('rect',{x:r.left+1,y:r.top+1,width:r.width-2,height:r.height-2,rx:round_?c:2,fill:node.checked?'#0b6fe8':'#ffffff',stroke:'#767676'}));if(node.checked&&round_)out.append(el('circle',{cx:r.left+c,cy:r.top+c,r:c*.45,fill:'#ffffff'}));else if(node.checked)out.append(el('path',{d:`M${round(r.left+r.width*.25)} ${round(r.top+r.height*.52)} l${round(r.width*.18)} ${round(r.height*.2)} l${round(r.width*.33)} ${round(-r.height*.42)}`,fill:'none',stroke:'#ffffff','stroke-width':2}))}return}
   const s=node.value||node.placeholder;if(shown&&s&&node.type!=='range'){const c=document.createElement('canvas').getContext('2d');c.font=style.font;const p=parseFloat(style.paddingLeft)+(parseFloat(style.borderLeftWidth)||0),lh=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.4,rows=s.split('\n');
     const free=r.width-p-parseFloat(style.paddingRight),one=node.tagName==='INPUT';
     rows.forEach((row,i)=>{while(c.measureText(row).width>free&&row.length>1)row=row.slice(0,-1);const w=c.measureText(row).width,x=style.textAlign==='center'?r.left+(r.width-w)/2:r.left+p;const y=one?r.top+r.height/2-lh/2:r.top+parseFloat(style.paddingTop)+i*lh;if(y+lh<=r.bottom+2)word(out,row,{left:x,top:y,width:w,height:lh},{fontSize:style.fontSize,fontWeight:style.fontWeight,color:node.value?style.color:'#8a93a3'})})}
   return}
  if(node.tagName==='SELECT'){if(shown)word(out,(node.selectedOptions[0]?.textContent??'')+' ▾',{left:r.left+8,top:r.top,width:Math.min(r.width-14,[...(node.selectedOptions[0]?.textContent??'')].length*parseFloat(style.fontSize)+16),height:r.height},style);return}
  // はみ出した中身は、入れ子のsvgで切り取る（clipPath は会話の図で使えない）。
  let into=out;
  if(style.overflowX!=='visible'||style.overflowY!=='visible'){if(!hit(r)||!r.width||!r.height){if(style.position!=='static')return;if(r.width&&r.height)return}else{const e=el('svg',{x:r.left,y:r.top,width:r.width,height:r.height,viewBox:`${round(r.left)} ${round(r.top)} ${round(r.width)} ${round(r.height)}`});out.append(e);into=e}}
  for(const c of node.childNodes)await paint(c,into,ctx);
  if(node.shadowRoot)for(const c of node.shadowRoot.childNodes)await paint(c,into,ctx);
 }
 const svg=el('svg',{width:clip.width,height:clip.height,viewBox:`${round(clip.x)} ${round(clip.y)} ${round(clip.width)} ${round(clip.height)}`});
 await context(document.body,svg,getComputedStyle(document.body));
 for(let i=0;i<modal.length;i++)await context(modal[i],svg,getComputedStyle(modal[i]));
 for(const m of marks)svg.append(el('rect',{x:m.x-3,y:m.y-3,width:m.width+6,height:m.height+6,rx:7,fill:'none',stroke:'#e5243b','stroke-width':4}));
 // 何も描いていない入れ物は外す。
 for(const e of [...svg.querySelectorAll('svg,g')].reverse())if(!e.childNodes.length)e.remove();
 return {svg:new XMLSerializer().serializeToString(svg),width:round(clip.width),height:round(clip.height),skipped};
}
