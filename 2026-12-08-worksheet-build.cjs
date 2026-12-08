// 실습 기록표(.md)를 브라우저에서 바로 적고 인쇄할 수 있는 HTML 기록지로 바꿉니다.
// 사용: node 2026-12-08-worksheet-build.cjs  → 같은 이름의 .html을 만듭니다. md를 고친 뒤 다시 실행하세요.
// 규칙: ______ → 한 줄 입력칸, ____-__-__ → 날짜 칸, "( ) 보기" → 고르기 칸, "- [ ]" → 체크 칸,
//       표의 빈 칸 → 적는 칸, "항목:"으로 끝나는 줄 → 입력칸, 제목에 '확인 기준'·'작성 예시'가 있으면 접어 둡니다.
'use strict';
const fs = require('fs');
const path = require('path');

const SHEETS = [
  '2026-09-22-채팅활용-기록표.md',
  '2026-09-21-Work-결과검토표.md',
  '2026-09-22-Work-작업설계표.md',
  '2026-09-21-Codex-준비점검표.md',
  '2026-09-21-Codex-실습기록표.md',
  '2026-09-21-Codex-수정복원기록표.md',
  '2026-09-28-서비스확장-실습기록표.md',
  '2026-09-20-실습-체크리스트.md'
];

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function build(md, file) {
  let n = 0;
  const id = () => 'f' + (n++);
  const inline = text => {
    let out = esc(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/____-__-__/g, () => `<input type="date" data-k="${id()}" aria-label="날짜">`);
    out = out.replace(/_{4,}/g, () => `<input class="blank" data-k="${id()}" aria-label="적는 칸">`);
    out = out.replace(/\(\s\)\s*([^()<]+?)(?=\s*\(\s\)|\s*<input|$)/g, (_, label) =>
      `<label class="choice"><input type="checkbox" data-k="${id()}"><span>${label.trim()}</span></label> `);
    return out;
  };
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let title = '실습 기록지';
  let i = 0;
  let list = null; // 'ul'
  let openDetails = false;
  const closeList = () => { if (list) { html.push('</ul>'); list = null; } };
  while (i < lines.length) {
    const line = lines[i];
    if (/^\|/.test(line) && /^\|[\s|:-]+\|$/.test(lines[i + 1] || '')) {
      closeList();
      const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(cells(lines[i++]));
      html.push('<div class="table-wrap"><table><thead><tr>' + head.map(h => `<th>${inline(h)}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + head.map((_, c) => {
          const v = r[c] || '';
          return v ? `<td>${inline(v)}</td>` : `<td class="fill"><textarea rows="1" data-k="${id()}" aria-label="${esc(head[c] + ' 적는 칸')}"></textarea></td>`;
        }).join('') + '</tr>').join('') + '</tbody></table></div>');
      continue;
    }
    let m;
    if ((m = line.match(/^#\s+(.+)/))) { closeList(); title = m[1].trim(); html.push(`<h1>${inline(title)}</h1>`); }
    else if ((m = line.match(/^##\s+(.+)/))) {
      closeList();
      if (openDetails) { html.push('</div></details>'); openDetails = false; }
      const t = m[1].trim();
      if (/확인 기준|작성 예시/.test(t)) {
        html.push(`<details class="key"><summary><span>${inline(t)}</span><small>${/예시/.test(t) ? '어떻게 적는지 볼 때 펼치세요' : '먼저 직접 채운 뒤 펼쳐서 맞춰 보세요'}</small></summary><div>`);
        openDetails = true;
      } else html.push(`<h2>${inline(t)}</h2>`);
    }
    else if ((m = line.match(/^- \[ \]\s+(.+)/))) {
      if (list !== 'ul') { closeList(); html.push('<ul class="checks">'); list = 'ul'; }
      html.push(`<li><label class="check"><input type="checkbox" data-k="${id()}"><span>${inline(m[1])}</span></label></li>`);
    }
    else if ((m = line.match(/^- (.+)/))) {
      if (list !== 'ul') { closeList(); html.push('<ul class="checks">'); list = 'ul'; }
      let body = m[1];
      const endsOpen = /:\s*$/.test(body);
      let out = inline(body);
      if (endsOpen) out += ` <input class="blank wide" data-k="${id()}" aria-label="적는 칸">`;
      html.push(`<li class="item">${out}</li>`);
    }
    else if (line.trim() === '') closeList();
    else { closeList(); html.push(`<p>${inline(line)}</p>`); }
    i++;
  }
  closeList();
  if (openDetails) html.push('</div></details>');
  const key = 'gssam-sheet:' + file;
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · G쌤의 AI 교실</title>
<!-- 이 파일은 2026-12-08-worksheet-build.cjs가 ${esc(file)}에서 만듭니다. 직접 고치지 말고 md를 고친 뒤 다시 만드세요. -->
<style>
:root{--ink:#22352c;--green:#294e40;--soft:#eef3ec;--line:#cfdacf;--paper:#fff}
*{box-sizing:border-box}
body{margin:0;background:#f4f5ee;color:var(--ink);font:16px/1.7 "Pretendard","Malgun Gothic",system-ui,sans-serif}
.bar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 16px;background:var(--green);color:#fff}
.bar p{margin:0;font-size:14px}
.bar .tools{display:flex;gap:8px;flex-wrap:wrap}
.bar button,.bar a{font:inherit;font-size:14px;border:1px solid rgba(255,255,255,.6);background:transparent;color:#fff;border-radius:999px;padding:6px 14px;cursor:pointer;text-decoration:none}
.bar button.primary{background:#fff;color:var(--green);font-weight:700}
main{max-width:860px;margin:24px auto 60px;padding:36px 40px;background:var(--paper);border:1px solid var(--line);border-radius:18px}
h1{font-size:28px;margin:0 0 8px;color:var(--green)}
h2{font-size:20px;margin:32px 0 10px;padding-bottom:6px;border-bottom:2px solid var(--soft)}
p{margin:8px 0}
code{background:var(--soft);padding:1px 6px;border-radius:6px;font-family:inherit;font-size:.92em}
ul.checks{list-style:none;padding:0;margin:8px 0}
li.item{padding:6px 0;border-bottom:1px dashed #e3e9e2}
li.item::before{content:"·";margin-right:8px;color:#7d9486}
label.check{display:flex;gap:10px;align-items:flex-start;padding:6px 0;cursor:pointer}
label.check input{width:20px;height:20px;margin-top:3px;flex:none;accent-color:var(--green)}
label.choice{display:inline-flex;align-items:center;gap:4px;margin:2px 6px 2px 0;padding:1px 10px;border:1px solid var(--line);border-radius:999px;cursor:pointer;font-size:15px}
label.choice input{accent-color:var(--green)}
label.choice:has(input:checked){background:var(--soft);border-color:var(--green);font-weight:700}
input.blank{font:inherit;border:0;border-bottom:1.5px solid #9fb3a6;background:#fbfcf8;min-width:180px;padding:0 6px;color:#0d4f8b}
input.blank.wide{min-width:min(420px,100%)}
input[type=date]{font:inherit;border:1px solid var(--line);border-radius:6px;padding:0 6px;color:#0d4f8b}
input:focus,textarea:focus{outline:2px solid #e0a43a;outline-offset:1px}
.table-wrap{overflow-x:auto;margin:12px 0}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
th{background:var(--soft)}
td.fill{padding:0;background:#fbfcf8;min-width:90px}
td.fill textarea{display:block;width:100%;min-height:38px;border:0;background:transparent;font:inherit;padding:6px 8px;resize:vertical;color:#0d4f8b}
details.key{margin:20px 0;border:1px solid #e6cf9f;background:#fffaf0;border-radius:14px}
details.key summary{cursor:pointer;padding:12px 16px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-weight:700}
details.key summary small{font-weight:400;color:#7a6331}
details.key>div{padding:0 18px 12px}
.note{font-size:14px;color:#526659}
@media(max-width:640px){main{margin:0;padding:22px 18px;border-radius:0;border-left:0;border-right:0}input.blank{min-width:120px}}
@media print{body{background:#fff}.bar,.no-print{display:none}main{margin:0;padding:0;border:0;max-width:none}details.key{display:none}
 input.blank,input[type=date]{border:0;border-bottom:1px solid #777;background:none}td.fill textarea{resize:none}h2{break-after:avoid}table,li{break-inside:avoid}}
</style></head>
<body>
<div class="bar"><p>적은 내용은 <strong>이 브라우저에만</strong> 저장됩니다. 학생 이름·연락처 같은 개인정보는 적지 마세요.</p>
<div class="tools"><button class="primary" type="button" id="print">인쇄·PDF로 저장</button><button type="button" id="clear">적은 내용 지우기</button><a href="./2026-09-20-guide.html#/resources">실습 자료로 돌아가기</a></div></div>
<main>
${html.join('\n')}
<p class="note no-print">원본 텍스트 파일: <a href="./${encodeURIComponent(file)}" download="${esc(file)}">${esc(file)} 내려받기</a> (메모장·Word에서 열 수 있어요)</p>
</main>
<script>
(()=>{const KEY=${JSON.stringify(key)};let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
const fields=[...document.querySelectorAll('[data-k]')];
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
fields.forEach(f=>{const v=saved[f.dataset.k];if(v!==undefined){if(f.type==='checkbox')f.checked=v;else f.value=v;}
 if(f.tagName==='TEXTAREA')grow(f);
 f.addEventListener('input',()=>{saved[f.dataset.k]=f.type==='checkbox'?f.checked:f.value;if(f.tagName==='TEXTAREA')grow(f);try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(e){}});
 f.addEventListener('change',()=>f.dispatchEvent(new Event('input')));});
document.getElementById('print').onclick=()=>print();
document.getElementById('clear').onclick=()=>{if(!confirm('이 기록지에 적은 내용을 모두 지울까요? 되돌릴 수 없습니다.'))return;localStorage.removeItem(KEY);location.reload();};
})();
</script>
</body></html>
`;
}

function buildAll() {
  return SHEETS.map(file => {
    const md = fs.readFileSync(path.join(__dirname, file), 'utf8');
    return { file: file.replace(/\.md$/, '.html'), html: build(md, file) };
  });
}
if (require.main === module) {
  for (const o of buildAll()) { fs.writeFileSync(path.join(__dirname, o.file), o.html); console.log(o.file); }
}
module.exports = { SHEETS, build, buildAll };
