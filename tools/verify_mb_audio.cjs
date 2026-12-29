// From the repository root, run node tools/verify_mb_audio.cjs
// Verify Reader placement and deep links against the published Hebrew text, without requesting audio.
const {readFileSync} = require('node:fs');
const {gunzipSync} = require('node:zlib');
const {strict: assert} = require('node:assert');
const vm = require('node:vm');
const file = name => readFileSync(name, 'utf8');
const json = name => JSON.parse(file(name));
const pages = new Map(), shards = new Map(), recordings = new Map();
for (let n = 1; n <= 697; n++) {
  const {blocks} = JSON.parse(gunzipSync(readFileSync('data/pages/mb-oc-' + n + '.json.gz')));
  const byAnchor = new Map();
  let parent = 0;
  for (const block of blocks) {
    const key = block.match(/<p[^>]* data-a="([sk]\d+)"/)?.[1];
    if (!key || key === 'k0') continue;
    if (key.startsWith('s')) parent = Number(key.slice(1));
    assert(parent && !byAnchor.has(key), 'Invalid anchor ' + n + '/' + key);
    byAnchor.set(key,parent);
  }
  pages.set(n,byAnchor);
}
for (let i = 0; i < 28; i++) {
  const path = 'data/mb-audio/' + i + '.json', list = json(path);
  shards.set(path, list);
  assert.equal(list.length,new Set(list.map(r=>r[8])).size);
  for (const r of list) {
    const [s,f,e,g,k,j,kind,,id] = r;
    assert(s <= e && s <= 25*(i+1) && e > 25*i);
    if (f) assert(pages.get(s).has('s'+f));
    if (g) assert(pages.get(e).has('s'+g));
    if (kind >= 0) assert.match(id,/^[a-f0-9]{20}$/);
    if (recordings.has(id)) assert.deepEqual(recordings.get(id), r);
    recordings.set(id,r);
    const extra = r.at(-1);
    if (extra?.u) {
      assert.equal(s,e); assert.equal(f,g);
      assert.deepEqual([...pages.get(s)].filter(([a,v])=>v===f && a.startsWith('k')), [['k'+extra.u,f]]);
    }
    if (k) assert(s === e && f === g && j >= k);
    for (const [n,a,x,y] of (k ? [[s,f,k,j]] : extra?.p || [])) {
      assert(n >= s && n <= e && x > 0 && y >= x);
      assert((n !== s || f && a >= f) && (n !== e || g && a <= g));
      for (let i=x; i<=y; i++) assert.equal(pages.get(n).get('k'+i),a);
    }
  }
}
for (const [id,r] of recordings) {
  for (let i=Math.floor((r[0]-1)/25); i<=Math.floor((r[2]-1)/25); i++)
    assert(shards.get('data/mb-audio/'+i+'.json').some(a=>a[8]===id));
}
const elements = {};
const make = () => ({classList:{add(){}}, setAttribute(){}, focus(){}, addEventListener(k,fn){this[k]=fn},
  replaceChildren(c){this.content=c}, insertAdjacentHTML(_,html){this.innerHTML=html+this.innerHTML}});
const host = {isConnected:true,querySelectorAll(){return this.ps}};
const ctx = {location:{hash:''}, getJSON:async path=>shards.get(path), document:{createElement:make,querySelectorAll:()=>host.ps},
  $:k=>elements[k]??=make(), esc:String, SHP:{}, shpKey:String,shpGet:()=>0,shpFmt:String};
const guard = file('etb.js').split('\n').filter(l=>/^function (shlMBPage|shpAllowed)\(/.test(l)).join('\n');
const ui = vm.runInNewContext(guard+'\n'+file('mb-audio.js')+'\nmbAudio',ctx);
const totals = {recordings:recordings.size,simanim:0,seifButtons:0,skButtons:0,links:0};
function check(html) {
  assert(!/drive\.google|download=/.test(html));
  for (const m of html.matchAll(/(?:href|data-shu)="#\/read\/oc\/mb\/(\d+)(?:\/([sk]\d+))?"/g)) {
    totals.links++;
    assert(pages.has(+m[1]) && (!m[2] || pages.get(+m[1]).has(m[2])),m[0]);
  }
}
(async()=>{
  for (const [n,anchors] of pages) {
    ctx.location.hash = '#/read/oc/mb/'+n;
    const list = shards.get('data/mb-audio/'+Math.floor((n-1)/25)+'.json').filter(r=>r[0]<=n && n<=r[2]);
    const expected = new Map();
    function add(k,id) {
      if (!expected.has(k)) expected.set(k,new Set());
      expected.get(k).add(id);
    }
    for (const r of list) {
      const [s,,, ,x,y,kind,,id] = r, extra = r.at(-1);
      if (x && n===s) for(let k=x;k<=y;k++) add(k,id);
      if (extra?.u) add(extra.u,id);
      for (const [p,,a,b] of extra?.p||[]) if(p===n) for(let k=a;k<=b;k++) add(k,id);
    }
    host.ps = [...anchors.keys()].map(a=>({dataset:{a},querySelector(){return this.btn},prepend(b){this.btn=b},append(b){this.btn=b}}));
    await ui.attach(host,n);
    const all=make();all.isConnected=true;
    assert(await ui.all(all,n));
    assert.equal((all.innerHTML.match(/data-src="/g)||[]).length,list.length);
    check(all.innerHTML);
    for(const p of host.ps) {
      const key=p.dataset.a, k=key.startsWith('k') ? Number(key.slice(1)) : 0;
      if(k) assert.equal(!!p.btn,expected.has(k),n+'/'+key);
      if(!p.btn) continue;
      p.btn.click();
      const html=elements['#noteBody'].content.innerHTML;
      check(html);
      if(k) {
        totals.skButtons++;
        const actual = [...html.matchAll(/data-src="(?:mb:)?([^"]+)"/g)].map(m=>m[1]);
        assert.deepEqual(new Set(actual),expected.get(k));
        assert.equal(actual.length,expected.get(k).size);
        for(const m of html.matchAll(/data-shu="([^"]+)"/g)) assert.equal(m[1],ctx.location.hash+'/'+key);
      } else totals.seifButtons++;
    }
    totals.simanim++;
  }
  for(const w of ['sa','ah','kh','harav','bh']) {
    ctx.location.hash='#/read/oc/'+w+'/1';
    assert.equal(ctx.shpAllowed('#/read/oc/mb/1/k2'),false);
    const p={dataset:{a:'s1'},querySelector(){},append(){assert.fail('Wrong tab')}};
    host.ps=[p]; await ui.attach(host,1);
    assert.equal(await ui.all({isConnected:true},1),false);
  }
  console.log(totals);
})().catch(e=>{console.error(e);process.exitCode=1});
