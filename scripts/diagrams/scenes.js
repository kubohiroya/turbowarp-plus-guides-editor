// SPDX-License-Identifier: MPL-2.0
// Persistent objects use stage coordinates. Only the edited property changes.
const actors = {};
function scene(kind, step, t, deep, soft, symbols) {
    const progress = step ? step - 1 + t : 0;
    const tag = (text, x, y, width, active = false) => {
        box(x-width/2,y-13,width,26,7,active?deep:paper,active?deep:faint);
        label(text,x,y,14,width-8,active?paper:ink);
    };
    const actor = (name,x,y,h) => ctx.drawImage(actors[name],x-h*.55,y-h/2,h*1.1,h);
    const star = (x,y,size=22) => illustrate(ctx,'star',x,y,size,deep);
    const title = text => label(text,170,17,15,307,deep);
    // A row is one observation. Keep the preceding observations for comparison.
    function rows(names, values, active=step) {
        names.forEach((name,i)=>{
            const y=41+i*34;
            label(name,63,y,14,105);
            tag(values[i],222,y,196,i===active);
        });
    }
    function table(headers, values) {
        headers.forEach((name,i)=>label(name,62+i*108,18,14,104,deep));
        values.forEach((row,i)=>row.forEach((v,j)=>tag(v,62+j*108,44+i*33,99,i===step)));
    }
    function sky(night) {
        box(8,6,324,122,12,night?'#1a315e':'#c9effa');
        illustrate(ctx,night?'moon':'sun',43,34,35,deep);
        if (night) star(276,29);
        tag(night?'Night':'Day',109,30,72);
    }
    switch(kind) {
    case 'remix':
    case 'count':
    case 'spacing': {
        const spacing=kind==='spacing', remix=kind==='remix';
        const a=spacing?6:5, b=remix?3:6;
        title(spacing?'個数は6個のまま':'間隔は60のまま');
        for (let i=0;i<2;i++) {
            const y=52+48*i, gap=i&&spacing?25:30;
            const n=i?b:a;
            tag((remix?['G','H'][i]:['前','後'][i])+'  '+n+'個',50,y,73,i===(step?1:0));
            for(let j=0;j<n;j++) star(110+gap*j,y,23);
            label(String(gap*2),304,y,14,36);
        }
        if (step===1) focus(remix?186:spacing?220:246,remix?34:82,remix?60:spacing?34:28,36);
        if (step===2) focus(285,32,38,88);
        break;
    }
    case 'fetch':
        title(['fetch の前','fetch で履歴を取得','手元のファイルはそのまま'][step]);
        rows(['GitHub','取得済み','手元の作品'],['B',step?'B':'A','A']);
        if (step===1) arrow(99,75,t,deep);
        break;
    case 'shared':
    case 'scope': {
        const local = kind==='scope' && step===2;
        title(local?'残り時間は星ごとに持つ':'グローバル変数は一つを共有');
        for (let i=0;i<2;i++) {
            const x=64+212*i;
            line(x,60,170,60,deep,3);
            star(x,60,42);
            if(local) tag(i?'残り 4秒':'残り 2秒',x,106,106,true);
        }
        tag('得点　1',170,60,104,!local);
        if(!local && step) tag('どちらから読んでも 1',170,106,208,step===2);
        break;
    }
    case 'editable':
        title(['作り替えたい！','ブロックを編集するには？','編集用の SB3 を渡す'][step]);
        for (let i=0;i<2;i++) {
            const y=52+i*49;
            tag(i?'遊ぶだけ':'作り替える',79,y,121,!i&&step===1);
            arrow(151,y,1,i?faint:deep);
            tag(i?'再生用 HTML':'編集用 SB3',248,y,138,!i&&step===2);
        }
        if (step===2) focus(175,35,146,34);
        break;
    case 'compareCode':
        title('同じ入力「モコ」で比べる');
        tag('G　標準ブロック',86,51,149,step===0);
        tag('モコさん',252,51,137,step===1);
        arrow(165,51,1,deep);
        if (step===2) {
            tag('別の例　greet',86,101,149,true);
            arrow(165,101,1,deep);
            tag('モコさん',252,101,137,true);
        } else label('拡張の例は別に開く',170,101,14,258);
        break;
    case 'plan':
        tag('① 会話',77,24,120);
        tag('② 組み立て用',241,24,158,!step);
        actor('pura-explain',78,81,69);
        tag('ステージ　›　コード',241,56,158,step===1);
        box(161,74,160,49,7,'#6441ba');
        label('シーン greet',241,85,13,144,paper);
        box(169,95,144,22,4,'#1464aa');
        label('背景を Day にする',241,106,13,139,paper);
        if(step===2) focus(165,92,152,29);
        break;
    case 'guide':
        title('検索の見本　｜　星のコード');
        tag('a キーが押されたとき',170,46,233,step===0);
        tag('project.search　検索欄',170,78,233,step===1);
        tag('click　クリックを待つ',170,110,233,step===2);
        focus(49,29+32*progress,242,34);
        break;
    case 'sync':
        rows(['共有先','取得済み','手元の枝'],[['B','B','A'],['B','B','B'],['C','C','C']][step],[1,2,0][step]);
        label(['fetch','pull','C を記録して push'][step],169,13,14,220,deep);
        break;
    case 'format':
        title('受け手は何をしたい？');
        for (let i=0;i<2;i++) {
            const x=90+160*i;
            illustrate(ctx,i?'html':'sb3',x,59,43,deep);
            tag(i?'遊ぶ → HTML':'改造 → SB3',x,106,146,step===i+1);
        }
        break;
    case 'parallel':
        title('送信後に記録した値');
        for (const [i,name] of ['A  続ける','B  待つ'].entries()) {
            const y=49+44*i;
            label(name,48,y,14,85);
            line(98,y,309,y,faint,4);
            line(98,y,98+Math.min(121,121*progress)+(i?86*Math.max(0,progress-1):0),y,deep,3);
            if (!i || step===2) tag(i?'1を記録':'0を記録',i?287:130,y,77,true);
        }
        line(219,31,219,108,red,2);
        label('0.25秒後に受信完了 1',216,121,12,210);
        break;
    case 'life':
        title(['複製した時点の寿命','約2秒後','約4秒後'][step]);
        for (let i=0;i<2;i++) {
            const x=89+i*162;
            box(x-71,36,142,86,10,soft);
            if (step<=i) star(x,65,46);
            else label('消えた',x,66,16,108,deep);
            label(i?'右　4秒':'左　2秒',x,103,14,108);
        }
        break;
    case 'price':
        title('練習の定義ブロック');
        rows(['引数','計算','書き込み'],['個数 3　単価 120','3 × 120','変数「料金」 ← 360']);
        break;
    case 'prices':
        table(['個数','期待値','料金の記録'],[0,1,3].map((n,i)=>[String(n),String(120*n),i<=step?String(120*n):'…']));
        break;
    case 'comparePrices':
        title(['先に期待値を記入','Tを実行','上から照合'][step]);
        rows(['0個','1個','3個'],[0,120,360].map(n=>
            '期待 '+n+(step===2?'　記録 '+n:'　記録 …')), -1);
        if (step===1) illustrate(ctx,'cursor',275,27,27,'#ffca56');
        break;
    case 'regression':
    case 'repair': {
        const fixed=kind==='repair'||step>0;
        title('同じ星を一度だけ取得');
        rows(['採点係 A','採点係 B',kind==='repair'?'Dで再現':'Tで検査'],
            ['＋1',fixed?'＋1 → ＋0':'＋1',fixed?'期待 1　実測 1　○':'期待 1　実測 2　×'],
            kind==='repair'?(step?2:1):(step===1?1:2));
        if (!fixed) focus(119,92,206,34);
        if (kind==='repair' && step===2) label('再実行',292,16,12,65,deep);
        break;
    }
    case 'suffix':
        table(['入力','追加','結果'],[['モコ','さん','モコさん'],['空欄','さん','さん'],['123','さん','123さん']]);
        break;
    case 'roles':
        title(['星6個・間隔60を確認','残りの作業を伝える','担当を交代'][step]);
        actor('pura-explain',82,60,62);
        actor('moko-celebrate',258,60,62);
        if(step===1) illustrate(ctx,'book',169,60,38,deep);
        const exchange = Math.max(0,progress-1);
        tag('操作役',82+176*exchange,109-32*Math.sin(exchange*Math.PI),84,true);
        tag('確認役',258-176*Math.max(0,progress-1),109,84);
        break;
    case 'connect':
    case 'assemble': {
        const assemble=kind==='assemble';
        box(20,8,167,75,9,'#6441ba');
        label('シーン greet',104,20,14,155,paper);
        tag('右を見てね！',103,42,144);
        if(!assemble || step===2) {
            box(31,58,144,21,4,'#ffca56');
            label('シーン find へ移る',103,69,12,139);
        }
        const x=assemble?138*(1-Math.min(progress,1)):0;
        box(20+x,85,167,39,7,'#6441ba');
        label('シーン find',104+x,97,14,154,paper);
        label('Night　登場　セリフ',104+x,114,12,157,paper);
        if(assemble) {
            if(step<2) focus(17+x,82,173,45);
            else focus(28,55,150,27);
            label(['① 紫の枠','② 外側の底','③ 枠の中'][step],259,39,15,130,deep);
        } else {
            if(step<2) focus(28,step?55:28,150,27);
            else focus(17,82,173,45);
            illustrate(ctx,step===2?'moon':'sun',257,61,52,deep);
            if(step===2) { star(299,41); label('星を見つけた！',259,106,14,129,deep); }
            if(step===1) {line(173,69,201,69,red);line(201,69,201,99,red);line(201,99,187,99,red);line(193,94,187,99,red);line(193,104,187,99,red);}
        }
        break;
    }
    case 'speak':
        sky(false);
        if(step) actor('pura-explain',118,87,75);
        if(step===2) tag('右を見てね！',233,54,133);
        break;
    case 'paintStar':
        sky(true);
        if(step) focus(255,9,42,41);
        if(step===2) {
            ctx.save();
            ctx.translate(265,18);ctx.scale(22/32,22/32);
            ctx.fillStyle='#e6b6af';ctx.fill(new Path2D(sketches.star[1]));ctx.restore();
        }
        tag(['背景を開く','右上だけを選ぶ','名前は Night のまま'][step],171,98,178);
        break;
    case 'memory': {
        title(['昼に「空」を選んだ例','共通の夜でも route は sky','sky に対応する結末へ'][step]);
        for (let i=0;i<2;i++) {
            const y=50+i*52;
            line(91,y,149,76,i?faint:deep);
            line(191,76,249,y,i||step<2?faint:deep);
            tag(i?'丘  hill':'空  sky',51,y,88,!i&&!step);
            tag(i?'丘の星':'空の星',289,y,88,!i&&step===2);
        }
        tag('route: sky',170,76,94,step===1);
        break;
    }
    case 'include':
        title('同じ名前で取り込む');
        tag('greet　昼のヒント',91,47,155,!step);
        tag('night.k4.yml',91,95,155,step===1);
        tag('night.k4.yml',254,95,140,step===1);
        tag('find　夜の答え',254,47,140,step===2);
        if(step) { line(91,61,91,81,ink); arrow(169,95,1,deep); }
        if(step===2) line(254,81,254,61,ink);
        break;
    case 'macro':
        title('命令マクロ call');
        tag('プラを出す　＋　line を話す',170,49,258,!step);
        for(const i of [0,1]) {
            const x=89+i*162;
            line(x,62,x,85,deep);
            tag(i?'夜　星が光ったよ！':'昼　空を見てね！',x,99,155,step===i+1);
        }
        break;
    case 'poses':
        title('③ カメラ版の順番');
        for(let i=0;i<2;i++) {
            const x=59+i*111;
            box(x-12,36,24,24,12,soft,ink,2);
            line(x,60,x,86,ink,4);
            line(x,86,x-14,102,ink,4);
            line(x,86,x+14,102,ink,4);
            line(x,65,x-21,i?47:65,ink,4);
            line(x-21,i?47:65,x-21,i?33:45,ink,4);
            line(x,65,x+21,i?65:73,ink,4);
            line(x+21,i?65:73,x+(i?37:5),i?65:81,ink,4);
            label('dance'+(i+1),x,115,13,85,deep);
            arrow(x+45,73,1,deep);
        }
        illustrate(ctx,'moon',280,72,49,deep);
        label('find',280,115,13,80,deep);
        focus(14+111*progress,28,90,97);
        break;
    case 'list':
        title('名前とヒントを一組ずつ読む');
        for (const i of [0,1]) {
            const y=53+47*i;
            tag(i?'二番星':'一番星',81,y,118,!i&&step===1);
            tag(i?'丘の上だよ':'右上を見てね',226,y,157,!i&&step===2);
        }
        if(!step) focus(17,34,293,38);
        if(step===2) arrow(130,100,t,deep);
        break;
    case 'ending':
        title('最後まで読むと表紙へ');
        tag('星を見つけよう',93,54,148,step===0);
        tag('星を見つけた！',247,54,140,step===1);
        tag('おしまい',247,105,140,step===2);
        if(step===2) {
            line(177,105,93,105,deep);
            line(93,105,93,71,deep);
            line(86,78,93,71,deep);
            line(100,78,93,71,deep);
        }
        break;
    case 'click':
    case 'choice':
    case 'language':
    case 'finale': {
        const paths = {
            click: [['プラ','すぐ夜'],['モコ','ヒント → 夜']],
            choice: [['空を探す','空の星だ！'],['丘を探す','丘の星だ！']],
            language: [['日本語','星を見つけた！'],['English','I found a star!']],
            finale: [['空を見上げる','プラの結末'],['丘に登る','モコの結末']]
        };
        const chosen=kind==='click'?1:0;
        title(symbols[step].text);
        paths[kind].forEach(([action,result],i)=>{
            const y=51+48*i, active=step>0 && i===chosen;
            tag(action,70,y,119,active&&step===1);
            arrow(136,y,1,active?deep:faint);
            tag(result,222,y,128,active&&step===2);
            if (active && step===1) illustrate(ctx,'cursor',123,y+13,23,'#ffca56');
            if (active && step===2) {
                if(kind==='language') star(310,y);
                else if(kind==='click') illustrate(ctx,'moon',310,y,31,deep);
                else {
                    line(286,y,310,y,deep);
                    line(310,y,310,66,deep);
                    label('終',310,76,14,28,deep);
                }
            }
        });
        break;
    }
    case 'wait':
        sky(step===2);
        actor('pura-explain',95,87,70);
        tag(['読めたら進もう','夜空を見てね','星を見つけた！'][step],226,55,157);
        tag(['5秒後も待つ','クリック → 2秒','自動で夜へ'][step],226,104,157,true);
        if(step===1) illustrate(ctx,'cursor',276,77,24,'#ffca56');
        break;
    case 'climb':
        sky(step===2 && t>.5);
        line(24,120,307,78,'#638e55',9);
        actor('pura-explain',55+184*Math.min(progress,1),87-27*Math.min(progress,1),56);
        if(step===2) {
            ctx.globalAlpha=1-Math.abs(2*t-1);
            box(8,6,324,122,12,ink);
            ctx.globalAlpha=1;
        }
        break;
    case 'fade':
        box(8,6,324,122,12,'#1a315e');
        ctx.globalAlpha=1-.8*(1-Math.abs(1-progress));
        star(95,61,64);
        ctx.globalAlpha=1;
        star(245,61,64);
        label('左　Star',95,107,14,114,paper);
        label('右　背景',245,107,14,114,paper);
        break;
    case 'jump':
    case 'step': {
        const jump=kind==='jump', motion=1-Math.abs(1-progress);
        tag(jump?'jump を送る':'step を送る',76,28,128,true);
        tag(step===2?'次の言葉':'台本は待つ',76,81,128,step===2);
        actor('moko-celebrate',267-(jump?0:72*motion),89-(jump?52*motion:0),66);
        break;
    }
    case 'faces':
    case 'back': {
        const back=kind==='back';
        const pura=()=>actor('pura-explain',144,76,103);
        const moko=()=>actor(back?step===2?'moko-surprise':'moko-celebrate':step===2?'moko-celebrate':'moko-surprise',199,76,103);
        if(back){moko();pura();} else {pura();moko();}
        title((back?'プラが手前':'モコが手前')+(step===1?'　2秒待つ':''));
        break;
    }
    case 'condition':
        title('星の数が3以上なら？');
        tag('星 2個',68,66,98,step===0);
        tag('2は3以上？',216,45,115,step===1);
        tag('いいえ → もう少し',216,96,176,step===2);
        break;
    case 'threshold':
        table(['星の数','3以上？','セリフ'],[['2','いいえ','もう少し'],['3','はい','やった！'],['4','はい','やった！']]);
        break;
    case 'music':
        title('曲の上に一度だけベル');
        label('Walk',50,51,14,70);
        line(91,51,306,51,faint,8);
        line(91,51,129+88*progress,51,deep,8);
        label('Bell',50,99,14,70);
        if(step===2) illustrate(ctx,'sound',291,97,39,deep);
        if(step===1) tag('星はどこかな？',186,94,136);
        break;
    case 'repeat':
        title(step?'枠の内側で3回、外側で1回':'まず得点を0にする');
        box(16,34,308,48,10,soft,deep);
        for(let i=0;i<3;i++) tag(progress*3>=i+1?(i+1)+'点':'…',73+97*i,58,76,progress*3>=i+1);
        tag(step===2?'合計 3点':'合計は枠の外',170,108,171,step===2);
        break;
    case 'score':
        title('台本の変数 stars');
        tag(step?'1':'0',170,63,99,true);
        label(['0 にする','1 ずつ変える','「今は1点！」'][step],170,106,17,264);
        break;
    default: throw Error('Unknown layout: '+kind);
    }
    // A progress bar also distinguishes two consecutive observations of a stable state.
    line(10,132,330,132,faint,2);
    line(10,132,10+320*(1+progress)/3,132,deep,2);
}
