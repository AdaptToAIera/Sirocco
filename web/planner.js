export function planner({seed,size,level,diff,north,terrain,bonus},t,button){
  const active=(value,current)=>value===current?'active':'';
  const segment=(cmd,label,value,current)=>button(cmd,label,label,'plan-seg '+active(value,current)).replace('<button','<button aria-pressed="'+(value===current?'true':'false')+'"');
  const mode=(n,label)=>{const pressed=active(n,level)?'true':'false';return button('level-'+n,(n?'<b>0'+n+'</b> ':'')+label,label,'plan-mode '+active(n,level)).replace('<button','<button aria-pressed="'+pressed+'"')};
  const goal=(n)=>segment('goal-'+n,t('goal'+n),n,bonus);
  return '<div class="plan">'
    +'<section class="plan-mapCol">'
      +'<canvas id="scanMap" class="plan-map" width="432" height="312" role="img" aria-label="'+t('mapSize')+'"></canvas>'
      +'<div class="plan-legend">'
        +'<span class="plan-legendItem"><i class="plan-hqDot"></i>'+t('hqMark')+'</span>'
        +'<span class="plan-legendItem"><i class="plan-oreDiamond"></i>'+t('oreMark')+'</span>'
        +'<span class="plan-legendItem"><i class="plan-siteDot"></i>'+t('siteMark')+'</span>'
      +'</div>'
      +'<span id="scanInfo" class="plan-scanInfo"></span>'
      +'<div class="plan-seedRow">'
        +'<label class="plan-seedLabel" for="seedInput">'+t('seed')+'</label>'
        +'<input id="seedInput" class="plan-seedInput" type="number" min="1" max="999999" step="1" value="'+seed+'">'
        +button('shuffle',t('shuffle'),t('shuffle'),'plan-shuffle')
      +'</div>'
      +'<div class="plan-briefing">'+t(level===2&&bonus===1?'op2x':'op'+level)+(level===6?'<span class="plan-briefingBonus">'+t('warOre')+' '+[8000,16000,28000][size].toLocaleString('fr-FR')+'</span>':'')+(level>0&&bonus>0&&!(level===2&&bonus===1)?'<span class="plan-briefingBonus">+ '+t(bonus===1?'needSites':'needBase')+'</span>':'')+'</div>'
    +'</section>'
    +'<section class="plan-controls">'
      +'<div class="plan-control">'
        +'<span class="plan-label">'+t('chooseMode')+'</span>'
        +button('level-6',t('war'),t('war'),'plan-mode longWar '+active(6,level)).replace('<button','<button aria-pressed="'+(level===6?'true':'false')+'"')
        +'<details'+(level!==6?' open':'')+'>'
        +'<summary>'+t('shortModes')+'</summary>'
        +'<div class="plan-modeGrid">'
          +mode(0,t('campaign'))
          +mode(1,t('story1'))
          +mode(2,t('story2'))
          +mode(3,t('story3'))
          +mode(4,t('story4'))
          +mode(5,t('story5'))
        +'</div>'
        +'</details>'
      +'</div>'
      +'<div class="plan-control">'
        +'<span class="plan-label">'+t('mapSize')+'</span>'
        +'<div class="plan-segGrid">'
          +segment('size-0',t('size0'),0,size)
          +segment('size-1',t('size1'),1,size)
          +segment('size-2',t('size2'),2,size)
        +'</div>'
      +'</div>'
      +'<div class="plan-control">'
        +'<span class="plan-label">'+t('ground')+'</span>'
        +'<div class="plan-segGrid">'
          +segment('layout-0',t('terrain0'),0,terrain)
          +segment('layout-1',t('terrain1'),1,terrain)
          +segment('layout-2',t('terrain2'),2,terrain)
        +'</div>'
      +'</div>'
      +'<div class="plan-control">'
        +'<span class="plan-label">'+t('threat')+'</span>'
        +'<div class="plan-segGrid">'
          +segment('depth-0',t('easy'),0,diff)
          +segment('depth-1',t('normal'),1,diff)
          +segment('depth-2',t('hard'),2,diff)
        +'</div>'
      +'</div>'
      +(level>0
        ?'<div class="plan-control">'
          +'<span class="plan-label">'+t('extra')+'</span>'
          +'<div class="plan-segGrid">'+goal(0)+goal(1)+goal(2)+'</div>'
        +'</div>'
        :'')
      +(level===5
        ?'<div class="plan-control">'
          +'<span class="plan-label">'+t('lane')+'</span>'
          +'<div class="plan-segGrid">'
            +segment('way-0',t('south'),false,north)
            +segment('way-1',t('north'),true,north)
          +'</div>'
        +'</div>'
        :'')
      +'<div class="plan-actions">'
        +button('classic',t('classic'),t('classic'),'plan-classic')
        +button('generate',t(level>0?'runSingle':'generate'),t(level>0?'runSingle':'generate'),'cta plan-generate')
      +'</div>'
      +'<div class="plan-genHelp">'+t('genHelp')+'</div>'
    +'</section>'
  +'</div>';
}
