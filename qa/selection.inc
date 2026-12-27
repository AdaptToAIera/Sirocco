// Isolated repeatable QA for a reported misidentification: project coordinates, real input/controller and geometry, stub only the renderer.
 const qLabels=()=>[...d.querySelectorAll('#selection .queue [data-cmd]')].map(e=>[e.dataset.cmd,e.title]);
 const ids=()=>[...d.querySelectorAll('#offers button')].map(e=>e.dataset.cmd)
 const name=()=>d.querySelector('#portrait strong')?.textContent
 const aim=(p,y)=>{const a=app.view.project(p,y);app.clickAt({clientX:a.x,clientY:a.y,button:0,pointerType:'mouse'})}
 const strict=process.argv.includes('strict')
 for(const lang of ['sk','cs','en']){
  click('lang');click('lang-'+lang);click('generator');click('level-6');click('size-2');click('layout-1');
  d.getElementById('seedInput').value='621336';click('generate');click('start')
  let g=app.state;g.aiNext=1e7
  const advance=sec=>{for(let i=0;i<sec*20+1;i++)g.step(.05);app.update()}
  const buildReal=(kind,cost)=>{
   const pt=[];for(let z=50;z<=76;z+=2)for(let x=22;x<=44;x+=2)if(g.allowed(kind,{x,z}))pt.push({x,z})
   assert(pt.length>0,kind)
   let before=g.credits;click('build');click('buy-'+kind);assert.equal(app.mode,kind)
   aim(pt[Math.floor(pt.length/2)],0)
   assert.equal(g.credits,before-cost)
   const obj=g.team(0).find(a=>a.type===kind)
   assert(obj&&obj.build>0);advance(obj.build+.25);assert.equal(obj.build,0)
   aim(obj,1.55);assert.equal(app.selected[0],obj.id)
   console.log(lang,'placed and selected',kind,name(),obj.id,obj.hp,'mobile?',obj.mobile)
   return obj
  }
  const academy=buildReal('academy',560)
  assert.equal(academy.mobile,false)
  assert(!g.produce('mortar',academy.id))
  assert(g.hall('mortar')==='factory'&&g.hall('saboteur')==='academy')
  assert(btn('buy-saboteur'))
  assert(!btn('buy-mortar'))
  const bunker=buildReal('bunker',380);assert.equal(bunker.mobile,false)
  const factory=buildReal('factory',600)
  advance(35);app.pick([factory]);click('buy-mortar')
  assert.equal(factory.queue[0].type,'mortar')
  assert.equal(academy.queue.length,0)
  aim(academy,1.55); console.log(lang,'factory launch order pending, selected',name(),JSON.stringify(qLabels()),ids().join('/'))
  const wrong=d.querySelector('#selection .queue [data-cmd="cancel-'+factory.id+'-0"]')
  if(strict){assert(!wrong);assert.deepEqual(ids(),['buy-saboteur'])}
  if(!strict)assert(wrong)
  click('buy-saboteur');assert.equal(academy.queue[0].type,'saboteur')
  assert.equal(factory.queue[0].type,'mortar')
  aim(bunker,1.55);console.log(lang,'bunker',JSON.stringify(qLabels()))
  if(strict)assert.equal(qLabels().length,0)
  const launched=[];const normalDeploy=g.deploy.bind(g)
  g.deploy=(f,type)=>{const v=normalDeploy(f,type);if(v&&!v.team)launched.push([f.type,v.type]);return v}
  advance(15);assert.deepEqual(launched,[['academy','saboteur'],['factory','mortar']]);console.log(lang,'deployment',JSON.stringify(launched))
  const target=g.spawn('scout',1,bunker.x+7,bunker.z)
  const shotCount=kind=>g.bullets.filter(b=>b.type===kind&&b.to===target.id).length
  g.fight(bunker,.05,[target]);g.fight(academy,.05,[target])
  assert.equal(shotCount('bunker'),1);assert.equal(shotCount('academy'),0)
  console.log(lang,'automatic fire confirmed bunker only');
   if(strict){
    const role=()=>d.querySelector('#portrait .purpose')?.textContent
    const queue=()=>qLabels().map(x=>x[0])
    g.credits=7000
    const a2=g.spawn('academy',0,45,79),b=g.spawn('barracks',0,59,80),f2=g.spawn('factory',0,49,85)
    app.pick([a2]);assert.equal(ids().join(), 'buy-saboteur');assert(!btn('plant-auto'))
    const words=role();assert(words?.match(/sabot/i), words)
    a2.build=8;const balance=g.credits;click('buy-saboteur');assert.equal(g.credits,balance)
    assert.equal(a2.queue.length+academy.queue.length,0);a2.build=0
    click('buy-saboteur');app.update();assert.equal(a2.queue[0]?.type,'saboteur')
    app.pick([b]);assert.deepEqual(ids(),['buy-rifle','buy-lancer']);assert.equal(queue().length,0);assert(!btn('plant-auto'))
    click('buy-lancer');app.update()
    assert.equal(queue().join(),'cancel-'+b.id+'-0')
    app.pick([factory]);click('buy-mortar');app.update();assert(queue().length===1)
    click('plant-'+f2.id);assert.equal(queue().length,0);click('buy-tank');app.update();assert.equal(f2.queue[0].type,'tank')
    click('plant-auto');assert.equal(g.factoryId,null);assert.equal(queue().length,4);assert(qLabels().every(p=>p[1].split(' · ').length===3))
    console.log(lang,'global',JSON.stringify(qLabels()))
    app.pick([academy]);assert.equal(role(),words);assert(!btn('plant-auto'));assert.equal(queue().length,0)
    click('units');assert.equal(ids().length,5);assert(btn('plant-auto'));click('build');assert.equal(ids().length,8)
    assert(btn('buy-academy').title.includes(words));assert(!d.querySelector('[title*="undefined"]'))
    app.pick([bunker]);assert.equal(queue().length,0);assert(btn('buy-bunker').title.includes(role()))
    const def=role();assert(def && def!==words)
    app.pick([a2]);click('cancel-'+a2.id+'-0');assert.equal(a2.queue.length,0);assert.equal(factory.queue.length,1);assert.equal(b.queue.length,1)
    console.log(lang,words,def,'| 2 factories, 2 academies, barracks, bunker, construction, Auto, cancellation and switching tabs PASS')
   }
   click('pause');click('again')
 }
 console.log('PASS')
})().catch(err=>{console.error(err);process.exitCode=1})
