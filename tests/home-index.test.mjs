import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Script, runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const classic = readFileSync(new URL('../classic.html', import.meta.url), 'utf8');
const registrySource = readFileSync(new URL('../design-system/projects.js', import.meta.url), 'utf8');
const registryMatch = registrySource.match(/const projects=(\[[\s\S]*?\]);/);
assert.ok(registryMatch, 'the shared canonical project registry must exist');
assert.match(html, /src="\.\/design-system\/projects\.js"/);
assert.match(html, /const projects=window\.RIP_PROJECTS;/);
const projects = runInNewContext(registryMatch[1]);

const requiredRoutes = [
  'tools', 'fiction-workspace', 'wheel', 'whenwemeet',
  'school-schedule', 'friends', 'tideborne', 'tide2',
  'vct-scout', 'stock-fights', 'oldasspolitic', 'heatmap',
  'political-grid', 'infrastructure-atlas', 'wanuiv2',
  'nerdcore-prompts', 'music-microscope', 'one-million',
  'algorithm-arena', 'cryptography-museum', '9-11-timeline',
  'belief-atlas', 'melon-jelly', 'dungeon-forge', 'marble-sequencer'
];

test('new homepage has the intended editorial interface', () => {
  for (const id of ['main', 'fluidCanvas', 'featured', 'index', 'projectList', 'filters', 'about', 'searchDialog', 'dialogInput', 'randomProject']) {
    assert.match(html, new RegExp('id="' + id + '"'), id + ' exists');
  }
  assert.match(html, /class="hero-heading"/);
  assert.match(html, /class="featured-grid"/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /href="\.\/classic\.html"/);
  assert.match(html, /aria-label="Search projects"/);
});

test('classic homepage is preserved as a separate functional page', () => {
  assert.match(classic, /data-archive-home/);
  assert.match(classic, /data-folder="tools"/);
  assert.match(classic, /data-folder="experiments"/);
  assert.match(classic, /id="searchDialog"/);
  for (const route of requiredRoutes) {
    assert.ok(classic.includes('href="./' + route + '/"'), route + ' stays linked from classic');
  }
});

test('all public project routes remain in the new index without duplicates', () => {
  assert.ok(projects.length >= 25, 'public project registry does not unexpectedly shrink');
  assert.equal(new Set(projects.map(p => p.p)).size, projects.length);
  assert.equal(new Set(projects.map(p => p.n)).size, projects.length);
  for (const route of requiredRoutes) {
    const path = './' + route + '/';
    assert.ok(projects.some(p => p.p === path), path + ' stays indexed');
    assert.ok(existsSync(new URL('../' + route + '/index.html', import.meta.url)), path + ' exists');
  }
  for (const p of projects) {
    assert.ok(p.n && p.c && p.k.length > 10, p.n + ' has searchable metadata');
  }
});

test('Device Worlds is discoverable in the new index', () => {
  const project=projects.find(p=>p.p==='./device-worlds/');
  assert.ok(project && !project.a);
  assert.equal(project.c,'Experiments');
  assert.ok(existsSync(new URL('../device-worlds/index.html', import.meta.url)));
});

test('every active project has one known topic and each topic has projects', () => {
  const topicList = html.match(/const indexTopics=(\[[\s\S]*?\]);/);
  assert.ok(topicList, 'index has its own topic list');
  const topics = new Map(runInNewContext(topicList[1]));
  assert.equal(topics.size,11);
  const active = projects.filter(project => !project.a);
  assert.deepEqual([...new Set(active.map(project => project.g))].sort(), [...topics.keys()].sort());
  assert.equal(active.find(project => project.n === 'Word Hitlist').g, 'word-games');
  assert.equal(active.find(project => project.n === 'Music Microscope').g, 'audio-video');
  assert.equal(active.find(project => project.n === 'Dungeon Forge').g, 'simulations');
  assert.equal(active.find(project => project.n === 'When We Meet').g, 'planning');
});

