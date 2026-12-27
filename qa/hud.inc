 assert(d.getElementById('loading').hidden)
 const title=()=>app.nowTrack()
 let time=20000
 Object.defineProperty(globalThis,'performance',{value:{now:()=>time},configurable:true})
 const tick=(ms=1)=>{time+=ms;app.loop(time)}
 const find=k=>d.querySelector('#dialog [data-cmd="'+k+'"]')
 const change=k=>{assert(find(k),'dialog: '+k);find(k).click()}
 const check=()=>assert(!d.body.textContent.match(/undefined|NaN|war[A-Z]|saboteurTip|op6|technology|needsHall/))
 for (const lang of ['sk','cs','en']){
  click('lang');change('lang-'+lang);click('generator')
  assert.equal(find('level-6').getAttribute('aria-pressed'),'true')
  change('size-2');change('goal-1');change('depth-1');change('layout-2');check()
  change('generate');let g=app.state
  assert(g.war);assert.equal(g.campaign.bonus,1);assert.equal(g.W,396)
  assert.equal(d.querySelectorAll('#offers .item').length,8)
  check();click('start');tick()
  assert.equal(btn('tune').textContent.trim(),'AUTO');assert.equal(title(),__PI_ALBUM__[0].restTitle)
  for(const n of ['Irid','1','2','3','4','5','AUTO']){click('tune');assert.equal(btn('tune').textContent.trim(),n);assert(d.querySelector('#modal').hidden);check()}
  const power=g.own('power')[0];app.pick([power]);assert(btn('upgrade').textContent.includes('120'));click('upgrade')
  assert(btn('upgrade').disabled);assert.equal(power.upLeft,20)
  for(let i=0;i<405;i++)g.step(.05)
  app.update();assert.equal(power.tier,2);assert(btn('upgrade').textContent.includes('204'));click('upgrade')
  for(let i=0;i<805;i++)g.step(.05)
  app.update();assert.equal(power.tier,3);assert.equal(btn('upgrade').textContent,'III');assert(btn('upgrade').disabled)
  g.credits=7000
  for(const [hall,unit] of [['factory','miner'],['barracks','lancer'],['academy','saboteur']]){
   const f=g.spawn(hall,0,45,79),b=g.spawn(hall,0,59,80)
   app.pick([b]);assert(btn('buy-'+unit));click('buy-'+unit);app.update()
   assert.equal(f.queue.length,0);assert.equal(b.queue[0].type,unit)
   click('cancel-'+b.id+'-0');assert.equal(b.queue.length,0)
   click('buy-'+unit);app.update();check()
  }
  for(const name of ['saboteur','wall','bunker','barracks','academy']){let u=g.spawn(name,0,65,56);app.pick([u]);tick(80);check()}
  click('help');check();change('resume')
  click('pause');change('save');click('pause');change('load')
  g=app.state;assert(g.war);assert.equal(g.own('power')[0].tier,3)
  assert.equal(g.own('academy').find(h=>h.queue.length).queue[0].type,'saboteur')
  g.time=239;tick();assert.equal(title(),__PI_ALBUM__[0].restTitle)
  g.emit('shot',g.own('hq')[0]);tick();assert.equal(title(),__PI_ALBUM__[0].fightTitle)
  g.time=241;tick(3500);assert.equal(title(),__PI_ALBUM__[0].fightTitle)
  tick(8600);assert.equal(title(),__PI_ALBUM__[1].restTitle)
  click('tune');click('tune');g.time=730;tick();assert.equal(title(),__PI_ALBUM__[0].restTitle)
  for(let i=0;i<5;i++)click('tune');tick();assert.equal(title(),__PI_ALBUM__[3].restTitle)
  click('pause');change('again');assert(app.state.war);check()
  console.log('PASS | '+lang+' · long generator, 8 offers, three tiers, 3 halls and queues, save, restore, retry, radio cycle, 240s, deferred combat switch, manual override')
 }
})().catch(err=>{console.error(err);process.exitCode=1})
