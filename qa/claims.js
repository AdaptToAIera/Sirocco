import {Game} from '../web/sim.js';
import assert from 'node:assert/strict';

function setup() {
  const g = new Game(2, 1);
  g.started = true;
  g.list = g.list.filter(u => u.team !== 1 && u.type !== 'miner');
  return g;
}
for (const [type, limit] of [['rifle', 4.1], ['scout', 8.1]]) {
  const g = setup();
  const relay = g.team(2)[0];
  const idle = g.team(2)[0];
  for (let t = 0; t < 10; t += .05) {
    g.step(.05);
    assert.equal(idle.progress, 0);
  }
  const unit = g.own(type)[0];
  unit.x = relay.x + 4;
  unit.z = relay.z;
  for (let t = 0; t < limit; t += .05) g.step(.05);
  assert.equal(relay.progress, 1);
  assert.equal(g.credits, 2200);
  assert.equal(unit.x, relay.x + 4);
  assert.equal(unit.z, relay.z);
  for (let t = 0; t < 10; t += .05) g.step(.05);
  assert.equal(g.credits, 2200);
  assert.equal(relay.progress, 1);
}
{
  const g = setup();
  const post = g.sites[2];
  const rifle = g.own('rifle')[0];
  rifle.x = post.x;
  rifle.z = post.z;
  for (let t = 0; t < 4.2; t += .05) g.step(.05);
  assert.equal(post.claimed, true);
  let spot;
  for (let r = 8; r <= 15 && !spot; r += 1) {
    for (let a = 0; a < 6.283185307179586; a += .1) {
      const p = {x: post.x + Math.cos(a) * r, z: post.z + Math.sin(a) * r};
      if (g.allowed('tower', p)) { spot = p; break; }
    }
  }
  assert.ok(spot);
  const before = g.credits;
  g.build('tower', spot);
  assert.equal(g.credits, before - 320);
}