test('category tabs keep a single selected tab and a mobile grid', () => {
  assert.match(html, /id="filters" role="tablist"/);
  assert.match(html, /id="projectList"[^>]*role="tabpanel"/);
  assert.match(html, /button\.setAttribute\('aria-selected',String\(selected\)\)/);
  assert.match(html, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(html, /section\.className='project-group'/);
});

test('search, random navigation, previews, and keyboard access are wired', () => {
  assert.match(html, /function renderIndex\(\)/);
  assert.match(html, /function renderSearch\(\)/);
  assert.match(html, /function randomProject\(\)/);
  assert.match(html, /function openSearch\(\)/);
  assert.match(html, /e\.key==='ArrowDown'/);
  assert.match(html, /e\.key==='Enter'/);
  for (const preview of ['infrastructure-atlas', 'music-microscope', 'stock-fights']) {
    assert.ok(html.includes('data-src="./' + preview + '/"'));
  }
  assert.match(html, /IntersectionObserver/);
  assert.match(html, /ResizeObserver/);
});

test('new homepage JavaScript parses', () => {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'inline script present');
  assert.doesNotThrow(() => new Script(match[1]));
});

test('key project descriptions are specific and searchable', () => {
  for (const [name, route, category] of [
    ['Belief Atlas','belief-atlas','Data'],
    ['Stock Fights','stock-fights','Games'],
    ['Political Grid','political-grid','Data'],
    ['Infrastructure Atlas','infrastructure-atlas','Data'],
    ['Music Microscope','music-microscope','Experiments'],
    ['A Day in Messages','9-11-timeline','Data'],
    ['School Schedule','school-schedule','School']
  ]) {
    const p = projects.find(item => item.p === './' + route + '/');
    assert.ok(p, name + ' indexed');
    assert.equal(p.n, name);
    assert.equal(p.c, category);
    assert.ok(p.k.length > 15, name + ' has keywords');
  }
});

test('human-facing project labels are clear, unique, and backwards searchable', () => {
  assert.equal(new Set(projects.map(p => p.d)).size, projects.length);
  for (const p of projects) {
    assert.ok(p.d && p.d.length >= 10, p.n + ' has a human-readable public label');
    assert.ok(p.n && p.k, p.d + ' retains original name and search keywords');
  }
  for (const term of ['Novel Writing & Revision','Group Availability Planner',
      'U.S. Congress Age Explorer','Stock Image Fight Simulator']) {
    assert.ok(projects.some(p => p.d === term), term + ' is listed');
  }
  assert.match(html, /name\.textContent=p\.d\|\|p\.n/);
  assert.match(html, /title\.textContent=p\.d\|\|p\.n/);
});


test('VCT and Tideborne are archived, remain available, and are excluded from the active project index', () => {
  const archived=projects.filter(p=>p.a);
  assert.deepEqual(Array.from(archived,p=>p.p).sort(),['./tide2/','./tideborne/','./vct-scout/','./9-11-timeline/','./one-million/'].sort());
  assert.equal(projects.filter(p=>!p.a).length,projects.length-archived.length);
  assert.match(html,/const activeProjects=projects\.filter\(p=>!p\.a\)/);
  assert.match(html,/const shown=currentFilter==='all'\?activeProjects:activeProjects\.filter/);
  assert.match(html,/: activeProjects;/);
  assert.match(html,/p\.a\?' · Archived'/);
  assert.match(html,/href="\.\/archive\/"/);
  const archive=readFileSync(new URL('../archive/index.html',import.meta.url),'utf8');
  for(const slug of ['vct-scout','tideborne','tide2','9-11-timeline','one-million']){
    assert.ok(archive.includes('href="../'+slug+'/"'),slug+' linked from archive');
    assert.ok(existsSync(new URL('../'+slug+'/index.html',import.meta.url)));
  }
  assert.match(archive,/Retained for reference/);
});
test('Today and ID Card Maker have their own active project routes', () => {
  for (const route of ['today', 'id-card-maker']) {
    assert.ok(projects.some(project => project.p === './' + route + '/' && !project.a));
    assert.ok(existsSync(new URL('../' + route + '/index.html', import.meta.url)));
  }
});

