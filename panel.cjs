'use strict';
// Only the theme controls and our numeric preferences are accessed.
module.exports=function mountDragon(css,png){
 if(!document.body||!document.querySelector('[data-app-shell-frame],[data-app-shell-main-pane],[data-transcript-key]'))return 'wait';
 if(document.getElementById('lavender-ds-lite'))return 'ok';
 const key='lavender.ds-lite.prefs.2',defaults=[94,100,72,64,78,14,100,100,50,1],limits=[[20,100],[60,120],[35,100],[30,100],[35,100],[0,32],[100,220],[0,100],[0,100],[0,2]];
 let values=defaults.slice();
 try{const a=JSON.parse(localStorage.getItem(key)??localStorage.getItem("lavender.ds-lite.prefs.1"));if(Array.isArray(a)&&[6,10].includes(a.length)&&a.every((v,i)=>Number.isInteger(v)&&v>=limits[i][0]&&v<=limits[i][1]))values=a.concat(defaults.slice(a.length))}catch{}
 const host=document.createElement('div');host.id='lavender-ds-lite';
 host.style.cssText='all:initial!important;position:fixed!important;right:0!important;top:clamp(68px,26vh,270px)!important;z-index:2147483000!important;display:block!important;width:0!important;height:0!important;-webkit-app-region:no-drag!important';
 const root=host.attachShadow({mode:'open'});
 const ui=new CSSStyleSheet();ui.replaceSync(`
 *{box-sizing:border-box; -webkit-app-region:no-drag;font:var(--font-ui-size,14px) var(--font-sans,'Microsoft YaHei UI',sans-serif);color:var(--ds-ink)}
 button{cursor:pointer;border:0;border-radius:10px;background:#efe9fb;padding:9px 11px;font-weight:500}button:hover{background:#e1d5fd}
 :focus-visible{outline:2px solid #7146be;outline-offset:2px}
 #edge{position:absolute;right:0;top:0;background:#f6f2ff;color:#603eaa;box-shadow:0 2px 13px #34186832;border:1px solid #c9b7f5;border-right:none;border-radius:16px 0 0 16px;padding:10px 6px;font-size:20px;line-height:22px}
 #drawer{position:fixed;top:50%;transform:translateY(-50%);right:14px;width:min(344px,94vw);max-height:calc(100vh - 68px);overflow:auto;background:#fcfafffa;box-shadow:0 10px 45px #34225d33;border:1px solid #e0d7f4;border-radius:21px;padding:18px 20px}
 [hidden]{display:none!important}header,footer,label{display:flex;align-items:center;justify-content:space-between;gap:8px}
 header{font-size:calc(var(--font-ui-size,14px) + 4px);font-weight:700;margin-bottom:12px}header button{font-size:20px;padding:1px 9px;background:transparent}
 #art{height:102px;overflow:hidden;border-radius:13px;background-size:cover;background-position:80% 34%;margin-bottom:12px}
 output{color:#6642ac;font-variant-numeric:tabular-nums}
 input{width:100%;height:17px;accent-color:#8057ca;margin:5px 0 10px;cursor:pointer}
 small{display:block;font-size:max(12px,calc(var(--font-ui-size,14px) - 2px));color:#675d7e;line-height:1.6;margin:10px 0 0}
 footer button{flex:1}#restore{background:#6844af;color:white}#restore:hover{background:#553293}
 #art{height:64px}
 #modes{display:flex;background:#8466ba18;padding:3px;border-radius:16px;margin-bottom:12px}
 #modes button{flex:1;padding:7px 0;background:none;border-radius:14px;color:#594875}
 #modes [aria-pressed=true]{background:#ffffffdf;box-shadow:0 2px 7px #35204721;color:#5c349c;font-weight:600}
 #drawer:not(.native),#edge:not(.native){background:linear-gradient(135deg,#ffffffc9,#f4efffd4);backdrop-filter:blur(20px) saturate(130%);border-color:#ffffffa6}
 #drawer.liquid,#edge.liquid{background:linear-gradient(135deg,#ffffffcc,#efe8ffad 55%,#ffffffbf);box-shadow:inset 1px 1px 1px white,inset -1px -1px 2px #ffffffaa,0 12px 36px #39246333}
 input{margin:3px 0 7px}input:disabled{opacity:.42}
 .liquid input{appearance:none;background:linear-gradient(90deg,#9469d5 var(--fill),#9284b340 var(--fill)) center/100% 5px no-repeat}
 .liquid input::-webkit-slider-thumb{appearance:none;width:26px;height:17px;border-radius:12px;background:linear-gradient(#fff,#eee6ffde);border:1px solid white;box-shadow:0 1px 5px #391c7055,inset 0 -2px 3px #9673cf55}
 /* Inherit app tokens through the shadow host, without changing the app itself. */
 #drawer,#edge{--line:color-mix(in srgb,var(--ds-ink) 18%,transparent);--soft:color-mix(in srgb,var(--ds-ink) 8%,transparent);--focus:color-mix(in srgb,var(--ds-ink) 48%,var(--ds-accent));color:var(--ds-ink);background:var(--ds-material);border-color:var(--line)}
 #drawer:not(.native),#edge:not(.native){background:linear-gradient(145deg,rgb(from var(--ds-material) r g b / .94),rgb(from var(--ds-base) r g b / .84));border-color:var(--line)}
 #drawer.liquid,#edge.liquid{background:linear-gradient(135deg,rgb(from var(--ds-material) r g b / .91),rgb(from var(--ds-base) r g b / .76),rgb(from var(--ds-material) r g b / .88));box-shadow:inset 1px 1px 1px #fff6,inset -1px -1px 2px #fff3,0 12px 36px #170c3444}
 #drawer button,#modes{background:var(--soft);color:var(--ds-ink)}
 #drawer header button,#modes button{background:transparent}
 #drawer button:hover,#modes button:hover{background:var(--line)}
 #drawer #restore,#modes [aria-pressed=true]{background:color-mix(in srgb,var(--ds-base) 74%,var(--ds-accent));color:var(--ds-ink);box-shadow:inset 0 0 0 1px var(--ds-accent)}
 #drawer output{color:var(--focus)}small{color:var(--ds-ink)}
 input{accent-color:var(--ds-accent)}
 .liquid input{background:linear-gradient(90deg,var(--ds-accent) var(--fill),var(--line) var(--fill)) center/100% 5px no-repeat}
 :focus-visible{outline-color:var(--focus)}
 :host-context([data-contrast=high]) #drawer,:host-context([data-contrast=more]) #drawer{background:var(--ds-base)!important}
 @media(forced-colors:active){.liquid input{appearance:auto}#drawer,#edge{background:Canvas!important;color:CanvasText!important}}
 `);root.adoptedStyleSheets=[ui];
 function el(tag,parent,text,id){const n=document.createElement(tag);if(text)n.textContent=text;if(id)n.id=id;parent.append(n);return n}
 const edge=el('button',root,'✧','edge');edge.title='浅紫云境 · 调整主题';edge.setAttribute('aria-label','调整浅紫云境主题');
 const drawer=el('section',root,'','drawer');drawer.hidden=true;drawer.setAttribute('aria-label','壁纸与透明度');
 const header=el('header',drawer,'浅紫云境'),close=el('button',header,'×');close.title='收起';const move=el('button',header,'⇆');header.insertBefore(move,close);move.style.marginLeft='auto';move.title='切换到另一侧';move.onclick=()=>{let left=drawer.style.left==='14px';drawer.style.left=left?'auto':'14px';drawer.style.right=left?'14px':'auto'};
 const art=el('div',drawer,'','art');art.style.backgroundImage='url("'+png+'")';
 const modes=el('div',drawer,'','modes');
 const buttons=['原生壁纸','磨砂玻璃','液态玻璃'].map((t,i)=>{const btn=el('button',modes,t);btn.onclick=()=>{values[9]=i;render(true)};return btn});
 const rows=['壁纸浓度','壁纸亮度','聊天卡片不透明度','侧栏不透明度','输入框不透明度','模糊半径','壁纸缩放','水平位置','垂直位置'].map((name,i)=>{
  const lab=el('label',drawer,name),out=el('output',lab);lab.htmlFor='r'+i;
  const slider=el('input',drawer,'','r'+i);slider.type='range';slider.min=limits[i][0];slider.max=limits[i][1];slider.value=values[i];slider.oninput=()=>{values[i]=Number(slider.value);render(true)};return {slider,out}
 });
 const foot=el('footer',drawer),reset=el('button',foot,'默认参数'),off=el('button',foot,'恢复原界面','restore');
 const info=el('small',drawer,'调节即时生效 · 仅本机保存');
 el('small',drawer,'恢复外观后，仍需完全退出 GPT 才能关闭本机调试端口。');
 const main=new CSSStyleSheet(),settings=new CSSStyleSheet();
 const native=new CSSStyleSheet();
 main.replaceSync(css);
 native.replaceSync(css.split('/* Material layers */')[0]);
 const attr='data-lavender',html=document.documentElement,previous=html.getAttribute(attr);
 // A displacement texture bends only the rim. Never sample app content.
 function lens(parent,id){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),map=ctx.createImageData(128,128);
  const bend=x=>Math.round(128+115*Math.sign(64-x)*Math.max(0,1-Math.min(x,127-x)/9)**2);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++)map.data.set([bend(x),bend(y),128,255],4*(128*y+x));
  ctx.putImageData(map,0,0);
  function svg(tag,base,attrs){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);base.append(n);return n}
  const box=svg('svg',parent,{width:0,height:0,'aria-hidden':true,style:'position:fixed;pointer-events:none'});
  const filter=svg('filter',box,{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
  svg('feImage',filter,{href:c.toDataURL(),preserveAspectRatio:'none',result:'rim',width:'100%',height:'100%'});
  svg('feDisplacementMap',filter,{in:'SourceGraphic',in2:'rim',scale:13,xChannelSelector:'R',yChannelSelector:'G'});
  return box
 }
 let lensBox,localBox;
 function clearLens(){lensBox?.remove();localBox?.remove();lensBox=localBox=null}
 function detach(){document.adoptedStyleSheets=document.adoptedStyleSheets.filter(x=>![main,native,settings].includes(x))}
 
 function render(save){
  rows.forEach(({slider,out},i)=>{slider.value=values[i];out.textContent=values[i]+(i===5?' px':'%')});
  const [a,b,c,d,e,f,z,x,y,m]=values;
  const mode=['native','frost','liquid'][m];
  if(m===2&&!lensBox&&CSS.supports('backdrop-filter','url("#lavender-lens") blur(1px)')){
   try{lensBox=lens(document.body,'lavender-lens');localBox=lens(root,'lavender-local')}catch{clearLens()}
  }else if(m!==2)clearLens();
  html.setAttribute(attr,mode);
  buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===m)));
  rows.forEach(({slider},i)=>{slider.disabled=!m&&i>=2&&i<=5;slider.style.setProperty('--fill',100*(slider.value-slider.min)/(slider.max-slider.min)+'%')});
  for(const n of [drawer,edge]){
   n.className=mode;n.style.backdropFilter=m?(localBox?'url("#lavender-local") ':'')+'blur('+Math.max(12,f)+'px) saturate(135%)':'';
  }
  const pos=x+'% '+y+'%',ratio=artImage.naturalWidth/artImage.naturalHeight;
  const size=z>100&&ratio?'max('+z+'vw, '+(z*ratio)+'vh) auto':'cover';
  art.style.backgroundPosition=pos;art.style.backgroundSize=z>100?'max('+z+'%, '+(64*z/100*ratio||0)+'px) auto':'cover';
  const glass=(lensBox?'url("#lavender-lens") ':'')+'blur('+f+'px) saturate('+(m===2?136:112)+'%)';
  const sheet=m?main:native;
  if(!document.adoptedStyleSheets.includes(sheet)){detach();document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet,settings]}
 
  art.style.opacity=a/100;art.style.filter='brightness('+b/100+')';
  settings.replaceSync(':root{--ds-glass:'+glass+';--ds-position:'+pos+';--ds-size:'+size+';--ds-wall-alpha:'+a/100+'!important;--ds-bright:'+b/100+'!important;--ds-blur:'+f+'px!important;--ds-c:'+c/100+';--ds-d:'+d/100+';--ds-e:'+e/100+';--ds-u:'+Math.min(.95,(c+12)/100)+'}');
  if(save)try{localStorage.setItem(key,JSON.stringify(values));info.textContent='已保存到本机 · 调节即时生效'}catch{info.textContent='当前页面已生效，无法保存偏好'}
 }
 const toggle=open=>{drawer.hidden=!open;edge.hidden=open;(open?close:edge).focus({preventScroll:true})};
 edge.onclick=()=>toggle(true);close.onclick=()=>toggle(false);drawer.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();toggle(false)}};
 reset.onclick=()=>{values=defaults.slice();render(true)};
 off.onclick=()=>{artImage.onload=null;detach();clearLens();if(previous===null)html.removeAttribute(attr);else html.setAttribute(attr,previous);host.remove()};
 const artImage=new Image();artImage.onload=()=>render(false);artImage.src=png;
 document.body.append(host);render(false);return 'ok'
}



