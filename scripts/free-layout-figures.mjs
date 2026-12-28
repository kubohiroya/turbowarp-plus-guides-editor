// SPDX-License-Identifier: MPL-2.0
// The renderer reuses the same project as the dialogue progresses.
import assert from 'node:assert/strict';

export function layoutScreens({t, lower, script, frame, item, over, choose, topMenu, rest, pause}) {
    const leftFrames = new WeakMap();
    let movementFrame, hatFrame, deleteFrame;
    const shot = (caption, alt, steps) => ({caption, alt, steps});
    const unit = (id, steps) => {
        steps.prepare.open = 'practice:' + id;
        steps.prepare.viewport = {width: 1440, height: 900};
        return steps;
    };
    const block = (page, id) => page.locator(`.blocklyBlockCanvas [data-id="${id}"] > .blocklyPath`).first();
    const click = async (page, id, button = 'left') => {
        const b = await block(page, id).boundingBox();
        await page.mouse.click(b.x + (id === 'sceneTarget' ? 60 : 13), b.y + (id === 'sceneTarget' ? 18 : b.height / 2), {button});
    };
    const toggle = async (p, id) => {
        await p.keyboard.down('ControlOrMeta');
        await click(p, id);
        await p.keyboard.up('ControlOrMeta');
    };
    async function board(p, count, marks = [], second = false) {
        await rest(p);
        if (count !== null) assert.equal(await p.locator('.tw-plus-script-selected').count(), count);
        const names = ['gキー', 'クローンされたとき', '受け取ったとき', '定義'];
        if (second) names.push('hキー');
        return {clip: names.map(t => script(p, t)), marks: marks.map(id => block(p, id)),
            pad: 15, text: ['星を並べる', 'クローンされたとき']};
    }
    const drag = async (p, x, y, dx, dy, shift = false) => {
        if (shift) await p.keyboard.down('Shift');
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(dx, dy, {steps: 16});
        await p.mouse.up();
        if (shift) await p.keyboard.up('Shift');
        await pause(p, 350);
    };
    const jumpMenu = async (p, id, name) => {
        await click(p, id, 'right');
        await item(p, name).waitFor();
        return {clip: [block(p, id), frame(p, name)], pad: 10, marks: [item(p, name)], text: [name]};
    };
    const panel = p => p.locator('.tw-live-layout');
    const action = (p, name) => panel(p).getByRole('button', {name: t(name), exact: true});
    const openLayout = async p => {
        await topMenu(p, 'コード');
        await choose(p, 'スクリプトを動かしながら配置する…');
    };
    return {
        chapter_11: unit('chapter_11', {
            prepare: shot('選ぶ前　左上の「g キー」から始めよう', '四つとも青い輪郭はない。最初に押す左上の先頭を赤枠で示す。', async p => {
                await lower(p);
                return board(p, 0, ['key']);
            }),
            entry: shot('選び直した後　左上と右下の二本', '左上と右下だけが青く縁取られ、間には空白がある。', async p => {
                await toggle(p, 'key');
                await toggle(p, 'receiver');
                return board(p, 2);
            }),
            try: shot('全解除の後　左の二本に四角を重ねよう', '青い輪郭が消えた画面。次に囲む左上と左下の先頭を赤枠で示す。', async p => {
                await p.keyboard.press('Escape');
                return board(p, 0, ['key', 'cloned']);
            }),
            check: shot('範囲選択の後　左の二本だけに青い輪郭', '左の二本が選ばれ、右の二本は選ばれていない。次は左下だけを外す。', async p => {
                const a = await script(p, 'gキー'), b = await script(p, 'クローンされたとき');
                await drag(p, b.x + 30, b.y + b.height + 40, a.x + a.width + 20, a.y + 40, true);
                return board(p, 2);
            }),
            review: shot('選び直した後　青い輪郭は右下だけ', '左の二本の輪郭は消え、右下の「星の準備を受け取ったとき」だけが青い。', async p => {
                await p.keyboard.press('Escape');
                await toggle(p, 'receiver');
                return board(p, 1);
            })
        }),
        chapter_11_2: unit('chapter_11_2', {
            prepare: shot('Shift を押して重ねると先頭だけが大きくなる', '上は縮小表示。下は青いブロックにポインターを重ねたとき。黄色いハットだけが等倍になり、下のブロックの大きさは変わらない。', [
                async p => {
                    await lower(p);
                    const bounds = await script(p, 'gキー');
                    hatFrame = {...bounds, x: bounds.x - 7, y: bounds.y - 32,
                        width: bounds.width + 30, height: bounds.height + 42};
                    return {label: '重ねる前（表示倍率 75% 以下）', clip: [hatFrame],
                        marks: [block(p, 'position')]};
                },
                async p => {
                    const b = await block(p, 'position').boundingBox();
                    await p.keyboard.down('Shift');
                    await p.mouse.move(b.x + 13, b.y + b.height / 2);
                    const hat = p.locator('[data-tw-plus-placement="hat"]').first();
                    await hat.waitFor({timeout: 5000});
                    return {label: 'Shift を押して重ねた後', clip: [hatFrame]};
                }
            ]),
            entry: shot('移動前　左下を選んで、左上の途中をつかもう', '左下が青く縁取られている。赤枠の青いブロックから Shift を押してドラッグする。', async p => {
                await p.keyboard.up('Shift');
                await rest(p);
                await toggle(p, 'cloned');
                const view = await board(p, 1, ['position']);
                movementFrame = await Promise.all(view.clip);
                return view;
            }),
            try: shot('移動後　左の二本が同じ距離だけ右へ', '左の二本は間隔を保って移動し、左上の途中のブロックもつながったまま。', async p => {
                const before = await script(p, 'クローンされたとき');
                const b = await block(p, 'position').boundingBox();
                await drag(p, b.x + 13, b.y + 12, b.x + 68, b.y + 34, true);
                const after = await script(p, 'クローンされたとき');
                const moved = await block(p, 'position').boundingBox();
                assert.ok(moved.x > b.x && Math.abs((moved.x - b.x) - (after.x - before.x)) < 2);
                return {...await board(p, 1, ['position']), clip: movementFrame};
            }),
            check: shot('コピー前　下の二本を「練習相手」へ', '下の二本だけが青く縁取られている。左の一覧のコピー先を赤枠で示す。', async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await pause(p);
                await p.keyboard.press('Escape');
                await toggle(p, 'cloned');
                await toggle(p, 'receiver');
                const view = await board(p, 2);
                const tile = item(p, '練習相手');
                view.clip.push(tile);
                view.marks.push(tile);
                return view;
            }),
            review: shot('コピー後　「練習相手」に二本', 'コピー先に「クローンされたとき」と「星の準備を受け取ったとき」が並ぶ。', async p => {
                const tile = item(p, '練習相手'), dest = await tile.boundingBox();
                const b = await block(p, 'cloned').boundingBox();
                await drag(p, b.x + 20, b.y + 14, dest.x + dest.width / 2, dest.y - 20);
                await p.waitForFunction(name => window.vm.runtime.targets.find(t => t.getName() === name).blocks.getScripts().length === 2, t('練習相手'));
                await tile.click();
                await pause(p);
                return {clip: [script(p, 'クローンされたとき'), script(p, '受け取ったとき')], pad: 10,
                    text: ['クローンされたとき', '受け取ったとき']};
            })
        }),
        chapter_11_3: unit('chapter_11_3', {
            prepare: shot('出発前　赤い「星を並べる」を右クリック', '呼び出すブロックのメニューで「関数の定義へジャンプ」を赤枠で示す。', async p => {
                await lower(p);
                return jumpMenu(p, 'call', '関数の定義へジャンプ');
            }),
            entry: shot('移動先　定義から呼び出した場所へ', '定義の先頭を右クリックしたメニューで「関数の呼び出し元へジャンプ」を赤枠で示す。', async p => {
                await choose(p, '関数の定義へジャンプ');
                return jumpMenu(p, 'def', '関数の呼び出し元へジャンプ');
            }),
            try: shot('送信側に戻ったら　まず「配置練習」へ', '送信ブロックの「メッセージの受信先へジャンプ」に二つの受信先が並ぶ。上の「配置練習」を選ぶ。', async p => {
                await choose(p, '関数の呼び出し元へジャンプ');
                return destination(p, '配置練習');
            }),
            check: shot('同じ送信ブロックから　今度は「練習相手」へ', '同じ二つの受信先のうち、別のスプライト「練習相手」を赤枠で示す。', async p => {
                await p.keyboard.press('Escape');
                await pause(p);
                return destination(p, '練習相手');
            }),
            review: shot('別のスプライトに移動した後　Esc で出発点へ', '「練習相手」で合図を受け取るブロックと、戻った先の「配置練習」の送信ブロック。', [
                async p => {
                    await choose(p, /^\d+\. 練習相手 /);
                    return {label: '練習相手で受け取る', clip: [script(p, '受け取ったとき')], pad: 12,
                        marks: [block(p, 'partner')], text: ['受け取ったとき']};
                },
                async p => {
                    await p.keyboard.press('Escape');
                    await block(p, 'send').waitFor();
                    await pause(p);
                    return {label: 'Esc で配置練習に戻る', clip: [script(p, 'gキー')], pad: 12,
                        marks: [block(p, 'send')], text: ['を送る']};
                }
            ])
        }),
        chapter_11_4: unit('chapter_11_4', {
            prepare: shot('追加前　左上の G キーから始めよう', '上に G キー、下に H キーのスクリプト。最初に選ぶ G キーに赤枠。', async p => {
                await lower(p);
                return board(p, 0, ['key'], true);
            }),
            entry: shot('一本選んだ後　「関数呼び出し一覧」を開こう', '左上の G キーを選択して右クリックすると、「関数呼び出し一覧」の右に「星を並べる」が出る。', async p => {
                await toggle(p, 'key');
                await click(p, 'key', 'right');
                await over(p, '関数呼び出し一覧');
                const name = /^1\. 星を並べる/;
                return {clip: [block(p, 'key'), frame(p, '関数呼び出し一覧'), frame(p, name)], pad: 10,
                    marks: [item(p, '関数呼び出し一覧'), item(p, name)], text: ['関数呼び出し一覧', 'スクリプト全体']};
            }),
            try: shot('定義を加えた後　上の二本に青い輪郭', '左上の呼び出し元と右上の定義が選択されている。次は左上の送信ブロックから受信先を加える。', async p => {
                await over(p, /^1\. 星を並べる/);
                await choose(p, 'この関数を選択に追加');
                return board(p, 2, ['send'], true);
            }),
            check: shot('受信先も加えた後　選んだのは三本', '上の二本と右の受信側が青く縁取られ、左下の H キーには輪郭がない。', async p => {
                await click(p, 'key', 'right');
                await over(p, 'メッセージ送信一覧');
                await choose(p, 'このスクリプトが送信するメッセージ受信スクリプトをすべて選択に追加');
                return board(p, 3, [], true);
            }),
            review: shot('送信元をすべて選んだ後　G キーと H キーの二本', '送る側の G キーと H キーが青く縁取られ、受信スクリプトと定義には輪郭がない。', async p => {
                await p.keyboard.press('Escape');
                await click(p, 'receiver', 'right');
                await over(p, 'メッセージの送信元一覧');
                await choose(p, 'このメッセージの送信元をすべて選択に追加');
                return board(p, 2, [], true);
            })
        }),
        chapter_11_5: unit('chapter_11_5', {
            prepare: shot('配置前　左上の一本から仲間を増やそう', '左上の G キーだけが選ばれ、上の操作バーに「つながる相手を追加」がある。', async p => {
                await lower(p);
                await toggle(p, 'key');
                await openLayout(p);
                return liveView(p, 'つながる相手を追加');
            }),
            entry: shot('追加した後　三本が対象、左下はそのまま', '左下のクローンのスクリプトだけが薄くなり、残り三本が選ばれている。赤枠のボタンから自動配置を始める。', async p => {
                await action(p, 'つながる相手を追加').click();
                return liveView(p, '自動配置を開始');
            }),
            try: shot('動かしている途中　固定を外して一時停止', '定義の固定を外した後の例。上の「一時停止」で確認し、右下の「再配置する」で確定する。', [async p => {
                await startPaused(p);
                const card = await pin(p, 'def');
                await card.click({position: {x: 34, y: 26}});
                await panel(p).locator('[data-pinned]').waitFor({state: 'detached'});
                await action(p, '再開').click();
                return liveView(p, '一時停止');
            }, async p => {
                if (await action(p, '再開').isVisible()) await action(p, '再開').click();
                await action(p, '一時停止').click();
                await action(p, '再開').click();
                const apply = action(p, '再配置する');
                return {clip: [apply, action(p, 'キャンセル')], pad: 6,
                    label: '再開して位置を確かめたら', marks: [apply], text: ['再配置する']};
            }]),
            check: shot('確定後の例　左下は元の位置のまま', '自動配置のバーが閉じ、関係のある三本の位置が変わった。左下のクローンの先頭を赤枠で示す。', async p => {
                await action(p, '再配置する').click();
                await panel(p).waitFor({state: 'detached'});
                await rest(p);
                return {clip: ['gキー', '定義', '受け取ったとき', 'クローンされたとき'].map(t => script(p, t)),
                    marks: [block(p, 'cloned')], pad: 12, text: ['クローンされたとき','星を並べる']};
            }),
            review: shot('固定をまとめて外してキャンセルした後', '二本を固定した表示と、キャンセルして四本が元の位置に戻った画面。', [
                async p => {
                    await p.keyboard.press('ControlOrMeta+z');
                    await pause(p);
                    await openLayout(p);
                    await action(p, 'すべて選択').click();
                    await startPaused(p);
                    await pin(p, 'key');
                    await pin(p, 'def');
                    assert.equal(await panel(p).locator('[data-pinned]').count(), 2);
                    return {...await liveView(p, 'すべての固定を解除'), label: '二本を固定したとき'};
                },
                async p => {
                    await action(p, 'すべての固定を解除').click();
                    await action(p, 'キャンセル').click();
                    await panel(p).waitFor({state: 'detached'});
                    await rest(p);
                    return {label: 'キャンセルした後', clip: ['gキー', '定義', '受け取ったとき', 'クローンされたとき'].map(t => script(p, t)),
                        pad: 12, text: ['クローンされたとき','星を並べる']};
                }
            ])
        }),
        chapter_11_6: unit('chapter_11_6', {
            prepare: shot('表示中の種類を確認', 'コードの空白を右クリック。矢印の表示の中で関数の呼び出しにチェックが付いている。',
                p => arrowMenu(p, '関数の呼び出し')),
            entry: shot('関数の線を隠した後', '左上の送信から右下の受信へ向かう線が残る。', async p => {
                await choose(p, '関数の呼び出し');
                return board(p, 0, ['send', 'receiver']);
            }),
            try: shot('関数の線を戻し、次は合図の線へ', '矢印の表示でメッセージの送受信を選ぶ。', async p => {
                await arrowMenu(p, '関数の呼び出し');
                await choose(p, '関数の呼び出し');
                return arrowMenu(p, 'メッセージの送受信');
            }),
            check: shot('合図の線を隠した後', '赤い呼び出しから右上の定義への線が残る。', async p => {
                await choose(p, 'メッセージの送受信');
                return board(p, 0, ['call', 'def']);
            }),
            review: shot('二種類の線を戻した後', '呼び出しから定義へ、送信から受信へ。二本とも見える。', async p => {
                await arrowMenu(p, 'メッセージの送受信');
                await choose(p, 'メッセージの送受信');
                return board(p, 0, ['call', 'send']);
            })
        }),
        chapter_11_7: unit('chapter_11_7', {
            prepare: shot('赤から下の二つ', '左上の赤い呼び出しと黄色い送信を囲んだ図。ここから下のコピーを選ぶ。',
                copyRange('call', false)),
            entry: shot('赤からでも先頭を含む四つ', '同じ赤いブロックを右クリック。スクリプト全体のコピーを選ぶ。',
                copyRange('call', true)),
            try: shot('青から下の三つ', '青い位置指定から末尾の送信まで。ここから下のコピーを選ぶ。',
                copyRange('position', false)),
            check: shot('青からでも先頭を含む四つ', '青いブロックを右クリック。スクリプト全体のコピーを選ぶ。',
                copyRange('position', true)),
            review: shot('一本全体の範囲', 'キーを押したときから送信までの四つ。右上の定義は別の一本。', async p => {
                await choose(p, 'コピー');
                return {...await board(p, 0), marks: [[block(p, 'key'), block(p, 'send'), block(p, 'position')]]};
            })
        }),
        chapter_11_8: unit('chapter_11_8', {
            prepare: shot('選ぶ前　下の二本を探す', '左下のクローンと右下の受信が今回の対象。', async p => {
                const view = await board(p, 0, ['cloned', 'receiver']);
                deleteFrame = await Promise.all(view.clip);
                return view;
            }),
            entry: shot('削除前　青い輪郭と本数を照合', '下の二本が選ばれている。左下の右クリックメニューで選択した2本を削除を確認。', async p => {
                await toggle(p, 'cloned');
                await toggle(p, 'receiver');
                const view = await board(p, 2);
                await click(p, 'cloned', 'right');
                const name = '選択した2本を削除';
                await item(p, name).waitFor();
                return {...view, clip: [...view.clip, frame(p, name)], marks: [item(p, name)]};
            }),
            try: shot('削除後　上の二本だけが残る', '下の二本の位置が空いた。ほかの編集をせずに元に戻す。', async p => {
                await choose(p, '選択した2本を削除');
                assert.equal(await block(p, 'cloned').count() + await block(p, 'receiver').count(), 0);
                return {clip: deleteFrame, pad: 15, marks: [block(p, 'key'), block(p, 'def')]};
            }),
            check: shot('復元後　もう一度二本を選択', '一回で戻った左下と右下を再び選び、青い輪郭を確認する。', async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await rest(p);
                await toggle(p, 'cloned');
                await toggle(p, 'receiver');
                return board(p, 2);
            }),
            review: shot('キーで削除して一回で復元', '元の四本がそろい、左下と右下も元の位置に戻った。', async p => {
                await p.keyboard.press('Delete');
                await rest(p);
                assert.equal(await block(p, 'cloned').count() + await block(p, 'receiver').count(), 0);
                await p.keyboard.press('ControlOrMeta+z');
                return board(p, 0, ['cloned', 'receiver']);
            })
        }),
        chapter_11_9: unit('chapter_11_9', {
            prepare: shot('ロック前　左上のハットを右クリック', 'スクリプト全体の中にある変更をロックを選ぶ。', async p => {
                await click(p, 'key', 'right');
                await over(p, 'スクリプト全体');
                return {clip: [frame(p, 'スクリプト全体'), frame(p, '変更をロック')], pad: 10,
                    marks: [item(p, 'スクリプト全体'), item(p, '変更をロック')], text: ['変更をロック']};
            }),
            entry: shot('ロック後　左上に錠が付く', 'Gキーのハットの右に錠が見える。', async p => {
                await choose(p, '変更をロック');
                return lockView(p, 'key');
            }),
            try: shot('解除後　次は左下で試そう', '左上の錠が消えた。左下のハットが次の目標。', async p => {
                await setLock(p, 'key', false);
                return board(p, 0, ['cloned']);
            }),
            check: shot('左下だけをロックした後', '錠の印が付いたのはクローンのハットだけ。', async p => {
                await setLock(p, 'cloned', true);
                return lockView(p, 'cloned');
            }),
            review: shot('どちらも解除した後', '左上と左下のハットの右に錠がない。', async p => {
                await setLock(p, 'cloned', false);
                return board(p, 0, ['key', 'cloned']);
            })
        }),
        chapter_11_10: unit('chapter_11_10', {
            prepare: shot('選ぶ前　星空へ移る命令を探そう', '左上の命令と右下のシーンに同じ名前がある。', p => scenes(p, true, 'sceneGo')),
            entry: shot('命令を選んだ後　矢印の表示を開こう', '空白を右クリックし、矢印の表示の中の拡張ブロックの参照を選ぶ。', async p => {
                await toggle(p, 'sceneGo');
                return arrowMenu(p, '拡張ブロックの参照');
            }),
            try: shot('参照を隠した後　名前はどちらも星空', '二つのブロックを結んでいた線だけが消えた。', async p => {
                await choose(p, '拡張ブロックの参照');
                return scenes(p, false);
            }),
            check: shot('表示を戻した後　矢印の先を探そう', '左上から右下の紫色のシーンに矢印が伸びている。', async p => {
                await arrowMenu(p, '拡張ブロックの参照');
                await choose(p, '拡張ブロックの参照');
                return scenes(p, true, 'sceneTarget');
            }),
            review: shot('両端を選んだ後', '星空へ移る命令と星空のシーンに青い輪郭が付いている。', async p => {
                await toggle(p, 'sceneTarget');
                assert.equal(await p.locator('.tw-plus-script-selected').count(), 2);
                return scenes(p, true);
            })
        }),
        chapter_11_11: unit('chapter_11_11', {
            prepare: shot('削除前　斜めの二本を探そう', '右上の定義と左下のクローンが対象。左上に呼び出しが残る。', p => board(p, 0, ['def', 'cloned'])),
            entry: shot('選択後　左上の呼び出し元は残る', '右上と左下だけが青い。左上の赤い呼び出しを赤枠で示す。', async p => {
                await toggle(p, 'def');
                await toggle(p, 'cloned');
                return board(p, 2, ['call']);
            }),
            try: shot('警告を閉じると二本とも戻っている', '使用中の関数についての警告と、削除が取り消された後の四本。', [async p => {
                await click(p, 'cloned', 'right');
                await choose(p, '選択した2本を削除');
                const notice = p.locator('.tw-script-selection-notice');
                await notice.waitFor();
                return {clip: [notice], pad: 4, text: ['削除を取り消しました']};
            }, async p => {
                await p.locator('.tw-script-selection-notice').getByText('OK').click();
                return {...await board(p, 0, ['def', 'cloned']), label: '取り消された後'};
            }]),
            check: shot('選び直した後　上の二本だけが青い', '呼び出し元と定義を両方選んでいる。', async p => {
                await toggle(p, 'def');
                await toggle(p, 'key');
                const view = await board(p, 2);
                deleteFrame = await Promise.all(view.clip);
                return view;
            }),
            review: shot('今度は自分で元に戻す', '削除後に下の二本だけが残り、一度戻すと四本そろう。', [async p => {
                await p.keyboard.press('Delete');
                await rest(p);
                assert.equal(await block(p, 'key').count() + await block(p, 'def').count(), 0);
                return {clip: deleteFrame, pad: 15, label: '上の二本を削除した後'};
            }, async p => {
                await p.keyboard.press('ControlOrMeta+z');
                return {...await board(p, 0, ['key', 'def']), label: '元に戻した後'};
            }])
        }),
        chapter_11_12: unit('chapter_11_12', {
            prepare: shot('配置前　左上の矢印をたどろう', 'Gキーから関数の定義と合図の受信先へ矢印が出る。', p => board(p, 0, ['key'])),
            entry: shot('定義を追加した後　次は合図をたどろう', '上の二本が選ばれた。左上の送信ブロックが次の手がかり。', async p => {
                await toggle(p, 'key');
                await click(p, 'key', 'right');
                await over(p, '関数呼び出し一覧');
                await over(p, /^1\. 星を並べる/);
                await choose(p, 'この関数を選択に追加');
                return board(p, 2, ['send']);
            }),
            try: shot('受信先を追加した後　この三本で開始', '左下を除く三本に青い輪郭が付き、定義は右上にある。', async p => {
                await click(p, 'key', 'right');
                await over(p, 'メッセージ送信一覧');
                await choose(p, 'このスクリプトが送信するメッセージ受信スクリプトをすべて選択に追加');
                return board(p, 3, ['def']);
            }),
            check: shot('定義を固定した後　再配置するボタンで確定', '定義の固定と、位置を決めるボタン。', [async p => {
                await openLayout(p);
                await startPaused(p);
                const card = await pin(p, 'def');
                return {clip: [card], pad: 10, label: 'ドラッグして置いた定義'};
            }, async p => {
                await action(p, '再開').click();
                const apply = action(p, '再配置する');
                return {clip: [apply, action(p, 'キャンセル')], pad: 6, marks: [apply], text: ['再配置する']};
            }]),
            review: shot('一回で三本が元の配置に戻る', '位置を決めたときと、元に戻したとき。左下は同じ位置にある。', [async p => {
                await action(p, '再配置する').click();
                await panel(p).waitFor({state: 'detached'});
                return {...await board(p, null, ['cloned']), label: '再配置した例'};
            }, async p => {
                await p.keyboard.press('ControlOrMeta+z');
                return {...await board(p, null, ['cloned']), label: '元に戻した後'};
            }])
        }),
        chapter_11_15: unit('chapter_11_15', {
            prepare: shot('二本を選んでから青をつかむ', '左の二本が選択中。Gキーの下にある青いブロックがドラッグの始点。', async p => {
                await frameLeft(p);
                await selectLeft(p);
                return leftView(p, 'position');
            }),
            entry: shot('通常のドラッグで青から下が外れた', 'ハットと左下の一本は動かず、青・赤・黄色だけが右下に移動した。', async p => {
                await dragBlue(p, false);
                return leftView(p, 'key', 'position');
            }),
            try: shot('つなぎ直したら同じ青からShiftで動かす', '青がGキーの下に戻り、左の二本をもう一度選んだところ。', async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await pause(p);
                await selectLeft(p);
                return leftView(p, 'position');
            }),
            check: shot('Shiftで二本とも右下へ', '青はハットにつながったまま。下の一本も同じ距離だけ動いた。', async p => {
                await dragBlue(p, true);
                return leftView(p, 'key', 'cloned');
            }),
            review: shot('一回で二本とも元の位置へ', 'Gキーの下に青がつながり、左の二本が元の位置に並ぶ。', async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await pause(p);
                return leftView(p, 'key', 'cloned');
            })
        }),
        chapter_11_16: unit('chapter_11_16', {
            prepare: shot('上の一本だけを守る', '左上のGキーのハットから変更をロックする。下の一本はそのまま。', async p => {
                await frameLeft(p);
                return leftView(p, 'key');
            }),
            entry: shot('錠のある一本も選べる', '上にだけ錠が付いている。青い輪郭は上下の二本に付く。', async p => {
                await setLock(p, 'key', true);
                await selectLeft(p);
                return leftView(p, 'lock');
            }),
            try: shot('選んだのは二本、削除できるのは一本', '左下を右クリックすると「選択した1本を削除」と表示される。', async p => {
                await click(p, 'cloned', 'right');
                const name = '選択した1本を削除';
                await item(p, name).waitFor();
                return {clip: [item(p, name), block(p, 'cloned')], pad: 14, marks: [item(p, name)], text: [name]};
            }),
            check: shot('錠のある上の一本が残った', '左下の一本だけが消え、上のハットに錠が残っている。', async p => {
                await choose(p, '選択した1本を削除');
                await block(p, 'cloned').waitFor({state: 'detached'});
                return leftView(p, 'lock');
            }),
            review: shot('下が戻り、上の錠も残る', '取り消すと左下の一本が元の場所に戻る。上の錠は外れない。', async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await block(p, 'cloned').waitFor();
                return leftView(p, 'lock', 'cloned');
            })
        }),
        chapter_11_13: unit('chapter_11_13', {
            prepare: shot('切り取る前の四つ', 'Gキーと「星を並べる」の間の青いブロックを切り取る。',
                p => stackView(p, 'position')),
            entry: shot('途中を切り取った後', '青がなくなり、Gキーのすぐ下に「星を並べる」がつながった。', async p => {
                await click(p, 'position', 'right');
                await choose(p, 'ブロックを切り取り');
                await block(p, 'position').waitFor({state: 'detached'});
                return stackView(p, 'call');
            }),
            try: shot('青が戻ったら、次は先頭', '元の四つに戻った。今度はGキーのハットを切り取る。', async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await block(p, 'position').waitFor();
                return stackView(p, 'key');
            }),
            check: shot('先頭を切り取った後', '青が先頭になり、赤と黄色がその下に残っている。', async p => {
                await click(p, 'key', 'right');
                await choose(p, 'ブロックを切り取り');
                await block(p, 'key').waitFor({state: 'detached'});
                return stackView(p, 'position');
            }),
            review: shot('一回で元の一本に戻る', 'Gキー、青、赤、黄色が順につながった。', async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await block(p, 'key').waitFor();
                return stackView(p, 'key', 'position');
            })
        }),
        chapter_11_14: unit('chapter_11_14', {
            prepare: shot('左上の一本をロックする', 'Gキーのハットを右クリックする。', p => stackView(p, 'key')),
            entry: shot('ロック中はコピーを選べる', '切り取りは薄い文字。すぐ下の「ブロックをコピー」を選ぶ。', async p => {
                await setLock(p, 'key', true);
                return cutMenu(p, true);
            }),
            try: shot('コピー後も青と錠が残る', 'ハットの右の錠を確認し、同じ一本のロックを解除する。', async p => {
                await choose(p, 'ブロックをコピー');
                await block(p, 'position').waitFor();
                return lockView(p, 'key');
            }),
            check: shot('解除後は切り取りも選べる', '同じ青を右クリックすると「ブロックを切り取り」が有効になった。', async p => {
                await setLock(p, 'key', false);
                return cutMenu(p, false);
            }),
            review: shot('切り取りと取り消しを比べる', '切り取ると赤がハットにつながり、元に戻すと青が間に入る。', [async p => {
                await choose(p, 'ブロックを切り取り');
                await block(p, 'position').waitFor({state: 'detached'});
                return {...await stackView(p, 'call'), label: '切り取った後'};
            }, async p => {
                await p.keyboard.press('ControlOrMeta+z');
                await block(p, 'position').waitFor();
                return {...await stackView(p, 'position'), label: '元に戻した後'};
            }])
        })
    };

    // Leave room for the selected outlines and the full displacement on both axes.
    async function frameLeft(p) {
        await drag(p, 440, 570, 483, 608);
        const b = await block(p, 'key').boundingBox();
        leftFrames.set(p, {x: b.x - 15, y: b.y - 14, width: 306, height: 395});
    }
    async function leftView(p, ...marks) {
        await rest(p);
        const box = leftFrames.get(p);
        return {clip: [box], marks: marks.map(id => id === 'lock' ?
            p.locator('[data-id="key"] > [data-tw-plus-locked-mark]').first() : block(p, id))};
    }
    async function selectLeft(p) {
        await toggle(p, 'key');
        await toggle(p, 'cloned');
        await rest(p);
        assert.equal(await p.locator('.tw-plus-script-selected').count(), 2);
    }
    async function dragBlue(p, shift) {
        const b = await block(p, 'position').boundingBox();
        await drag(p, b.x + 13, b.y + 12, b.x + 76, b.y + 34, shift);
        assert.equal(await p.evaluate(() => window.vm.editingTarget.blocks.getBlock('position').parent), shift ? 'key' : null);
    }
    async function stackView(p, ...ids) {
        await rest(p);
        const clip = ['key', 'position', 'call', 'send'].map(id => block(p, id));
        const visible = [];
        for (const part of clip) if (await part.isVisible()) visible.push(part);
        return {clip: visible, marks: ids.map(id => block(p, id)), pad: 7};
    }
    async function cutMenu(p, locked) {
        await click(p, 'position', 'right');
        const cut = 'ブロックを切り取り', copy = 'ブロックをコピー';
        const command = p.getByRole('menuitem', {name: t(cut), exact: true});
        await command.waitFor();
        assert.equal(await command.isDisabled(), locked);
        return {clip: [frame(p, cut)], marks: [item(p, locked ? copy : cut)], pad: 8, text: [cut, copy]};
    }
    async function setLock(p, id, value) {
        await click(p, id, 'right');
        await over(p, 'スクリプト全体');
        await choose(p, value ? '変更をロック' : 'ロックを解除');
        assert.equal(await p.locator('[data-tw-plus-locked-mark]').count(), Number(value));
    }
    async function lockView(p, id) {
        const mark = p.locator(`[data-id="${id}"] > [data-tw-plus-locked-mark]`).first();
        await mark.waitFor({timeout: 5000});
        return {clip: [script(p, id === 'key' ? 'gキー' : 'クローンされたとき'), mark], pad: 12, marks: [mark]};
    }
    async function scenes(p, visible, mark) {
        await block(p, 'sceneGo').waitFor({timeout: 8000});
        await rest(p);
        assert.equal(await p.locator('[data-script-relation-layer] [data-script-relation="reference"]').count(), Number(visible));
        return {clip: [block(p, 'sceneGo'), block(p, 'sceneTarget')], pad: 18,
            marks: mark ? [block(p, mark)] : [], text: ['星空']};
    }

    async function arrowMenu(p, name) {
        await p.mouse.click(452, 570, {button: 'right'});
        await over(p, '矢印の表示');
        return {clip: [frame(p, '矢印の表示'), frame(p, name)], pad: 10,
            marks: [item(p, '矢印の表示'), item(p, name)], text: [name]};
    }

    // Show the range before the context menu covers the stack.
    function copyRange(id, whole) {
        const scope = whole ? 'スクリプト全体' : 'ここから下';
        return [
            async p => {
                if (await item(p, 'コピー').isVisible()) await choose(p, 'コピー');
                const ids = ['key', 'position', 'call', 'send'];
                const range = ids.slice(whole ? 0 : ids.indexOf(id)).map(name => block(p, name));
                return {label: t('コピーする範囲（{n}個）', {n: range.length}), clip: [script(p, 'gキー')],
                    marks: [range], pad: 12, text: ['星を並べる']};
            },
            async p => {
                await click(p, id, 'right');
                await over(p, scope);
                return {label: '右クリックして選ぶ項目', clip: [frame(p, scope), frame(p, 'コピー')], pad: 9,
                    marks: [item(p, scope), item(p, 'コピー')], text: [scope, 'コピー']};
            }
        ];
    }

    async function startPaused(p) {
        await action(p, '自動配置を開始').click();
        await action(p, '一時停止').click();
        await action(p, '再開').waitFor();
    }

    async function liveView(p, ...names) {
        await p.mouse.move(15, 15);
        const scripts = await panel(p).locator('[data-live-script]').all();
        const controls = names.map(name => action(p, name));
        return {clip: [...scripts, ...controls, action(p, 'すべて選択')], pad: 10,
            marks: controls, text: names, wait: 0};
    }
    async function pin(p, id) {
        const card = panel(p).locator(`[data-live-script="${id}"]`);
        const b = await card.boundingBox();
        await drag(p, b.x + 35, b.y + 26, b.x + 78, b.y + 71);
        await panel(p).locator(`[data-live-script="${id}"][data-pinned]`).waitFor({timeout: 5000});
        return card;
    }

    async function destination(p, sprite) {
        const name = 'メッセージの受信先へジャンプ';
        await click(p, 'send', 'right');
        await over(p, name);
        const target = new RegExp('^\\d+\\. ' + t(sprite) + ' ');
        return {clip: [frame(p, name), frame(p, target)], pad: 8, marks: [item(p, name), item(p, target)],
            text: [name, '配置練習', '練習相手']};
    }
}