test('Surprise Me navigates only to active pages under the GitHub Pages site root', () => {
  const randomProject = html.match(/function randomProject\(\)\{[\s\S]*?\n\}/)[0];
  const siteRoot = 'https://redslovesgames.github.io/random-info-pages/';
  const active = projects.filter(project => !project.a);
  const routes = [...active, { p: 'https://example.org/' }, { p: '../' }, { p: './' }];
  for (const [index, project] of active.entries()) {
    let destination;
    runInNewContext(randomProject + '; randomProject();', {
      activeProjects: routes,
      Math: { floor: Math.floor, random: () => (index + 0.5) / active.length },
      URL,
      window: { location: { href: siteRoot + 'index.html', assign: url => { destination = url; } } },
    });
    assert.equal(destination, new URL(project.p, siteRoot).href);
  }
});

test('archive notices preserve the original project interfaces', () => {
  const vct=readFileSync(new URL('../vct-scout/index.html',import.meta.url),'utf8');
  const tide=readFileSync(new URL('../tide2/index.html',import.meta.url),'utf8');
  const wiki=readFileSync(new URL('../tideborne/assets/site.js',import.meta.url),'utf8');
  for(const page of [vct,tide,wiki]){
    assert.match(page,/rip-archive-notice/);
    assert.match(page,/archive\/archive-notice\.css/);
  }
  assert.match(vct,/Recommended Play/);
  assert.match(tide,/Fishing Luck/);
  assert.match(wiki,/function header\(\)/);
});

test('the nested Fishing System 2.0 reference is also visibly archived', () => {
  const ref=readFileSync(new URL('../tide2/mechanics-reference.html',import.meta.url),'utf8');
  assert.match(ref,/rip-archive-notice/);
  assert.match(ref,/href="\.\.\/archive\/"/);
  assert.match(ref,/Fishing 2\.0/);
});


test('Shard Market is available in the active index', () => {
  const p=projects.find(item=>item.p==='./shard-fusions/');
  assert.ok(p && !p.a && p.c==='Games');
  assert.ok(existsSync(new URL('../shard-fusions/index.html',import.meta.url)));
  const registry=readFileSync(new URL('../design-system/projects.js',import.meta.url),'utf8');
  assert.match(registry,/Live Shard Fusion Profit Finder/);
});

test('StereoLab sketcher is registered and has independent mobile drawing code', () => {
  const project=projects.find(p=>p.p==='./chirality/');
  assert.ok(project && !project.a && project.c==='School');
  const html=readFileSync(new URL('../chirality/index.html',import.meta.url),'utf8');
  const sketch=readFileSync(new URL('../chirality/draw.js',import.meta.url),'utf8');
  const app=readFileSync(new URL('../chirality/stereolab.js',import.meta.url),'utf8');
  assert.match(html,/src="\.\/draw\.js"/);
  assert.match(sketch,/Solid wedge/);
  assert.match(sketch,/class StereoSketch/);
  assert.match(app,/new window\.StereoSketch/);
  assert.doesNotThrow(()=>new Script(sketch));
  assert.doesNotThrow(()=>new Script(app));
});

test('Deadlock custom analysis is indexed and snapshot metrics are reproducible', () => {
  assert.ok(projects.some(p=>p.p==='./deadlock/' && !p.a));
  const read=p=>readFileSync(new URL('../deadlock/'+p,import.meta.url),'utf8');
  const db=JSON.parse(read('matches.json'));
  const heroes=JSON.parse(read('heroes.json'));
  const ranked=JSON.parse(read('counters.json'));
  assert.equal(db.matches.length,9);
  assert.equal(ranked.rows.length,1892);
  assert.ok(ranked.rows.every(r=>r[2]>=500&&r[3]>=0&&r[3]<=r[2]));
  const subset={value:'all'};
  const script=read('app.js').replace(/init\(\);\s*$/,'');
  const check=runInNewContext(script+`;db=input;heroes=heroData;ranked=rankData;const m=games();const s=summary(meRows(m));const rendered=[overview(m),matchLedger(m),playersPage(m),counterPage(m),draftPage()];document.getElementById('subset').value='even';const empty=overview(games());({s,rendered,empty,even:games().length})`,{input:db,heroData:heroes,rankData:ranked,document:{getElementById:()=>subset}});
  assert.equal(check.s.w,7);
  assert.equal(check.s.k,124);
  assert.equal(check.s.d,56);
  assert.equal(check.s.a,86);
  assert.ok(check.rendered.every(s=>s.length>100));
  assert.equal(check.even,0);
  assert.ok(!check.empty.includes('NaN'));
});

