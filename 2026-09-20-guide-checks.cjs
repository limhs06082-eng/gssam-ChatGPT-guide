/* Runs the actual lesson data and guide application with a minimal DOM in node:vm.
   Checks state/rendered markup/event handling, not real browser layout or storage permissions. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const KEY = 'gssam-guide-progress-v1';
const files = ['2026-09-20-lessons.js', '2026-09-20-foundations.js', '2026-09-21-chat-practice.js', '2026-09-22-chat-completion.js', '2026-09-21-work-practice.js', '2026-09-22-work-completion.js', '2026-09-21-codex-practice.js', '2026-09-21-codex-basics.js', '2026-09-21-codex-maintenance.js', '2026-09-28-service-lessons.js', '2026-11-07-feature-additions.js', '2026-11-23-codex-additions.js', '2026-11-30-updates.js', '2026-12-08-updates.js', '2026-12-08-research-update.js', '2026-12-08-examples.js', '2026-12-17-updates.js', '2026-09-20-guide.js'];
const sources = files.map(file => fs.readFileSync(path.join(__dirname, file), 'utf8'));
// Single learning order: preparation lessons precede the practice that needs them. Home, map, sidebar and prev/next must all follow it.
const ORDER = {start:['choose','setup','prompt','privacy'], chat:['chat','followup','files','clues','images','imagegen','search','projects','teaching'], work:['environment','brief','work','redirect','compare','documents','review','reuse','dots'], codex:['workspace','folders','run','codex','plan','modify','changes','debug','backup','publish'], service:['savebackup','git','github','repository','gitpush','localdata','datatransfer','server','apilocal','database','dbdesign','crud','login','permissions','railway','envvars','postgres','operations']};
const ALL = Object.values(ORDER).flat();
const rowsOf = (html, group) => [...html.match(new RegExp('<section class="course-group" data-group="'+group+'">([\\s\\S]*?)<\\/section>'))[1].matchAll(/<(a|div)\b[^>]*class="course-row (published|planned)[^"]*"[^>]*>[\s\S]*?<\/\1>/g)].map(m=>m[0]);

function setup(saved, hash = '#/') {
  const data = new Map(saved === undefined ? [] : [[KEY, JSON.stringify(saved)]]);
  const handlers = {}, windowHandlers = {}, nodes = new Map();
  class Element {
    constructor(attrs = {}) {
      this.attrs = attrs; this.dataset = {}; this.events = {}; this.value = ''; this.innerHTML = ''; this.textContent = '';
      for (const [k,v] of Object.entries(attrs)) if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-([a-z])/g, (_,c) => c.toUpperCase())] = v;
      const classes = new Set((attrs.class || '').split(' '));
      this.classList = {add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c), toggle(c, force) { const value = force ?? !classes.has(c); value ? classes.add(c) : classes.delete(c); return value; }};
    }
    setAttribute(k,v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    hasAttribute(k) { return Object.hasOwn(this.attrs,k); }
    removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(k,fn) { this.events[k] = fn; }
    closest() { return this; }
    focus() {} scrollIntoView() {} after() {}
    showModal() { this.open = true; } close() { this.open = false; }
    get hash() { return this.attrs.href || ''; }
  }
  for (const sel of ['#main','#toast','.site-header','.top-nav','.mobile-menu','#search-dialog','#search-input','#search-results']) nodes.set(sel, new Element());
  const main = nodes.get('#main');
  const parse = (html, tag) => [...html.matchAll(new RegExp('<'+tag+'\\b([^>]*)>', 'g'))].map(m => {
    const attrs = Object.fromEntries([...m[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(a => [a[1],a[2] ?? '']));
    return new Element(attrs);
  });
  let dynamic = {};
  const refresh = () => { dynamic = {complete: parse(main.innerHTML,'button').find(e => e.hasAttribute('data-complete')), links: parse(main.innerHTML,'a'), sidebar: new Element()}; };
  const document = {
    documentElement: {style: {}},
    querySelector(sel) { if (nodes.has(sel)) return nodes.get(sel); if(sel === '[data-complete]') return dynamic.complete || null; if(sel === '.sidebar-note') return main.innerHTML.includes('sidebar-note') ? dynamic.sidebar : null; return null; },
    querySelectorAll(sel) { if(sel === '.lesson-sidebar .sidebar-link') return (dynamic.links || []).filter(e => e.classList.contains('sidebar-link')); return []; },
    addEventListener: (name,fn) => handlers[name] = fn,
    getElementById: () => null,
    createElement: () => new Element()
  };
  const scrolls = [];
  const window = {scrollY:0, scrollTo() { scrolls.push(document.documentElement.style.scrollBehavior); }, addEventListener: (name,fn) => windowHandlers[name] = fn};
  const location = {hash};
  const context = vm.createContext({document,window,location,URLSearchParams,console,localStorage:{getItem:k => data.get(k) ?? null,setItem:(k,v) => data.set(k,v)},setTimeout:() => 1,clearTimeout() {},requestAnimationFrame:fn => fn()});
  sources.forEach((source,i) => vm.runInContext(source,context,{filename:files[i]}));
  refresh();
  return {
    html: () => main.innerHTML,
    saved: () => JSON.parse(data.get(KEY) || 'null'),
    lessons: window.GUIDE_LESSONS,
    win: window,
    route(hash) { location.hash=hash; windowHandlers.hashchange(); refresh(); },
    async complete() { assert.ok(dynamic.complete,'Rendered completion button exists'); await handlers.click({target:dynamic.complete}); return dynamic.complete; },
    search(query) { nodes.get('#search-input').value=query; nodes.get('#search-input').events.input(); return nodes.get('#search-results').innerHTML; },
    storage(value) { windowHandlers.storage({key:KEY,newValue:JSON.stringify(value)}); },
    sidebar: () => dynamic.sidebar.innerHTML,
    dialog: () => nodes.get('#search-dialog'),
    buttons: () => parse(main.innerHTML,'button'),
    async click(el) { await handlers.click({target:el}); refresh(); },
    raw: key => data.get(key) ?? null,
    scrolls,
    rootScrollBehavior: () => document.documentElement.style.scrollBehavior
  };
}

const tests = [];
function test(name, fn) { tests.push([name,fn]); }
test('Legacy progress through twenty-two lessons survive service extension upgrade and resume at the next unfinished lesson', () => {
  // expected = first lesson in ORDER after the most recently completed one that is not yet completed
  for (const [saved,expected] of [[{completed:['chat','work'],last:'work'},'redirect'], [{completed:['chat','work','privacy','prompt'],last:'privacy'},'followup'], [{completed:['choose','setup','prompt','privacy','chat','files','search','projects','work','codex'],last:'projects'},'plan'], [{completed:['choose','setup','prompt','privacy','chat','files','search','projects','work','compare','documents','review','codex'],last:'review'},'plan'], [{completed:['choose','setup','prompt','privacy','chat','files','search','projects','work','compare','documents','review','codex','plan','debug','publish'],last:'publish'},'savebackup'], [{completed:['choose','setup','prompt','privacy','chat','files','search','projects','work','compare','documents','review','codex','workspace','folders','plan','run','debug','publish'],last:'run'},'savebackup'], [{completed:['choose','setup','prompt','privacy','chat','files','search','projects','work','compare','documents','review','codex','workspace','folders','plan','run','modify','debug','changes','backup','publish'],last:'backup'},'savebackup']]) {
    const app=setup(saved);
    const banner=app.html().match(/<section class="progress-banner"[\s\S]*?<\/section>/);
    assert.ok(banner,'Home shows the progress banner for returning learners');
    assert.ok(banner[0].includes(saved.completed.length+'/50 완료'));
    assert.ok(banner[0].includes('href="#/lesson/'+expected+'"'),'Banner recommends '+expected+' for '+JSON.stringify(saved));
    assert.deepEqual(app.saved(),saved);
    app.route('#/lesson/'+saved.last);
    assert.deepEqual(app.saved(),saved);
  }
});
test('Existing basic-course progress persists and resumes in the optional extension',()=>{
 const legacy=Object.values(ORDER).slice(0,4).flat();
 const app=setup({completed:legacy,last:'publish'});
 assert.deepEqual(app.saved().completed,legacy);
 assert.match(app.html(),/32\/50 완료/);
 assert.ok(app.html().includes('href="#/lesson/savebackup"'));
 app.route('#/service');
 assert.match(app.html(),/선택 확장 18편/);
 assert.equal((app.html().match(/class="course-row published"/g)||[]).length,18);
});

test('All four foundations render real content and consecutive previous/next links', () => {
  const app=setup();
  const sequence=['choose','setup','prompt','privacy'];
  sequence.forEach((key,i) => {
    app.route('#/lesson/'+key);
    assert.ok(app.html().includes(app.lessons[key].title));
    assert.match(app.html(),/오늘의 완성 목표/);
    assert.doesNotMatch(app.html(),/undefined|이 페이지는 찾을 수 없어요/);
    const nav=app.html().match(/<nav class="lesson-nav"[\s\S]*?<\/nav>/)[0];
    assert.ok(nav.includes('href="'+(i===0?'#/start':'#/lesson/'+sequence[i-1])+'"'));
    assert.ok(nav.includes('href="#/lesson/'+(sequence[i+1] || 'chat')+'"'));
  });
});
test('Learning map exposes exactly forty-nine usable lessons and no prepared topics', () => {
  const app=setup(undefined,'#/courses');
  assert.equal((app.html().match(/class="course-row published[^"]*"/g)||[]).length,50);
  assert.equal((app.html().match(/class="course-row planned"/g)||[]).length,0);
  for(const key of ['choose','setup','prompt','privacy','chat','followup','clues','files','images','imagegen','search','projects','teaching','work','environment','brief','compare','documents','redirect','review','reuse','codex','workspace','folders','plan','run','modify','debug','changes','backup','publish']) assert.ok(app.html().includes('href="#/lesson/'+key+'"'));
  const rows=rowsOf(app.html(),'chat');
  assert.equal(rows.length,9);
  rows.forEach((row,i)=> assert.ok(row.includes('href="#/lesson/'+ORDER.chat[i]+'"'),'chat row '+i+' is '+ORDER.chat[i]));
});
test('New completion persists through restart, cancellation persists, old completions remain', async () => {
  let app=setup({completed:['chat','work','privacy','prompt'],last:'privacy'},'#/lesson/reuse');
  const button=await app.complete();
  assert.equal(button.getAttribute('aria-pressed'),'true');
  assert.deepEqual(app.saved(),{completed:['chat','work','privacy','prompt','reuse'],last:'reuse'});
  app=setup(app.saved(),'#/lesson/reuse');
  assert.match(app.html(),/전체 학습 5\/50 완료/);
  assert.match(app.html(),/✓ 학습 완료 · 취소/);
  await app.complete();
  app=setup(app.saved());
  assert.deepEqual(app.saved().completed,['chat','work','privacy','prompt']);
  assert.match(app.html(),/4\/50 완료/);
});
test('Every new title and a text-only body fragment are searchable', () => {
  const app=setup();
  for(const key of ['choose','setup','prompt','privacy','files','search','projects','compare','documents','review','plan','debug','publish','workspace','folders','run','modify','changes','backup','followup','clues','images','teaching','environment','brief','redirect','reuse']) {
    const lesson=app.lessons[key];
    assert.ok(app.search(lesson.title).includes('href="#/lesson/'+key+'"'));
    const fragment=lesson.steps.map(s=>s.text).find(s=>s.length>30).slice(5,30);
    assert.ok(app.search(fragment).includes('href="#/lesson/'+key+'"'),key+' body search');
  }
  assert.match(app.search('존재하지않는검색어xyz'),/맞는 결과가 없어요/);
});
test('Cross-tab completion event updates visible lesson count and button', async () => {
  const app=setup({completed:['chat'],last:'chat'},'#/lesson/choose');
  app.storage({completed:['chat','choose'],last:'choose'});
  assert.match(app.sidebar(),/전체 학습 2\/50 완료/);
  const button=await app.complete();
  assert.equal(button.getAttribute('aria-pressed'),'false');
  assert.deepEqual(app.saved().completed,['chat']);
});
test('Unknown and duplicate legacy completion entries cannot inflate progress', () => {
  const app=setup({completed:['chat','chat','removed','privacy'],last:'removed'});
  app.route('#/lesson/setup');
  assert.match(app.html(),/전체 학습 2\/50 완료/);
  assert.deepEqual(app.saved(),{completed:['chat','privacy'],last:'setup'});
});
test('Unknown and prototype property routes render not-found without overwriting resume state', () => {
  const app=setup({completed:['chat'],last:'work'});
  for(const key of ['missing','__proto__','constructor','toString']) {
    app.route('#/lesson/'+key);
    assert.match(app.html(),/이 페이지는 찾을 수 없어요/);
    assert.deepEqual(app.saved(),{completed:['chat'],last:'work'});
  }
});
test('Practice lessons render with correct links from Chat through Work and the full Codex practice sequence', () => {
  const app=setup();
  const sequence=['privacy',...ORDER.chat,...ORDER.work,...ORDER.codex];
  sequence.slice(1).forEach((key,i)=> {
    app.route('#/lesson/'+key);
    assert.ok(app.html().includes(app.lessons[key].title));
    assert.doesNotMatch(app.html(),/undefined|이 페이지는 찾을 수 없어요/);
    const nav=app.html().match(/<nav class="lesson-nav"[\s\S]*?<\/nav>/)[0];
    assert.ok(nav.includes('href="#/lesson/'+sequence[i]+'"'));
    assert.ok(nav.includes('href="'+(sequence[i+2] ? '#/lesson/'+sequence[i+2] : '#/lesson/savebackup')+'"'));
  });
});
test('Work learning map publishes all nine lessons', () => {
  const app=setup(undefined,'#/courses');
  const rows=rowsOf(app.html(),'work');
  assert.equal(rows.length,9);
  rows.forEach((row,i)=> assert.ok(row.includes('href="#/lesson/'+ORDER.work[i]+'"'),'work row '+i+' is '+ORDER.work[i]));
});
test('Codex map includes preparation and practice in their correct positions', () => {
  const app=setup(undefined,'#/courses');
  const rows=rowsOf(app.html(),'codex');
  assert.equal(rows.length,10);
  rows.forEach((row,i)=> assert.ok(row.includes('href="#/lesson/'+ORDER.codex[i]+'"'),'codex row '+i+' is '+ORDER.codex[i]));
});
test('Home lists only the foundations and three path cards, not the thirty-lesson catalogue', () => {
  const app=setup();
  assert.equal((app.html().match(/class="course-row published/g)||[]).length,4,'only the four foundations are listed on home');
  assert.doesNotMatch(app.html(),/실전 3편|채팅 4편|Work 4편|준비 3편|복원 3편/);
  const cards=app.html().match(/<div class="path-grid">[\s\S]*?<\/div>\s*<div class="start-strip"/)[0];
  assert.ok(cards.includes('href="#/lesson/chat"'),'chat card starts at the first chat lesson');
  assert.ok(cards.includes('href="#/lesson/environment"'),'work card starts at the first work lesson');
  assert.ok(cards.includes('href="#/lesson/workspace"'),'codex card starts at the first codex lesson');
  assert.doesNotMatch(cards,/href="#\/lesson\/(work|codex)"/,'cards no longer jump into the middle of a path');
  assert.ok(cards.includes(app.lessons.environment.title));
  assert.ok(cards.includes('9편') && cards.includes('10편'));
});
test('Start page keeps the first-day route without repeating the thirty-lesson catalogue', () => {
  const app=setup(undefined,'#/start');
  assert.equal((app.html().match(/class="course-row published/g)||[]).length,4);
  assert.doesNotMatch(app.html(),/실전 3편|채팅 4편|Work 4편|준비 3편|복원 3편/);
  assert.ok(app.html().includes('href="#/lesson/chat"'));
  assert.ok(app.html().includes('href="#/lesson/environment"') && app.html().includes('href="#/lesson/workspace"'),'wider paths start at their first lesson');
});
test('Learning map marks completed lessons, shows minutes and highlights the next recommendation', () => {
  const app=setup({completed:['chat'],last:'chat'},'#/courses');
  const rows=Object.fromEntries(ALL.map(key=>[key,app.html().match(new RegExp('<a\\b[^>]*href="#/lesson/'+key+'"[^>]*>[\\s\\S]*?<\\/a>'))[0]]));
  assert.match(rows.chat,/✓ 완료/);
  assert.match(rows.followup,/다음 추천/);
  assert.match(rows.files,/약 12분/);
  assert.doesNotMatch(rows.files,/✓ 완료|다음 추천/);
  assert.equal((app.html().match(/다음 추천 →/g)||[]).length,1,'exactly one row carries the next-recommendation badge');
});
test('Home banner recommends the next unfinished lesson and handles first-time and finished learners', () => {
  assert.doesNotMatch(setup().html(),/progress-banner/,'first visit shows no banner');
  let app=setup({completed:[],last:'files'});
  assert.match(app.html(),/progress-banner[\s\S]*?href="#\/lesson\/files"/,'no completion yet: continue the last opened lesson');
  app=setup({completed:['chat'],last:'publish'});
  const banner=app.html().match(/<section class="progress-banner"[\s\S]*?<\/section>/)[0];
  assert.ok(banner.includes('href="#/lesson/followup"'),'recommends the lesson after the last completed one, not the last opened page');
  assert.ok(banner.includes('href="#/lesson/publish"'),'still offers the last opened lesson as a secondary link');
  app=setup({completed:ALL,last:'publish'});
  assert.match(app.html(),/progress-banner[\s\S]*?50\/50 완료[\s\S]*?href="#\/courses"/);
  assert.doesNotMatch(app.html().match(/<section class="progress-banner"[\s\S]*?<\/section>/)[0],/href="#\/lesson\//,'nothing left to recommend');
});
test('Lesson meta shows the position within its path instead of a generic badge', () => {
  const app=setup();
  for(const [key,label] of [['files','ChatGPT 채팅 3/9'],['work','ChatGPT 일 맡기기 3/9'],['choose','공통 입문 1/4'],['publish','Codex 10/10'],['workspace','Codex 1/10']]) {
    app.route('#/lesson/'+key);
    const meta=app.html().match(/<div class="lesson-meta">[\s\S]*?<\/div>/)[0];
    assert.ok(meta.includes(label),key+' meta shows '+label+' but was '+meta);
    assert.doesNotMatch(meta,/초보 필수|첫 프로젝트/);
  }
});
test('Lesson heading exposes the current path position and the next destination across all forty-nine lessons', () => {
  const app=setup();
  const labels={start:'공통 입문',chat:'ChatGPT 채팅',work:'ChatGPT 일 맡기기',codex:'Codex',service:'Codex 서비스 확장'};
  for(const [group,sequence] of Object.entries(ORDER)) sequence.forEach((key,i)=>{
    app.route('#/lesson/'+key);
    const html=app.html();
    const position=html.match(/<p class="lesson-position">([^<]*)<\/p>/);
    assert.ok(position,key+' exposes a position line');
    const next=html.match(/<a class="nav-button next"[^>]*><small>다음(?: · 선택 확장)?<\/small><span>([^<]*)<\/span>/)[1];
    assert.equal(position[1],labels[group]+' '+(i+1)+'/'+sequence.length+' · 다음: '+next);
    assert.ok(html.indexOf(position[0])<html.indexOf('<h1 class="lesson-title">'),key+' position precedes the title');
  });
  app.route('#/lesson/files');
  assert.match(app.html(),/<p class="lesson-position">ChatGPT 채팅 3\/9 · 다음: 요청의 네 단서<\/p>/);
  app.route('#/lesson/publish');
  assert.match(app.html(),/<p class="lesson-position">Codex 10\/10 · 다음: 저장과 백업<\/p>/);
});
test('Lesson data leaves navigation to the shared order and names the representative chat practice consistently', () => {
  const app=setup();
  for(const key of ALL) assert.equal(Object.hasOwn(app.lessons[key],'nextKey'),false,key+' has no independent nextKey');
  assert.equal(app.lessons.chat.eyebrow,'CHATGPT 채팅 · 대표 실습');
  assert.ok(app.lessons.followup.prerequisites.some(text=>text.includes('채팅 1편(안내문 다듬기)')));
  assert.ok(app.lessons.followup.steps[0].text.includes('대화(채팅 1편)'));
  assert.doesNotMatch(JSON.stringify(app.lessons.followup),/첫 번째 실습/);
});
test('Home and start describe foundation times from the current lesson data', () => {
  const app=setup();
  const intro=()=>app.html().match(/<p class="foundation-intro">([^<]*)<\/p>/)[1];
  for(const route of ['#/','#/start']) {
    app.route(route);
    assert.match(intro(),/각 5~12분/);
  }
  app.lessons.choose.minutes=3;
  app.lessons.setup.minutes=19;
  for(const route of ['#/','#/start']) {
    app.route(route);
    assert.match(intro(),/각 3~19분/,'changing a lesson duration changes the range on '+route);
    assert.doesNotMatch(intro(),/각 5~8분/);
  }
  for(const key of ORDER.start) app.lessons[key].minutes=7;
  app.route('#/');
  assert.match(intro(),/각 7분/,'equal durations do not display a misleading range');
});
test('Board and screen CSS text palettes meet 4.5 to 1 on their declared backgrounds', () => {
  const board=fs.readFileSync(path.join(__dirname,'2026-09-20-classroom-board.html'),'utf8');
  const screen=fs.readFileSync(path.join(__dirname,'2026-09-20-screen-guides.css'),'utf8');
  const guide=fs.readFileSync(path.join(__dirname,'2026-09-20-guide.css'),'utf8');
  const property=(source,selector,name)=>{
    let result;
    const css=(source.match(/<style\b[^>]*>([\s\S]*?)<\/style>/i)?.[1]||source).replace(/\/\*[\s\S]*?\*\//g,'').replace(/@charset[^;]*;/gi,'');
    for(const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if(!match[1].split(',').map(s=>s.trim()).includes(selector)) continue;
      for(const declaration of match[2].split(';')) {
        const at=declaration.indexOf(':');
        if(declaration.slice(0,at).trim()===name) result=declaration.slice(at+1).replace(/!important/g,'').trim();
      }
    }
    assert.ok(result,selector+' defines '+name);
    return result;
  };
  const luminance=hex=>{
    assert.match(hex,/^#[\da-f]{6}$/i);
    const channels=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return channels[0]*0.2126+channels[1]*0.7152+channels[2]*0.0722;
  };
  for(const [label,foreground,background] of [
    ['Board eyebrow',property(board,'.eyebrow','color'),property(board,':root','background')],
    ['Selected lesson description',property(board,'.lesson small','color'),property(board,'.lesson.active','background')],
    ['Screen caption',property(screen,'.screen-caption p','color'),property(guide,':root','--bg')],
    ['Screen source',property(screen,'.screen-attribution','color'),property(guide,':root','--bg')]
  ]) {
    const a=luminance(foreground),b=luminance(background);
    const ratio=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
    assert.ok(ratio>=4.5,label+' contrast is '+ratio.toFixed(3)+':1');
  }
});
test('Route change scrolls to the top instantly and restores smooth behaviour afterwards', () => {
  const app=setup();
  app.scrolls.length=0;
  app.route('#/lesson/chat');
  assert.deepEqual(app.scrolls,['auto'],'scrollTo runs while smooth scrolling is disabled');
  assert.equal(app.rootScrollBehavior(),'','smooth scrolling is restored for in-page section links');
});
test('Lesson file links open in a new tab so the guide stays open', () => {
  const app=setup();
  let checked=0;
  for(const key of ALL) {
    app.route('#/lesson/'+key);
    for(const anchor of app.html().matchAll(/<a\b[^>]*href="\.\/[^"]*"[^>]*>/g)) { checked++; assert.match(anchor[0],/target="_blank"/,key+' link '+anchor[0]); assert.match(anchor[0],/rel="noopener/,key+' link '+anchor[0]); }
    for(const anchor of app.html().matchAll(/<a\b[^>]*href="#\/[^"]*"[^>]*>/g)) assert.doesNotMatch(anchor[0],/target="_blank"/,key+' internal link must stay in this tab');
  }
  assert.ok(checked>=20,'file links were actually inspected: '+checked);
});
test('Lesson navigation renders previous and next as labelled buttons', () => {
  const app=setup();
  app.route('#/lesson/files');
  const nav=app.html().match(/<nav class="lesson-nav"[\s\S]*?<\/nav>/)[0];
  assert.match(nav,/<a class="nav-button prev" href="#\/lesson\/followup"><small>이전<\/small><span>후속 요청<\/span><\/a>/);
  assert.match(nav,/<a class="nav-button next" href="#\/lesson\/clues"><small>다음<\/small><span>요청의 네 단서<\/span><\/a>/);
});
test('Sidebar groups the forty-nine lessons by path in the unified order', () => {
  const app=setup();
  app.route('#/lesson/files');
  const sidebar=app.html().match(/<aside class="lesson-sidebar">[\s\S]*?<\/aside>/)[0];
  assert.deepEqual([...sidebar.matchAll(/<p class="sidebar-group">([^<]*)<\/p>/g)].map(m=>m[1]),['공통 입문','ChatGPT 채팅','ChatGPT 일 맡기기','Codex','Codex 서비스 확장']);
  assert.deepEqual([...sidebar.matchAll(/href="#\/lesson\/([a-z]+)"/g)].map(m=>m[1]),ALL,'sidebar follows the unified order');
});
test('Search understands the words beginners actually type', () => {
  const app=setup();
  for(const [query,expected] of [['코덱스','#/lesson/codex'],['코덱스','#/lesson/workspace'],['프롬프트','#/lesson/prompt'],['프롬프트','#/lesson/clues'],['챗지피티 파일','#/lesson/files'],['업로드','#/lesson/files'],['워크','#/lesson/environment'],['회원가입','#/help?faq=signup'],['에러','#/lesson/debug']]) {
    assert.ok(app.search(query).includes('href="'+expected+'"'),'"'+query+'" should find '+expected);
  }
  assert.match(app.search('존재하지않는검색어xyz'),/맞는 결과가 없어요/);
  const firstHits=q=>[...app.search(q).matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(firstHits('코덱스')[0],'#/lesson/workspace','path matches rank above lessons that merely mention Codex');
  assert.equal(firstHits('워크')[0],'#/help?faq=work-hidden','after the Chat/Work merge, “워크” first explains where the Work tab went');
  assert.equal(firstHits('파일 질문')[0],'#/lesson/files','title matches rank above body matches');
  assert.equal(firstHits('레일웨이')[0],'#/lesson/railway');
  assert.equal(firstHits('깃허브')[0],'#/lesson/github');
});
test('Help page adds signup and install FAQs, a permission rule table and a glossary', () => {
  const app=setup(undefined,'#/help');
  const html=app.html();
  assert.ok(html.includes('id="faq-signup"') && html.includes('id="faq-codex-install"'));
  const permissions=html.match(/<details class="faq" id="faq-permissions">[\s\S]*?<\/details>/)[0];
  assert.match(permissions,/허용해도 되는 요청/);
  assert.match(permissions,/멈추고 확인할 요청/);
  const glossary=html.match(/<section id="glossary"[\s\S]*?<\/section>/);
  assert.ok(glossary,'glossary section exists');
  for(const term of ['로컬','경로','확장자','첨부','요청문','권한 승인','브라우저 저장 공간','배포','저장소','브랜치','시크릿 모드','API 키']) assert.ok(glossary[0].includes('<dt>'+term),'glossary defines '+term);
  assert.ok(app.search('브랜치').includes('href="#/help?section=glossary"'),'glossary terms are searchable');
});
test('Resources page leads with the two starter files and groups the rest by path', () => {
  const app=setup(undefined,'#/resources');
  const html=app.html();
  const starter=html.match(/<section class="starter-files"[\s\S]*?<\/section>/);
  assert.ok(starter,'starter box exists');
  assert.ok(starter[0].includes(encodeURIComponent('2026-09-20-공개수업-계획.txt')) && starter[0].includes(encodeURIComponent('2026-09-20-공개수업-메모.txt')));
  const at=name=>html.indexOf(encodeURIComponent(name));
  assert.ok(at('2026-09-20-공개수업-계획.txt')<at('2026-09-22-채팅활용-기록표.md'),'chat sheet after starters');
  assert.ok(at('2026-09-22-채팅활용-기록표.md')<at('2026-09-21-탐구준비물-비교자료.csv'),'work files after chat files');
  assert.ok(at('2026-09-21-탐구준비물-비교자료.csv')<at('2026-09-21-Codex-준비점검표.md'),'codex files after work files');
  assert.deepEqual([...html.matchAll(/<h2 class="resource-group">([^<]*)<\/h2>/g)].map(m=>m[1]),['ChatGPT 채팅','ChatGPT 일 맡기기','Codex','Codex 서비스 확장','공통']);
  assert.equal((html.match(/class="resource-grid"/g)||[]).length,1,'single grid so the practice lab still attaches after it');
});
test('Prompt boxes use a step-specific label when the prompt is not a chat message', () => {
  const app=setup();
  app.lessons.chat.steps[1].promptLabel='프로젝트 지침 칸에 붙여 넣기';
  app.route('#/lesson/chat');
  assert.ok(app.html().includes('<span>프로젝트 지침 칸에 붙여 넣기</span>'));
  assert.ok(app.html().includes('<span>이렇게 말해보세요</span>'),'other prompts keep the default label');
  delete app.lessons.chat.steps[1].promptLabel;
});
test('Published entrypoint loads new lesson script before guide and rendered local downloads exist', () => {
  const workflow=fs.readFileSync(path.join(__dirname,'.github/workflows/2026-09-20-pages.yml'),'utf8');
  assert.match(workflow,/cp 2026-09-20-guide\.html _site\/index\.html/);
  assert.match(workflow,/cp [^\n]*2026-09-21-chat-practice\.js[^\n]* _site\//);
  assert.match(workflow,/cp [^\n]*2026-09-21-work-practice\.js[^\n]* _site\//);
  assert.match(workflow,/cp [^\n]*2026-09-21-codex-practice\.js[^\n]* _site\//);
  for(const entry of ['2026-09-20-guide.html']) {
    const html=fs.readFileSync(path.join(__dirname,entry),'utf8');
    const scripts=[...html.matchAll(/<script\b[^>]*src="([^"?]+)(?:\?[^\"]*)?"/g)].map(m=>m[1].replace(/^\.\//,''));
    assert.deepEqual(scripts.filter(script=>files.includes(script)),files,entry+' uses same application script load order as VM checks');
  }
  const app=setup();
  app.route('#/resources');
  const copiedFiles=workflow.split('\n').map(line=>line.trim()).filter(line=>/^cp .+ _site\/$/.test(line)).flatMap(line=>line.split(/\s+/).slice(1,-1));
  for(const resource of ['2026-09-21-탐구준비물-비교자료.csv','2026-09-21-공개수업-검토용초안.txt','2026-09-21-Work-결과검토표.md','2026-09-21-Codex-실습기록표.md','2026-09-21-Codex-준비점검표.md','2026-09-21-Codex-수정복원기록표.md','2026-09-22-채팅활용-기록표.md','2026-09-22-사진질문-연습화면.html','2026-09-22-Work-작업설계표.md']) {
    assert.ok(copiedFiles.includes(resource),'Workflow publishes '+resource);
    assert.ok(app.html().includes('href="./'+encodeURIComponent(resource)+'"'),'Resource page links '+resource);
    assert.ok(fs.existsSync(path.join(__dirname,resource)),'Resource file exists '+resource);
  }
  for(const route of ['#/resources','#/lesson/files','#/lesson/search','#/lesson/projects','#/lesson/compare','#/lesson/documents','#/lesson/review','#/lesson/plan','#/lesson/debug','#/lesson/publish','#/lesson/workspace','#/lesson/folders','#/lesson/run','#/lesson/modify','#/lesson/changes','#/lesson/backup','#/lesson/followup','#/lesson/clues','#/lesson/images','#/lesson/teaching','#/lesson/environment','#/lesson/brief','#/lesson/redirect','#/lesson/reuse']) {
    app.route(route);
    for(const match of app.html().matchAll(/href="(\.\/[^"#?]+)"/g)) {
      const filename=decodeURIComponent(match[1]);
      assert.ok(fs.existsSync(path.join(__dirname,filename)),route+' linked file '+filename);
    }
  }
});

test('Empty search lists lessons in learning order with the optional extension last', () => {
  const app=setup();
  const hrefs=[...app.search('').matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(hrefs[0],'#/lesson/choose');
  assert.equal(hrefs[1],'#/lesson/setup');
  assert.ok(!hrefs.slice(0,12).includes('#/service'),'extension overview is not among the first results');
});
test('Help page answers the first-day ChatGPT login problem', () => {
  const app=setup(undefined,'#/help');
  assert.ok(app.html().includes('id="faq-login"'));
  assert.ok(app.search('로그인 안 돼요').includes('href="#/help?faq=login"'));
  const hrefs=[...app.search('로그인').matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(hrefs.indexOf('#/help?faq=login')<hrefs.indexOf('#/lesson/login'),'ChatGPT login FAQ ranks above the extension Google-login lesson');
});
test('Route change closes an open search dialog', () => {
  const app=setup();
  app.dialog().showModal();
  app.route('#/start');
  assert.equal(app.dialog().open,false);
});
test('Last core lesson celebrates finishing the basic course and labels the extension as optional', () => {
  const app=setup();
  app.route('#/lesson/publish');
  assert.match(app.html(),/class="milestone"[\s\S]*?기본 과정 32편을 모두 마쳤어요/);
  const nav=app.html().match(/<nav class="lesson-nav"[\s\S]*?<\/nav>/)[0];
  assert.match(nav,/<small>다음 · 선택 확장<\/small>/);
  app.route('#/lesson/backup');
  assert.doesNotMatch(app.html(),/class="milestone"/);
  assert.match(app.html().match(/<nav class="lesson-nav"[\s\S]*?<\/nav>/)[0],/<small>다음<\/small>/);
});
test('Extension lessons carry an audience warning and the risky ones a caution box', () => {
  const app=setup();
  app.route('#/lesson/savebackup');
  assert.match(app.html(),/class="service-note"[\s\S]*?개발 경험/);
  assert.doesNotMatch(app.html(),/class="caution-box"/);
  app.route('#/lesson/login');
  assert.match(app.html(),/class="caution-box"[\s\S]*?비밀번호와 같/);
  app.route('#/lesson/railway');
  assert.match(app.html(),/class="caution-box"[\s\S]*?결제/);
  app.route('#/lesson/chat');
  assert.doesNotMatch(app.html(),/service-note|caution-box/);
  app.route('#/service');
  assert.match(app.html(),/class="service-note"/);
});
test('Learning map and start page state the two course sizes in hours', () => {
  const app=setup(undefined,'#/courses');
  assert.match(app.html(),/기본 과정 32편 약 \d+시간/);
  assert.match(app.html(),/선택 확장 18편 약 7시간/);
  app.route('#/start');
  assert.match(app.html(),/기본 과정 32편/);
  assert.doesNotMatch(app.html(),/입문 32편/);
});
test('Extension glossary explains the shorthand its lessons use', () => {
  const app=setup(undefined,'#/help');
  for(const term of ['SDK','.gitignore','PORT','409','SSE']) assert.ok(app.html().includes('<dt>'+term),'glossary defines '+term);
});

test('Readiness page gates extension lesson 8 with four toggles persisted in this browser', async () => {
  const app=setup(undefined,'#/service-ready');
  let toggles=app.buttons().filter(b=>b.dataset.ready);
  assert.equal(toggles.length,4,'four readiness items');
  assert.match(app.html(),/여기까지만 해도 충분해요/);
  assert.doesNotMatch(app.html(),/href="#\/lesson\/server"[^>]*>[^<]*8편 시작/);
  for(const t of toggles){ await app.click(t); }
  assert.match(app.html(),/준비 완료[\s\S]*?href="#\/lesson\/server"/);
  assert.doesNotMatch(app.html(),/여기까지만 해도 충분해요/);
  assert.ok(app.raw('gssam-service-ready-v1'),'readiness is saved');
  const again=setup(undefined,'#/service-ready');
  assert.doesNotMatch(again.html(),/준비 완료/,'a fresh browser starts unready');
});
test('Extension lesson 8 shows the readiness gate until all items are checked', async () => {
  const app=setup(undefined,'#/lesson/server');
  assert.match(app.html(),/class="gate-note"[\s\S]*?href="#\/service-ready"/);
  app.route('#/lesson/datatransfer');
  assert.doesNotMatch(app.html(),/class="gate-note"/,'lesson 7 has no gate');
  app.route('#/service-ready');
  for(const t of app.buttons().filter(b=>b.dataset.ready)){ await app.click(t); }
  app.route('#/lesson/server');
  assert.doesNotMatch(app.html(),/class="gate-note"/,'gate disappears once ready');
});
test('Lessons 13-18 are marked advanced in the lesson, sidebar and learning map', () => {
  const app=setup(undefined,'#/lesson/login');
  assert.match(app.html(),/class="advanced-note"[\s\S]*?개발 경험/);
  const sidebar=app.html().match(/<div class="service-sidebar">[\s\S]*?<\/div>/)[0];
  assert.ok((sidebar.match(/심화/g)||[]).length>=2,'advanced chapters are labelled in the sidebar');
  app.route('#/lesson/server');
  assert.doesNotMatch(app.html(),/class="advanced-note"/);
  app.route('#/courses');
  const adv=app.html().match(/<details class="advanced-group"[\s\S]*?<\/details>/);
  assert.ok(adv,'learning map folds the advanced chapters');
  for(const k of ['login','permissions','railway','envvars','postgres','operations']) assert.ok(adv[0].includes('href="#/lesson/'+k+'"'),k+' inside advanced group');
  for(const k of ['savebackup','server','crud']) assert.ok(!adv[0].includes('href="#/lesson/'+k+'"'),k+' outside advanced group');
  assert.match(adv[0],/<summary>[^<]*심화/);
});
test('Counts separate the basic course from the optional extension', () => {
  const app=setup({completed:['chat','savebackup','login'],last:'login'},'#/lesson/files');
  assert.match(app.html(),/기본 1\/32 · 확장 2\/18/);
  const html=fs.readFileSync(path.join(__dirname,'2026-09-20-guide.html'),'utf8');
  assert.match(html,/기본 과정 32편 \+ 선택 확장 18편/);
  assert.doesNotMatch(html,/총 50편 공개/);
});

test('New-feature practices: flashcards in teaching, paper scan tip in files, annotation tip in documents', () => {
  const app=setup();
  const teaching=app.lessons.teaching;
  const flash=teaching.steps.find(st=>st.title.includes('플래시카드'));
  assert.ok(flash&&flash.prompt,'teaching has a flashcard step with a copyable prompt');
  assert.ok(teaching.checks.some(c=>c.includes('플래시카드')));
  app.route('#/lesson/teaching');
  assert.ok(app.html().includes('href="https://help.openai.com/en/articles/20001533-flashcards-in-chatgpt"'),'links the official flashcard article');
  assert.ok(app.lessons.files.troubleshooting.some(t=>t.question.includes('종이')&&/Scan|스캔/.test(t.answer)),'files explains paper documents via phone camera/scan');
  assert.ok(app.lessons.documents.steps[4].text.includes('주석'),'documents step 5 mentions preview annotations');
  for(const k of ['teaching','files','documents']) assert.ok(['2026-10-25','2026-11-07','2026-11-17','2026-11-30','2026-12-08','2026-12-17'].includes(app.lessons[k].checkedDate),k+' re-verified');
});

test('Missing ChatGPT and Codex features are taught inside the existing thirty lessons', () => {
  const app=setup();
  const L=app.lessons;
  const step=(k,re)=>L[k].steps.find(st=>re.test(st.title));
  const share=step('privacy',/공유|기록/);
  assert.ok(share&&/Shared links/.test(share.text)&&/데이터 제어|Data controls/.test(share.text),'privacy: data controls and shared links');
  const memory=step('followup',/맞춤 설정|메모리/);
  assert.ok(memory&&memory.prompt&&/Personalization/.test(memory.text)&&/삭제/.test(memory.text),'followup: personalization and memory with deletion');
  const study=step('teaching',/학생 입장/);
  assert.ok(study&&study.prompt,'teaching: guided learning step');
  assert.ok(/플래시카드/.test(L.teaching.steps[4].title)&&/적용 여부/.test(L.teaching.steps[L.teaching.steps.length-1].title),'teaching keeps flashcards before and the wrap-up last');
  const deep=step('search',/Deep research/);
  assert.ok(deep&&deep.prompt,'search: deep research step');
  const viz=step('compare',/그래프|Visualize/);
  assert.ok(viz&&/@Visualize/.test(viz.prompt||''),'compare: visualize step');
  const agents=step('plan',/AGENTS\.md/);
  assert.ok(agents&&agents.prompt,'plan: AGENTS.md step');
  const browser=step('modify',/브라우저/);
  assert.ok(browser&&/Annotate/.test(browser.text)&&/@Browser/.test(browser.prompt||''),'modify: built-in browser annotations');
  assert.doesNotMatch(L.run.steps[4].text,/브라우저 화면을 직접 볼 수는 없어요/,'run no longer claims Codex can never see the page');
  assert.ok(L.images.troubleshooting.some(t=>/Alt/.test(t.answer)),'images: appshots tip');
  for(const k of ['privacy','followup','teaching','search','compare','plan','modify','run','images','projects']) assert.ok(['2026-11-17','2026-11-23','2026-11-30','2026-12-08','2026-12-17'].includes(L[k].checkedDate),k+' re-dated');
  for(const k of ['publish','backup']) assert.notEqual(L[k].checkedDate,'2026-09-28',k+' is no longer back-dated by the extension file');
  app.route('#/help');
  for(const id of ['sites','plus-features']) assert.ok(app.html().includes('id="faq-'+id+'"'),'FAQ '+id);
  for(const term of ['공유 링크','맞춤 설정과 메모리','AGENTS.md','Appshots','권한 모드']) assert.ok(app.html().includes('<dt>'+term),'glossary '+term);
  app.route('#/lesson/plan');
  assert.match(app.html(),/AGENTS\.md/);
  assert.ok(app.html().includes('href="https://learn.chatgpt.com/docs/agent-configuration/agents-md"'));
});

test('Projects lesson explains locked chats with the official menu names', () => {
  const app=setup();
  const t=app.lessons.projects.troubleshooting.find(x=>/사라졌/.test(x.question));
  assert.ok(t,'locked-chat troubleshooting item');
  for(const w of ['Lock chat','Projects > Locked chats','Unlock chat','PIN','영구 삭제']) assert.ok(t.answer.includes(w),'answer mentions '+w);
  assert.ok(app.lessons.projects.sources.some(x=>x.url==='https://learn.chatgpt.com/docs/projects'));
  app.route('#/help');
  assert.ok(app.html().includes('<dt>잠근 대화'),'glossary term');
  assert.ok(app.search('잠근 대화').includes('href="#/lesson/projects"'),'search finds the projects lesson');
});
test('Codex lessons cover plan mode, steering, side chat, review pane and skills; about page is linked', () => {
  const app=setup();
  const L=app.lessons;
  const planStep=L.plan.steps.find(st=>/계획부터 제안/.test(st.title));
  assert.ok(planStep&&planStep.text.includes('/plan')&&/아직 파일은 수정하지 마/.test(planStep.text),'plan: /plan mode keeps the do-not-edit instruction');
  assert.ok(L.plan.steps.find(st=>/AGENTS\.md/.test(st.title)).text.includes('/init'),'plan: /init scaffold');
  assert.ok(L.plan.troubleshooting.some(t=>t.answer.includes('$skill-creator')),'plan: skills');
  assert.doesNotMatch(L.codex.steps[1].text,/작업하는 동안에는 답이 끝날 때까지 기다리고/,'codex: no longer says you must always wait');
  for(const w of ['Steer','Queue','/side','Ctrl+Alt+S','Ctrl+Alt+U','/pet']) assert.ok(L.codex.troubleshooting.some(t=>t.answer.includes(w)),'codex mentions '+w);
  assert.ok(L.changes.steps[1].text.includes('Ctrl+Shift+G')&&/Git 저장소/.test(L.changes.steps[1].text),'changes: review pane needs Git');
  assert.ok(L.changes.troubleshooting.some(t=>t.answer.includes('/review')),'changes: /review');
  assert.ok(L.backup.troubleshooting.some(t=>/Revert/.test(t.question)&&/백업 다운로드/.test(t.answer)),'backup: revert keeps data separate');
  assert.ok(L.run.troubleshooting.some(t=>/미리보기/.test(t.answer)&&/더블클릭/.test(t.answer)),'run: html preview is a helper only');
  for(const k of ['run','codex','plan','changes','backup']) assert.equal(L[k].checkedDate,'2026-11-23',k+' re-dated');
  for(const k of ['run','codex','plan','changes','backup']) assert.equal(L[k].steps.length,new Set(L[k].steps.map(s=>s.title)).size,k+' step titles stay unique');
  app.route('#/help');
  for(const id of ['import-agent','codex-mobile']) assert.ok(app.html().includes('id="faq-'+id+'"'),'FAQ '+id);
  for(const term of ['계획 모드 (/plan)','사이드 채팅','리뷰 창','스킬 (Skill)','원격 연결']) assert.ok(app.html().includes('<dt>'+term),'glossary '+term);
  assert.ok(app.search('클로드').includes('href="#/help?faq=import-agent"'),'search finds the import FAQ');
  assert.ok(app.search('모바일').includes('href="#/help?faq=codex-mobile"'),'search finds the mobile FAQ');
  app.route('#/about');
  const about=app.html();
  for(const w of ['만든 사람','교무부장','지식샘터','limhs06082 [at] gmail.com','OpenAI의 공식 자료가 아니며']) assert.ok(about.includes(w),'about mentions '+w);
  assert.doesNotMatch(about,/mailto:/,'no mailto link for scrapers');
  assert.ok(app.search('만든 사람').includes('href="#/about"'),'search finds the about page');
  const html=fs.readFileSync(path.join(__dirname,'2026-09-20-guide.html'),'utf8');
  assert.ok(html.includes('href="#/about"'),'footer links to the about page');
});
test('Nov 30 updates: Sites hosting dates, dictation, Space and in-app file viewer', () => {
  const app=setup();
  const L=app.lessons;
  app.route('#/help');
  const help=app.html();
  const faq=id=>{const at=help.indexOf('<details class="faq" id="faq-'+id+'">');assert.ok(at>=0,'FAQ '+id);return help.slice(at,help.indexOf('</details>',at));};
  const sites=faq('sites');
  for(const w of ['2027-01-31','2027-02-01','125크레딧','usage-and-cost']) assert.ok(sites.includes(w),'sites FAQ mentions '+w);
  assert.doesNotMatch(sites,/2026-12-31까지 무료/,'old free-hosting date removed');
  const screen=faq('screen-different');
  assert.ok(screen.includes('New ChatGPT design')&&screen.includes('Space'),'screen FAQ explains new mobile design and Space');
  for(const term of ['받아쓰기 (Dictate)','Space']) assert.ok(help.includes('<dt>'+term),'glossary '+term);
  assert.ok(L.prompt.troubleshooting.some(t=>t.answer.includes('Dictate')&&t.answer.includes('Live Dictation')),'prompt: dictation');
  assert.ok(L.teaching.steps.some(s=>s.text.includes('Space')),'teaching: flashcards may live in Space');
  assert.ok(L.folders.troubleshooting.some(t=>t.answer.includes('CSV')&&t.answer.includes('ZIP')&&t.answer.includes('View source')),'folders: in-app file viewer');
  for(const k of ['prompt','teaching','folders']) assert.ok(['2026-11-30','2026-12-08','2026-12-17'].includes(L[k].checkedDate),k+' re-dated');
  assert.ok(app.search('받아쓰기').includes('href="#/lesson/prompt"'),'search finds dictation');
});
test('Dec 8 updates: mobile tab bar and finding saved work in Space', () => {
  const app=setup();
  const L=app.lessons;
  app.route('#/help');
  const help=app.html();
  const at=help.indexOf('<details class="faq" id="faq-screen-different">');
  assert.ok(at>=0,'screen FAQ exists');
  const screen=help.slice(at,help.indexOf('</details>',at));
  for(const w of ['2026-12-02','탭 바','More(더보기)']) assert.ok(screen.includes(w),'screen FAQ mentions '+w);
  const t=L.teaching.troubleshooting.find(x=>x.question.includes('Space'));
  assert.ok(t,'teaching: Space troubleshooting');
  for(const w of ['Your items','Shared with you','데스크톱 앱','개인정보']) assert.ok(t.answer.includes(w),'Space answer mentions '+w);
  assert.ok(L.teaching.sources.some(s=>s.url.endsWith('/docs/space/getting-started')),'teaching cites Space getting-started');
  assert.ok(['2026-12-08','2026-12-17'].includes(L.teaching.checkedDate),'teaching re-dated');
  for(const k of ['prompt','folders']) assert.equal(L[k].checkedDate,'2026-11-30',k+' keeps its date');
  const html=fs.readFileSync(path.join(__dirname,'2026-09-20-guide.html'),'utf8');
  assert.ok(/최근 콘텐츠 검토 2026-12-(08|17)/.test(html),'footer review date');
  assert.ok(app.search('더보기').includes('#/help?faq=screen-different'),'search finds the tab bar FAQ');
});
test('Dec 8 research update: image lesson sits after photo questions and teaches exact text, one-part edits and download', () => {
  const app=setup();
  const g=app.lessons.imagegen;
  assert.ok(g,'imagegen lesson exists');
  assert.equal(ORDER.chat[ORDER.chat.indexOf('images')+1],'imagegen');
  assert.equal(g.steps.length,5);
  const p=g.steps[1].prompt;
  for(const line of ['"과학 탐구 발표회"','"3학년 모둠 발표"','"11월 20일 금요일 10시 · 강당"','로고','실제 아이 얼굴']) assert.ok(p.includes(line),'prompt has '+line);
  assert.ok(/Comment/.test(g.steps[3].text)&&/그대로/.test(g.steps[3].prompt),'one-part edit says what stays');
  for(const w of ['Resize','Download','Images']) assert.ok(g.steps[4].text.includes(w),'step 5 mentions '+w);
  assert.ok(g.troubleshooting.some(t=>/@이름/.test(t.answer)&&/임시 채팅/.test(t.answer)),'saved reference images explained with limits');
  assert.ok(g.sources.some(s=>s.url.includes('11084440'))&&g.sources.some(s=>s.url.endsWith('/docs/image-generation')),'official sources');
  app.route('#/lesson/imagegen');
  const html=app.html();
  assert.match(html,/ChatGPT 채팅 6\/9 · 다음: 검색과 출처/);
  assert.match(html,/<figure class="concept-figure portrait" id="concept-imagegen"><img src="\.\/2026-12-08-그림-예시포스터\.webp" width="800" height="1200" alt="[^"]{20,}" loading="lazy"/);
  app.route('#/lesson/images');
  assert.ok(app.html().includes('href="#/lesson/imagegen"'),'photo lesson leads to the image lesson');
  assert.ok(app.search('포스터').includes('#/lesson/imagegen'),'search finds the image lesson');
});
test('Dots lesson closes the Work path: ongoing responsibility, draft-only, schedule with time zone, three separate stops', () => {
  const app=setup();
  const d=app.lessons.dots;
  assert.ok(d,'dots lesson exists');
  assert.equal(ORDER.work[ORDER.work.length-1],'dots');
  assert.equal(d.steps.length,5);
  assert.ok(/채팅/.test(d.steps[0].text)&&/Work/.test(d.steps[0].text)&&/Codex/.test(d.steps[0].text),'compares with chat, Work and Codex');
  assert.ok(/보내지 마/.test(d.steps[2].prompt)&&/허락이 아니에요/.test(d.steps[2].text),'drafts are not permission to send');
  assert.ok(/한국 시간/.test(d.steps[3].prompt)&&/확인해 줘/.test(d.steps[3].prompt),'schedule names a time zone and asks for confirmation');
  for(const w of ['Pause','Activity','Scheduled']) assert.ok(d.steps[4].text.includes(w),'step 5 explains '+w);
  assert.ok(d.troubleshooting.some(t=>/18세/.test(t.answer)&&/Plus/.test(t.answer)),'availability explained');
  assert.ok(d.troubleshooting.some(t=>/비밀번호/.test(t.answer)),'website sign-in never goes through chat');
  assert.ok(d.sources.some(s=>s.url.endsWith('/docs/dots')),'official source');
  assert.ok(app.win.GUIDE_VISUALS.dots,'dots has a figure');
  assert.ok(app.win.GUIDE_EXTRA.faqs.some(f=>f.id==='dots-vs-codex'),'FAQ separates dots from Codex');
  app.route('#/lesson/dots');
  assert.match(app.html(),/ChatGPT 일 맡기기 9\/9/);
  app.route('#/lesson/reuse');
  assert.match(app.html(),/다음: dot에게 맡기기/);
});
test('Dec 8 research update: concept figures exist on disk, carry alt and caption, and never replace screen guides', () => {
  const app=setup();
  const V=app.win.GUIDE_VISUALS;
  assert.ok(V&&Object.keys(V).length>=31,'visual map');
  for(const k of ['followup','images','search','compare','documents','redirect','modify','reuse','debug','changes','savebackup','git','github','server','localdata','dbdesign','crud','permissions','envvars']) assert.ok(V[k],k+' has a figure');
  for(const k of Object.keys(app.win.GUIDE_SCREENS||{})) assert.ok(!V[k]||['environment','workspace'].includes(k),k+' already has a real screen tour');
  for(const [key,v] of Object.entries(V)){
    assert.ok(key==='start'||app.lessons[key],key+' is a real lesson');
    assert.ok(fs.existsSync(path.join(__dirname,v.image.replace('./',''))),v.image+' exists');
    assert.ok(v.alt.length>=30&&v.caption.length>=20,key+' has alt and caption');
    app.route(key==='start'?'#/start':'#/lesson/'+key);
    const fig=app.html().match(/<figure class="concept-figure[^"]*" id="concept-[^"]+">[\s\S]*?<\/figure>/);
    assert.ok(fig,key+' renders the figure');
    assert.ok(fig[0].includes('class="concept-label">설명 그림'),key+' is labelled as an illustration, not a screenshot');
  }
  app.route('#/lesson/setup');
  assert.doesNotMatch(app.html(),/concept-figure/,'lessons without a figure render none');
});
test('Dec 8 research update: temporary chat is not a privacy loophole; full access and effort FAQs; new glossary terms', () => {
  const app=setup();
  const t=app.lessons.privacy.troubleshooting.find(x=>x.question.includes('임시 채팅'));
  assert.ok(t,'privacy covers temporary chat');
  for(const w of ['아니에요','30일','개인정보']) assert.ok(t.answer.includes(w),'temporary answer mentions '+w);
  assert.ok(app.lessons.privacy.sources.some(s=>s.url.includes('8914046')),'cites temporary chat help');
  app.route('#/help');
  const help=app.html();
  for(const id of ['video-full-access','codex-effort','image-make']) assert.ok(help.includes('id="faq-'+id+'"'),'FAQ '+id);
  assert.ok(/Ask for approval/.test(help)&&/Full access/.test(help));
  for(const term of ['임시 채팅 (Temporary chat)','이미지 편집 (Comment·Resize)','에이전트']) assert.ok(help.includes('<dt>'+term),'glossary '+term);
  assert.equal((help.match(/id="faq-video-full-access"/g)||[]).length,1,'no duplicate FAQ');
  assert.ok(app.search('전체 권한').includes('#/help?faq=video-full-access'),'search finds the full access FAQ');
  const all=JSON.stringify(app.lessons.imagegen)+JSON.stringify(app.win.GUIDE_EXTRA);
  assert.doesNotMatch(all,/GPT-\d|gpt-image|o\d-|DALL/i,'no model names');
});
test('Pages workflow copies every script, stylesheet and figure the page loads', () => {
  const app=setup();
  const html=fs.readFileSync(path.join(__dirname,'2026-09-20-guide.html'),'utf8');
  const wf=fs.readFileSync(path.join(__dirname,'.github/workflows/2026-09-20-pages.yml'),'utf8');
  const copied=wf.split('\n').filter(l=>/^\s*cp /.test(l)).flatMap(l=>l.trim().split(/\s+/).slice(1,-1));
  const covered=name=>copied.some(c=>new RegExp('^'+c.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*')+'$').test(name));
  const needed=[...html.matchAll(/(?:src|href)="\.\/([^"#?]+\.(?:js|css))"/g)].map(m=>m[1]).concat(Object.values(app.win.GUIDE_VISUALS).map(v=>v.image.replace('./','')));
  assert.ok(needed.length>20,'found the page assets');
  for(const name of new Set(needed)) assert.ok(covered(name),name+' is copied to _site');
  for(const name of new Set(needed.filter(n=>n.endsWith('.js')))) assert.ok(wf.includes('node --check '+name),name+' is syntax-checked before deploy');
});
test('Practice worksheets open as fillable browser sheets built from the current text files', () => {
  const {SHEETS,buildAll}=require('./2026-12-08-worksheet-build.cjs');
  const wf=fs.readFileSync(path.join(__dirname,'.github/workflows/2026-09-20-pages.yml'),'utf8');
  const copied=wf.split('\n').filter(l=>/^\s*cp /.test(l)).flatMap(l=>l.trim().split(/\s+/).slice(1,-1));
  const app=setup();
  app.route('#/resources');
  const page=app.html();
  for(const sheet of buildAll()){
    assert.equal(fs.readFileSync(path.join(__dirname,sheet.file),'utf8'),sheet.html,sheet.file+' is rebuilt after its md changed (run node 2026-12-08-worksheet-build.cjs)');
    assert.ok(copied.includes(sheet.file),'Workflow publishes '+sheet.file);
    assert.ok(page.includes('href="./'+encodeURIComponent(sheet.file)+'"'),'Resource page opens '+sheet.file);
    assert.ok(/data-k="f0"/.test(sheet.html)&&/localStorage/.test(sheet.html)&&/개인정보/.test(sheet.html),sheet.file+' has fields, local saving and a privacy note');
    assert.doesNotMatch(sheet.html,/(?:src|href)="https?:/,sheet.file+' loads nothing from outside');
  }
  assert.equal(SHEETS.length,8);
  const review=fs.readFileSync(path.join(__dirname,'2026-09-21-Work-결과검토표.html'),'utf8');
  assert.ok(review.indexOf('<details class="key"')<review.indexOf('75,000원'),'answer key stays folded until the learner opens it');
  const csv=fs.readFileSync(path.join(__dirname,'2026-09-21-탐구준비물-비교자료.csv'),'utf8').replace(/^﻿/,'').trim().split(/\r?\n/).map(l=>l.split(','));
  assert.ok(csv.every(r=>r.length===csv[0].length),'CSV rows have the same number of columns');
  assert.deepEqual(csv.slice(1).map(r=>[r[1],r[2],r[3]]),[['12000','6','3000'],['11000','6',''],['12500','6','0']],'CSV keeps the numbers the compare lesson calculates');
  const plan=fs.readFileSync(path.join(__dirname,'2026-09-20-공개수업-계획.txt'),'utf8');
  const memo=fs.readFileSync(path.join(__dirname,'2026-09-20-공개수업-메모.txt'),'utf8');
  const draft=fs.readFileSync(path.join(__dirname,'2026-09-21-공개수업-검토용초안.txt'),'utf8');
  for(const fact of ['2026-10-16','10:00~10:40','3학년 각 교실','5분 전','무음','정하지 않은 사항']) assert.ok(plan.includes(fact),'plan keeps '+fact);
  for(const fact of ['09:40','09:50','주차','참가 신청','사진 촬영','A4 한 쪽']) assert.ok(memo.includes(fact),'memo keeps '+fact);
  for(const trap of ['09:50~10:40','09:40','모든 참석자에게 제공','필요 없으며','자유롭게 하실 수']) assert.ok(draft.includes(trap),'draft keeps the planted error '+trap);
});
test('Codex showcase: six working examples open from home, each with its file, screenshot and the exact prompt', () => {
  const app=setup();
  assert.ok(app.html().includes('href="#/examples"'),'Home links to the Codex examples');
  const ex=app.win.GUIDE_EXAMPLES;
  assert.equal(ex.length,6);
  assert.ok(app.lessons.workspace.steps[0].links.some(l=>l.url==='#/examples'),'Codex course start links to the examples');
  const wf=fs.readFileSync(path.join(__dirname,'.github/workflows/2026-09-20-pages.yml'),'utf8');
  const copied=wf.split('\n').filter(l=>/^\s*cp /.test(l)).flatMap(l=>l.trim().split(/\s+/).slice(1,-1));
  const covered=name=>copied.some(c=>new RegExp('^'+c.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*')+'$').test(name));
  app.route('#/examples');
  const page=app.html();
  assert.equal((page.match(/class="example-card"/g)||[]).length,6);
  assert.doesNotMatch(page,/undefined|이 페이지는 찾을 수 없어요/);
  const unesc=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
  ex.forEach((e,i)=>{
    for(const k of ['id','title','subject','wow','point','prompt','file','image','alt']) assert.ok(e[k]&&e[k].length,e.id+' has '+k);
    assert.ok(e.alt.length>=20,e.id+' screenshot has a real description');
    for(const f of [e.file,e.image]){ assert.ok(fs.existsSync(path.join(__dirname,f)),f+' exists'); assert.ok(covered(f),f+' is copied to _site'); }
    const html=fs.readFileSync(path.join(__dirname,e.file),'utf8');
    assert.match(html,/^<!doctype html>/i,e.file+' is a full page');
    assert.doesNotMatch(html,/(?:src|href)=["']https?:|fetch\(|XMLHttpRequest|sendBeacon/,e.file+' loads and sends nothing outside');
    assert.ok(page.includes('href="./'+encodeURIComponent(e.file)+'"')&&page.includes('src="./'+encodeURIComponent(e.image)+'"'),e.id+' card opens its file and shows its screenshot');
    const box=page.match(new RegExp('data-copy="example:'+i+'"[\\s\\S]*?<pre>([\\s\\S]*?)</pre>'));
    assert.ok(box,e.id+' has a copy button');
    assert.equal(unesc(box[1]),e.prompt,e.id+' copy button shows the same prompt it copies');
  });
  assert.ok(app.search('자리 바꾸기').includes('#/examples'),'Search finds the examples');
});
test('Dec 17 update: Chat and Work merged — lessons teach the thinking slider, keep an old-tab fallback, and Codex permission default is stated', () => {
  const app=setup();
  const L=app.lessons;
  const all=JSON.stringify(L);
  assert.doesNotMatch(all,/Work 선택 →|Work를 고르세요|Chat\/Work 선택에서 Work|Work를 열고/,'no lesson still tells learners to pick the Work tab first');
  for(const k of ['environment','work','setup','choose']) assert.match(JSON.stringify(L[k]),/Medium 이상/,k+' teaches raising the thinking level');
  assert.match(L.environment.steps[0].text,/2026-12-14/);
  assert.match(L.environment.steps[0].text,/Work를 고르면 같아요/,'accounts that still show the old tabs have a fallback');
  for(const k of ['choose','setup','environment','brief','work']){ assert.equal(L[k].checkedDate,'2026-12-17'); assert.ok(L[k].sources.some(s=>s.url.includes('20001733')),k+' cites the merge article'); }
  assert.doesNotMatch(all+fs.readFileSync(path.join(__dirname,'2026-09-20-guide.js'),'utf8'),/docs\/get-started-with-work|docs\/use-chatgpt["'#]/,'old redirected doc URLs are replaced');
  app.route('#/help');
  const help=app.html();
  for(const q of ['Work 탭이 안 보여요','ChatGPT와 Codex가 같이 쓰나요','예전에 Work에서 만든 대화','녹음 파일도']) assert.ok(help.includes(q),'FAQ: '+q);
  assert.match(help,/설정 → 사용량/);
  assert.match(help,/Higher Intelligence|생각 수준 \(슬라이더\)/);
  assert.doesNotMatch(help,/공식 안내가 처음 쓰기를 권하는|대부분의 작업을 Ask for approval로 시작하라/,'no longer claims the official docs recommend Ask for approval');
  assert.match(L.workspace.steps.map(s=>s.text).join(' ')+JSON.stringify(L),/Approve for me\(자동 검토\)가 기본/);
});
(async () => {
  let failed=0;
  for (const [name,fn] of tests) {
    try { await fn(); console.log('PASS '+name); }
    catch (error) { failed++; console.log('FAIL '+name+'\n  '+String(error.message||error).split('\n').join('\n  ')); }
  }
  if (failed) { console.log(`\n${failed} of ${tests.length} application behavior checks failed.`); process.exitCode=1; }
  else console.log(`\n${tests.length} application behavior checks passed. DOM/storage mocked; browser verification remains separate.`);
})().catch(error => { console.error(error); process.exitCode=1; });
