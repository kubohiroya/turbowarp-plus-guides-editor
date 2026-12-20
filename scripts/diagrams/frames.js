// SPDX-License-Identifier: MPL-2.0
// Full frames mark the three captions, with smaller incremental updates in between.
const themes = [
    ['#6441ba','#b49aff','#ede8ff'], ['#006b75','#62d7ca','#d8f5ef'],
    ['#205da3','#79b7fc','#e1efff'], ['#ac452b','#ff9f76','#ffeddf']
];
const ink = '#233753', paper = '#ffffff', red = '#db4054', faint = '#dbe3f4';
const palette = [paper, ink, red, faint, '#f6f8ff', '#ffca56','#ffd480','#486182', ...themes.flat(), '#1a315e','#638e55','#f4bd39','#c9effa','#97cbee','#a6ce74','#7edaab','#548ccb','#ef8c58','#e6b6af','#fff4d3','#7c5247','#282e38','#424f60','#466e94','#9eaed7'];
for (const base of [ink,'#486182',red,...themes.map(t => t[0])]) {
    for (let i = 1; i < 21; i++) {
        palette.push('#' + base.slice(1).match(/../g).map(v => Math.round((parseInt(v,16)*i+255*(21-i))/21).toString(16).padStart(2,'0')).join(''));
    }
}
const colors = palette.map(x => parseInt(x.slice(1),16));
const table = new Uint8Array(32768).fill(255);
function indexed(rgba) {
    const data = new Uint8Array(rgba.length/4);
    for (let i=0, j=0; i<rgba.length; i+=4, j++) {
        const r=rgba[i], g=rgba[i+1], b=rgba[i+2], key=(r>>3)*1024+(g>>3)*32+(b>>3);
        if (table[key]===255) {
            let best=Infinity;
            for(let n=0;n<colors.length;n++){
                const c=colors[n];
                const dist=(r-(c>>16))**2+(g-((c>>8)&255))**2+(b-(c&255))**2;
                if(dist<best){best=dist;table[key]=n;}
            }
        }
        data[j]=table[key];
    }
    return data;
}
const colorMap = [...colors, ...Array(256-colors.length).fill(0)];
const canvas=document.createElement('canvas');
canvas.width=680;
canvas.height=364;
const ctx=canvas.getContext('2d',{willReadFrequently:true});
ctx.scale(2,2);
function box(x,y,w,h,r,fill,stroke,width=1) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
    if (fill) {ctx.fillStyle=fill;ctx.fill();}
    if (stroke) {ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}
}
function line(x,y,tx,ty,stroke,width=2) {
    ctx.beginPath(); ctx.moveTo(x,y);ctx.lineTo(tx,ty);
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function label(text,x,y,maxSize,width,color=ink,align='center') {
    let size=maxSize;
    do {
        ctx.font='700 '+size+'px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
        if(ctx.measureText(text).width<=width) break;
        size-=0.5;
    }while(size>=10);
    if (size<10) throw Error('Shorten label: '+text);
    ctx.textBaseline='middle'; ctx.textAlign=align;ctx.fillStyle=color;
    ctx.fillText(text,x,y);
}
function focus(x,y,w,h) {
    ctx.setLineDash([4,3]);box(x,y,w,h,9,null,red,1.6);ctx.setLineDash([]);
}
function arrow(x,y,progress,color) {
    const tip=x+14*progress;
    line(x,y,tip,y,color,2.2);
    line(tip-4,y-4,tip,y,color);line(tip-4,y+4,tip,y,color);
}
function draw({symbols,mode,captions,layout},step,t) {
    const [deep,accent,soft]=themes[mode];
    const pos=step===0 ? 0 : step-1+t;
    const active=i=>Math.max(0,1-Math.abs(pos-i));
    ctx.fillStyle='#f6f8ff';ctx.fillRect(0,0,340,182);
    ctx.fillStyle=faint;
    for(let x=7;x<340;x+=14) for(let y=7;y<140;y+=14)ctx.fillRect(x,y,1.2,1.2);
    ctx.lineCap='round';
    const icon = (i, x, y, size) => {
        const {name, text} = symbols[i];
        // In the exercises the number of stars is itself the observable result.
        if (/^stars[356]$/.test(name)) {
            const count = Number(name.at(-1));
            const pitch = 13;
            for (let n = 0; n < count; n++) {
                const scale = i === step ? Math.min(1, Math.max(.08, t * count - n)) : 1;
                illustrate(ctx, 'star', x + (n - (count - 1) / 2) * pitch, y, pitch * scale, accent);
            }
        } else if (name === 'key' && /^[A-Z]/.test(text)) {
            const wide = /^(Shift|Space|Ctrl)/.test(text);
            const w = wide ? 68 : size;
            box(x-w*.46,y-size*.43,w*.92,size*.88,6,accent,ink,2);
            box(x-w*.46,y-size*.43,w*.92,size*.74,6,paper,ink,2);
            label(wide ? text.split('＋')[0] : text[0],x,y-size*.06,Math.min(22,size*.55),w*.88);
        } else if (name === 'value' && /^[^0-9]*[0-9]+$/.test(text)) {
            box(x-size*.58,y-size*.32,size*1.16,size*.64,12,accent,ink,2);
            label(text.match(/[0-9]+$/)[0],x,y,19,size*.96);
        } else {
            illustrate(ctx,name,x,y,size,accent);
        }
    };
    const word=(i,x,y,width=80)=>label(symbols[i].text,x,y,14,width);
    if (layout) {
        scene(layout, step, t, deep, soft, symbols);
    } else if (mode===0) {
        // Follow a value or object as it moves between the three locations.
        for(const i of [0,1]) arrow(108+i*110,67,1,pos>i?deep:'#a6b1cc');
        symbols.forEach((symbol,i)=>{
            const x=60+i*110,f=active(i);
            box(x-44,19,88,96,12,i===step?soft:paper,faint);
            icon(i,x,56,39+10*f);
            word(i,x,96,82);
            box(x-12,9,24,16,8,i===step?deep:ink);
            label(String(i+1),x,17,11,20,paper);
        });
        focus(12+pos*110,5,96,115);
        if(t<1) box(55+pos*110,61,12,12,6,'#ffca56',ink);
    } else if (mode===1) {
        // A definition stays beside its changing example.
        box(10,10,320,117,12,paper,faint);
        box(18,18,95,101,9,soft);
        icon(0,65,57,53+5*t);
        word(0,65,101,88);
        label(captions[0].replace(/とは？$/,''),129,37,19,190,deep,'left');
        const term=captions[1];
        const cut=term.length>13 ? Math.ceil(term.length/2) : 0;
        label(cut?term.slice(0,cut):term,129,cut?63:70,14,192,ink,'left');
        if(cut)label(term.slice(cut),129,82,14,192,ink,'left');
        for (let i=0;i<3;i++)box(129+i*64,103,57,6,3,i<=pos?deep:soft);
        if(step===2) focus(15,15,101,107);
        else box(129,step?92:50,(step?180:94)*t,3,1.5,accent);
    } else if (mode===2) {
        // The cursor shows the order, not absolute positions of product controls.
        box(10,7,320,122,10,paper,'#a6b1cc');
        box(10,7,320,16,[10,10,0,0],ink);
        for(let i=0;i<3;i++)box(18+i*9,13,4,4,2,i===0?accent:paper);
        label('操作の順番',319,15,10,100,paper,'right');
        for(let i=0;i<3;i++) {
            const y=30+i*32;
            box(18,y,125,26,6,step===i?deep:soft);
            label(String(i+1),33,y+13,12,16,step===i?paper:deep);
            label(symbols[i].text,91,y+13,13,91,step===i?paper:ink);
        }
        box(153,29,167,93,7,'#f6f8ff');
        icon(step,236,66,53+5*t);
        word(step,236,107,154);
        focus(15,27+32*pos,131,32);
        illustrate(ctx,'cursor',142+10*Math.sin(t*Math.PI),53+32*pos,21,'#ffca56');
    } else {
        // Keep the question visible as the explanation unfolds.
        box(10,7,320,34,12,paper,faint);
        box(16,12,24,24,12,deep);
        label('Q',28,24,14,20,paper);
        label(captions[0],48,24,14,275,ink,'left');
        // Questions are not actions. Distinguish the cause from the answer.
        symbols.forEach((symbol,i)=>{
            const x=90+160*i;
            const selected=step===i+1;
            box(x-71,50,142,76,9,selected?soft:paper,faint);
            label(i?'答え・確認':'理由',x,63,12,128,deep);
            icon(i,x,85,selected?28+5*t:26);
            word(i,x,113,132);
        });
        if (!step) focus(8,5,324,38);
        else focus(16+(step-1)*160,47,148,82);
    }
    box(0,136,340,46,0,paper);
    line(0,136,340,136,faint,1);
    box(9,146,46,25,8,soft);
    label((step+1)+' / 3',32,159,13,40,deep);
    const caption=captions[step];
    if (caption.length<=20)label(caption,64,159,14,269,ink,'left');
    else {
        let at=Math.ceil(caption.length/2);
        for(const mark of ['、','。','を','で','に','は']) {
            const p=caption.indexOf(mark,at-5);
            if(p>0&&p<=at+4){at=p+1;break;}
        }
        label(caption.slice(0,at),64,150,13,269,ink,'left');
        label(caption.slice(at),64,168,13,269,ink,'left');
    }
    return indexed(ctx.getImageData(0,0,680,364).data);
}
function renderDiagram(item) {
    table.fill(255);
    const bytes=[], frames=[];
    const gif=new GifWriter(bytes,canvas.width,canvas.height,{loop:0,palette:colorMap});
    let previous;
    const samples=6;
    for(let step=0;step<3;step++){
        for(let i=step?1:samples;i<=samples;i++) {
            const key=i===samples;
            const pixels=draw(item,step,1-(1-i/samples)**2);
            const start=gif.getOutputBufferPosition();
            const delta=pixels.slice();
            if(!key) for(let p=0;p<delta.length;p++)if(delta[p]===previous[p])delta[p]=255;
            gif.addFrame(0,0,680,364,delta,{disposal:1,delay:key?(step?200:240):8,transparent:key?undefined:255});
            if(key) frames.push([start,gif.getOutputBufferPosition()]);
            previous=pixels;
        }
    }
    gif.end();
    let binary='';
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.slice(i,i+16384));
    return {gif:btoa(binary),frames};
}