test('duplicate-hero fight club includes every named player and isolates standard benchmarks', () => {
  const read=p=>readFileSync(new URL('../deadlock/'+p,import.meta.url),'utf8');
  const subset={value:'duplicate'};
  assert.match(read('index.html'), /id="subset" value="duplicate"/);
  assert.match(read('index.html'), /\.\.\/design-system\/appearance\.js/);
  const input=JSON.parse(read('matches.json')), heroData=JSON.parse(read('heroes.json')), rankData=JSON.parse(read('counters.json'));
  const names=JSON.parse(read('roster.json')), std=JSON.parse(read('standard.json'));
  const script=read('app.js').replace(/init\(\);\s*$/,'');
  const check=runInNewContext(script+`;db=input;heroes=heroData;ranked=rankData;roster=names;standard=std;
    const ms=games(),ids=distinct(ms),perfect=expandedStats(rowsFor(ms,466310375));
    ({games:ms.length,players:ids.length,perfect,allNamed:ids.every(id=>roster[id]&&standardRow(id)),allDossiers:ids.every(id=>playerDossier(ms,id).includes(esc(account(id)))&&!playerDossier(ms,id).includes('NaN')),rivalries:rivalriesPage(ms),overview:overview(ms)})`,{input,heroData,rankData,names,std,document:{getElementById:()=>subset}});
  assert.equal(check.games,4);
  assert.equal(check.players,9);
  assert.equal(check.perfect.k,47);
  assert.equal(check.perfect.d,0);
  assert.equal(check.perfect.a,18);
  assert.equal(check.perfect.clean,3);
  assert.ok(check.allNamed&&check.allDossiers);
  assert.match(check.overview,/4 of 4 matches/);
  assert.match(check.overview,/Zero deaths/);
  assert.equal((check.overview.match(/class="match-pick"/g)||[]).length,4);
  assert.match(check.overview,/class="selected-match"/);
  assert.match(check.rivalries,/Nemesis matrix/);
});

test('Deadlock match workspace and four-section navigation preserve working analysis', () => {
  const read=p=>readFileSync(new URL('../deadlock/'+p,import.meta.url),'utf8');
  assert.equal((read('index.html').match(/data-tab="/g)||[]).length,4);
  const input=JSON.parse(read('matches.json')),heroData=JSON.parse(read('heroes.json')),rankData=JSON.parse(read('counters.json')),names=JSON.parse(read('roster.json')),std=JSON.parse(read('standard.json'));
  const script=read('app.js').replace(/init\(\);\s*$/,'');
  const result=runInNewContext(script+`;db=input;heroes=heroData;ranked=rankData;roster=names;standard=std;const ms=games(),first=overview(ms);const latest=selectedMatch;selectedMatch=ms[0].id;const earlier=overview(ms);const p=playersPage(ms),r=rivalriesPage(ms),h=heroesPage(ms);heroView='draft';const d=heroesPage(ms);({latest,first,earlier,p,r,h,d,selected: selectedMatch,allProfiles:distinct(ms).every(id=>playerDossier(ms,id).includes(esc(account(id))))})`,{input,heroData,rankData,names,std,document:{getElementById:()=>({value:'duplicate'})}});
  assert.equal(result.latest,149534429);
  assert.equal(result.selected,149478285);
  assert.notEqual(result.first,result.earlier);
  assert.match(result.first,/33:51/);
  assert.match(result.earlier,/21:22/);
  assert.match(result.p,/class="playstyle-plot"/);
  assert.match(result.p,/Head-to-head comparison/);
  assert.match(result.r,/Nemesis matrix/);
  assert.match(result.h,/Counter atlas/);
  assert.match(result.d,/Draft lab/);
  assert.ok(result.allProfiles);
  assert.ok([result.first,result.earlier,result.p,result.r,result.h,result.d].every(x=>!x.includes('NaN')));
});
