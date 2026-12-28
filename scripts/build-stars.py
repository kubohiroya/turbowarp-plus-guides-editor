"""Rebuild the two extension-free Scratch 3 exercises deterministically, in Japanese and English."""
import hashlib
import json
import zipfile
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1]/'docs'
OUT = DOCS/'programming'
# 作品の中の言葉の英訳。ページの訳（story/locales/en/practice/pages.yml）と同じ言葉を使う。
ENGLISH = {'得点': 'score', '目標': 'goal', '記録': 'record', '星': 'Star', '夜の山': 'night hills', '★　SPACE　★': '★ SPACE ★',
           'スペースで星を集めよう': 'Press Space to collect stars', '星を1個取る': 'get 1 star'}
assets = {}


def translate(value):
    """辞書とリストの中の、対訳表にある文字列を全部置き換える。"""
    if isinstance(value, dict):
        return {key: translate(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [translate(item) for item in value]
    return ENGLISH.get(value, value) if isinstance(value, str) else value


def costume(label, width, height, shapes):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">{shapes}</svg>'.encode()
    key = hashlib.md5(svg, usedforsecurity=False).hexdigest()
    assets[key+'.svg'] = svg
    return dict(assetId=key, name=label, dataFormat='svg', md5ext=key+'.svg',
                bitmapResolution=1, rotationCenterX=width//2, rotationCenterY=height//2)


def scene(sign):
    sky = '<rect width="480" height="360" fill="#102845"/>'
    sky += ''.join(f'<circle cx="{i*37%471}" cy="{i*i*41%350}" r="{1+i%2}" fill="#91bdda"/>' for i in range(36))
    sky += '<path fill="#1b485f" d="M0 305L82 243L153 307L245 207L372 294L458 250L480 269V360H0Z"/>'
    sky += '<path fill="#28746f" d="M0 295Q120 360 247 299T480 306V360H0Z"/>'
    sky += '<text x="240" y="325" text-anchor="middle" fill="white" font-family="sans-serif" font-size="19">'+sign+'</text>'
    return costume('夜の山',480,360,sky)


def create(bug, english=False):
    assets.clear()
    sign = '★　SPACE　★'
    def target(name, stage, look):
        return dict(isStage=stage, name=name, variables={}, lists={}, broadcasts={}, blocks={}, comments={},
                    currentCostume=0,costumes=[look],sounds=[],volume=100,layerOrder=0 if stage else 1)
    stage=target('Stage',True,scene(ENGLISH[sign] if english else sign))
    stage.update(variables={'score':['得点',0],'limit':['目標',3]},lists={'log':['記録',[]]},
                 tempo=60,videoTransparency=50,videoState='off',textToSpeechLanguage=None)
    star=target('星',False,costume('星',88,88,
        '<path fill="#ffcf45" stroke="#fff1ad" stroke-width="4" d="M44 4L56 30L84 34L63 55L69 83L44 69L19 83L25 55L4 34L32 30Z"/><path stroke="#452f44" stroke-width="4" stroke-linecap="round" fill="none" d="M34 41v4M54 41v4M38 52q6 7 12 0"/>'))
    star.update(visible=True,x=0,y=0,size=100,direction=90,draggable=False,rotationStyle='all around')
    blocks=star['blocks']
    score={'VARIABLE':['得点','score']}
    log={'LIST':['記録','log']}
    def block(id,op,parent=None,nxt=None,inputs=None,fields=None,x=40,y=40,**more):
        b=dict(opcode=op,next=nxt,parent=parent,inputs=inputs or {},fields=fields or {},
               shadow=False,topLevel=parent is None)
        if parent is None:
            b.update(x=x,y=y)
        b.update(more)
        blocks[id]=b
    def num(n):
        return [1,[4,str(n)]]
    block('flag','event_whenflagclicked',nxt='zero')
    block('zero','data_setvariableto','flag','goal',{'VALUE':num(0)},score)
    block('goal','data_setvariableto','zero','clear',{'VALUE':num(3)},{'VARIABLE':['目標','limit']})
    block('clear','data_deletealloflist','goal','ready',fields=log)
    block('ready','looks_say','clear',inputs={'MESSAGE':[1,[10,'スペースで星を集めよう']]})
    block('key','event_whenkeypressed',nxt='play',fields={'KEY_OPTION':['space',None]},y=310)
    block('play','control_if','key',inputs={'CONDITION':[2,'less'],'SUBSTACK':[2,'call']})
    block('less','operator_lt','play',inputs={'OPERAND1':[3,[12,'得点','score'],[10,'']],
                                               'OPERAND2':[3,[12,'目標','limit'],[10,'']]})
    proc=dict(tagName='mutation',children=[],proccode='星を1個取る',argumentids='[]',warp='false')
    block('call','procedures_call','play','save',mutation=proc)
    block('save','data_addtolist','call','dance',{'ITEM':[3,[12,'得点','score'],[10,'']]},log)
    block('dance','control_repeat','save','say',{'TIMES':[1,[6,'12']],'SUBSTACK':[2,'spin']})
    block('spin','motion_turnright','dance',inputs={'DEGREES':num(30)})
    block('say','looks_say','dance',inputs={'MESSAGE':[3,[12,'得点','score'],[10,'']]})
    block('define','procedures_definition',nxt='first',inputs={'custom_block':[1,'proto']},x=435)
    block('proto','procedures_prototype','define',shadow=True,
          mutation=dict(proc,argumentnames='[]',argumentdefaults='[]'))
    block('first','data_changevariableby','define','extra' if bug else None,{'VALUE':num(1)},score)
    if bug:
        block('extra','data_changevariableby','first',inputs={'VALUE':num(1)},fields=score)
    monitors=[]
    for id,label,x,y in [('score','得点',10,10),('limit','目標',10,46),('log','記録',354,10)]:
        islist=id=='log'
        monitors.append(dict(id=id, mode='list' if islist else 'default',
            opcode='data_listcontents' if islist else 'data_variable',
            params={'LIST' if islist else 'VARIABLE':label},spriteName=None,
            value=[] if islist else 0,width=112 if islist else 0,height=160 if islist else 0,
            x=x,y=y,visible=True,sliderMin=0,sliderMax=100,isDiscrete=True))
    project=dict(targets=[stage,star],monitors=monitors,extensions=[],meta={'semver':'3.0.0','vm':'0.2.0','agent':'Pura and Moko'})
    name='stars.sb3' if bug else 'stars-fixed.sb3'
    out=OUT
    if english:
        project=translate(project)
        out=DOCS/'en/programming'
        out.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(out/name,'w') as z:
        for path,body in {'project.json':json.dumps(project,ensure_ascii=False),**assets}.items():
            z.writestr(zipfile.ZipInfo(path),body,compress_type=zipfile.ZIP_DEFLATED)


if __name__=='__main__':
    for english in (False, True):
        create(True, english)
        create(False, english)
