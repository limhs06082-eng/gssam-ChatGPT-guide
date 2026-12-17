/* G쌤의 AI 교실 · 외부 라이브러리 없이 실행하는 정적 가이드 */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = {
 arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
 chat:'<path d="M20 11.5a8 8 0 0 1-8 8H5l-4 3 1.5-6A8 8 0 1 1 20 11.5Z"/><path d="M7 10h7m-7 4h4"/>',
 work:'<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 6V3h8v3M8 11h8m-8 4h5"/>',
 code:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
 book:'<path d="M12 5v16M12 5C9 2 5 2 2 3v16c4-1 7-1 10 2 3-3 6-3 10-2V3c-4-1-7-1-10 2Z"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v13h5"/>',
 leaf:'<path d="M20 3c-1 9-2 15-10 15A7 7 0 0 1 3 11C3 4 12 5 20 3ZM4 21l10-11"/>',
 folder:'<path d="M3 20h18V6H11L8 3H3Z"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.book}</svg>`;
const lessons = window.GUIDE_LESSONS || {};
const names = {choose:'도구 선택',setup:'시작 준비',prompt:'요청과 후속 질문',privacy:'자료와 개인정보',chat:'ChatGPT 채팅',files:'파일 질문',search:'검색과 출처',projects:'프로젝트 활용',work:'ChatGPT 일 맡기기',environment:'작업 환경 구분',brief:'자료와 완료 조건',redirect:'작업 방향 변경',reuse:'다음 작업에 재사용',compare:'비교와 분석',documents:'문서와 발표자료',review:'원본 대조와 검토',codex:'Codex',plan:'만들기 전 기획',debug:'오류 재현과 해결',publish:'인터넷 공개',workspace:'작업 위치 확인',folders:'프로젝트 폴더',run:'실행과 화면 확인',modify:'기능 지키며 수정',changes:'변경 내용 확인',backup:'되돌리기와 백업',followup:'후속 요청',clues:'요청의 네 단서',images:'사진과 화면 질문',imagegen:'이미지 만들고 고치기',dots:'dot에게 맡기기',teaching:'교사 업무 적용'};
/* 학습 순서는 이 한 곳에서만 정한다. 홈·학습 지도·사이드바·이전/다음이 모두 이 순서를 따르고, 준비편이 그 준비가 필요한 실습보다 앞에 온다. */
const order = {start:['choose','setup','prompt','privacy'],chat:['chat','followup','files','clues','images','imagegen','search','projects','teaching'],work:['environment','brief','work','redirect','compare','documents','review','reuse','dots'],codex:['workspace','folders','run','codex','plan','modify','changes','debug','backup','publish']};
const groupNames = {start:'공통 입문',chat:'ChatGPT 채팅',work:'ChatGPT 일 맡기기',codex:'Codex'};
const foundationKeys = order.start;
const pathKeys = ['chat','work','codex'];
const service = window.GUIDE_SERVICE;
order.service = service.chapters.flatMap(chapter=>chapter.keys);
groupNames.service = 'Codex 서비스 확장';
Object.assign(names,service.names);
const keys = Object.values(order).flat();
/* 기본 과정 편수. 편을 더하거나 빼도 안내 문구가 저절로 맞도록 order에서 센다. */
const baseCount = () => keys.length - order.service.length;
const groupOf = key => Object.keys(order).find(g=>order[g].includes(key)) || 'start';
const position = key => {const g=groupOf(key);return {group:g,label:groupNames[g],index:order[g].indexOf(key)+1,total:order[g].length};};
/* 다음 학습 추천: 가장 최근에 완료한 편 다음부터 순서대로 첫 미완료 편. 완료 기록이 없으면 마지막으로 본 편, 그것도 없으면 첫 편. 모두 마쳤으면 null. */
function nextLesson() {
 if(!progress.completed.length) return progress.last || keys[0];
 const start=keys.indexOf(progress.completed[progress.completed.length-1])+1;
 for(let i=0;i<keys.length;i++){const k=keys[(start+i)%keys.length];if(!progress.completed.includes(k))return k;}
 return null;
}
const storageKey = 'gssam-guide-progress-v1';
let storageOK = true, storageWarning = false, toastTimer;
let progress = {completed:[],last:null};
try {
 const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
 if (saved) {
   if (!Array.isArray(saved.completed)) throw new Error('Invalid progress');
   progress.completed = [...new Set(saved.completed.filter(k => keys.includes(k)))];
   progress.last = keys.includes(saved.last) ? saved.last : null;
 }
} catch { storageOK = false; }
function toast(message) { const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500); }
function warnStorage() {
 if(storageWarning) return;
 storageWarning=true;
 const note=document.createElement('div');note.className='storage-warning';note.setAttribute('role','status');note.textContent='학습 기록을 저장할 수 없습니다. 지금 학습은 가능하지만, 다음 방문에 이어지지 않을 수 있어요.';
 $('.site-header').after(note);
}
function saveProgress() { if(!storageOK){warnStorage();return;}try {localStorage.setItem(storageKey,JSON.stringify(progress));}catch {storageOK=false;warnStorage();} }
/* 용어 사전: 본문에서 처음 나오는 기술 용어를 한 줄로 풀이한다. 문제 해결 페이지 아래에 표시하고 검색에도 포함한다. */
const glossary = [
 {term:'로컬 (내 컴퓨터)',text:'인터넷이 아니라 지금 쓰는 이 컴퓨터 안을 뜻해요. “로컬 파일”은 내 컴퓨터에 저장된 파일입니다.'},
 {term:'경로',text:'파일이 있는 위치를 글로 적은 것. 예: C:\\Users\\이름\\문서\\codex-실습\\index.html. 파일 탐색기 위쪽 주소 표시줄에서 볼 수 있어요.'},
 {term:'확장자',text:'파일 이름 끝의 .txt, .html, .json 같은 꼬리. 파일 종류를 알려 줍니다.'},
 {term:'첨부',text:'파일을 대화에 넣는 것. 입력창 왼쪽 + 버튼에서 시작해요. 첨부한 파일 이름이 입력창 위에 보이면 성공입니다.'},
 {term:'요청문 (프롬프트)',text:'AI에게 보내는 부탁 글. 이 가이드의 회색 상자에 있는 글을 복사해 그대로 붙여 넣을 수 있어요.'},
 {term:'새 대화',text:'이전 대화와 상관없이 새로 시작하는 대화. 이전 대화는 왼쪽 목록에서 제목을 눌러 다시 열 수 있어요.'},
 {term:'프로젝트',text:'관련 대화·자료·지침을 한 묶음으로 모아 두는 ChatGPT 기능. 왼쪽 목록에서 찾을 수 있어요.'},
 {term:'권한 승인',text:'Codex나 ChatGPT가 파일을 만들거나 프로그램을 실행하기 전에 허락을 묻는 창. 공식 이름은 Ask for approval(승인 요청)이에요. Codex 데스크톱 앱의 기본값은 Approve for me(자동 검토)일 수 있지만, 이 가이드는 무엇을 허락하는지 직접 보며 배우도록 Ask for approval로 바꿔 씁니다. 계정·앱 버전에 따라 고를 수 있는 모드가 다를 수 있어요. 허용해도 되는 것과 멈출 것의 기준은 문제 해결의 “권한을 허용해 달라고 멈춰 있어요”에 있어요.'},
 {term:'브라우저 저장 공간',text:'웹페이지가 내 브라우저 안에 자료를 저장하는 곳. 다른 기기와 자동으로 동기화되지 않고, 브라우저 데이터를 지우면 사라져요.'},
 {term:'백업 (JSON)',text:'자료를 파일로 내보내 보관한 것. JSON은 자료를 보관하는 글자 형식의 이름이며 내용을 직접 고칠 필요는 없어요.'},
 {term:'HTML · CSS · JavaScript',text:'웹페이지를 이루는 세 가지 파일 종류. HTML은 내용, CSS는 모양, JavaScript는 동작을 맡아요.'},
 {term:'실행',text:'만든 앱을 열어 실제로 써 보는 것. 이 가이드의 수업 운영 보드는 HTML 파일을 더블클릭하면 브라우저에서 실행돼요.'},
 {term:'시크릿 모드',text:'방문 기록과 저장 자료를 남기지 않는 브라우저 창. 브라우저 저장 공간도 창을 닫으면 사라지므로 보드 실습에는 쓰지 않아요.'},
 {term:'배포',text:'내 컴퓨터에만 있던 웹페이지를 인터넷 주소로 공개하는 것.'},
 {term:'저장소 (GitHub)',text:'파일과 변경 이력을 보관하는 GitHub의 폴더. 공개 저장소는 누구나 볼 수 있어요.'},
 {term:'브랜치',text:'저장소 안의 작업 줄기. 처음에는 main 하나만 있고, 이 가이드에서는 main만 사용해요.'},
 {term:'GitHub Pages',text:'GitHub 저장소에 있는 HTML을 웹사이트로 공개해 주는 무료 기능.'},
 {term:'API 키',text:'프로그램이 서비스에 접속할 때 쓰는 식별 값. 비밀 API 키는 서버에만 두고 공개하지 않아요. Firebase 웹 공개 설정처럼 비밀이 아닌 식별 설정도 있어요. 공개 여부와 권한을 공식 안내에서 구분합니다.'}
];
const faqItems = [
 {id:'work-hidden',group:'시작과 화면',question:'Work 탭이 안 보여요(사라졌어요).',answer:'2026-12-14부터 ChatGPT의 Chat과 Work 탭이 하나로 합쳐지고 있어요. Pro·Business부터 바뀌었고 Plus는 차례로, 학교·기관(Enterprise) 계정은 관리자가 정한 역할부터 바뀝니다. 이제 같은 대화에서 입력창의 모델 이름을 눌러 생각 수준 슬라이더를 Medium 이상으로 옮기면 예전 Work 탭의 기능(파일 만들기·고치기, 내장 브라우저로 웹에서 일하기)을 씁니다. 그냥 요청해도 ChatGPT가 필요하면 생각 수준을 스스로 올리거나 올리자고 물어봐요. 아직 Chat / Work 선택이 보이면 Work를 고르면 됩니다. 슬라이더에 Medium 이상이 없으면 내 요금제·계정에서 아직 제공되지 않는 것이니, 일 맡기기 실습은 Instant로 같은 절차를 해 볼 수 있어요. 다만 Instant로 만든 초안은 파일을 맡기는 실습을 완료한 것으로 보지는 않아요.',tags:'워크 work 탭 사라짐 없어짐 메뉴 계정 요금제 슬라이더 생각 수준 인스턴트 instant medium 미디엄 통합'},
 {id:'screen-different',group:'시작과 화면',question:'설명과 내 화면이 달라요.',answer:'웹·Windows 앱·휴대폰 앱의 메뉴는 다를 수 있습니다. 이 가이드는 Windows 사용자를 기본으로 설명하며, 버튼 위치보다 이름과 역할을 먼저 안내합니다. 기능이 보이지 않으면 무리하게 다른 메뉴를 누르지 말고 계정과 사용 환경을 확인하세요. 2026-10-07부터 Chat의 답변에 표·차트·누르는 버튼 같은 대화형 요소가 섞여 나올 수 있어요. 모양이 달라도 날짜·시간·장소 같은 사실을 확인하는 방법은 같습니다. 2026-11-19부터 휴대폰 앱에 새 디자인이 차례로 배포되고 있어요. 설정에 New ChatGPT design이 보이면 켜고 끌 수 있습니다. 2026-12-02부터는 Plus·Pro·Business 계정의 휴대폰 앱에 화면 아래 탭 바가 바뀐 버전이 차례로 배포되고 있어요. 자주 쓰는 기능을 탭 바에 고정할 수 있고, 보이지 않는 기능은 More(더보기) 탭에서 찾습니다. 2026-11-20부터 Plus 계정은 사이드바의 Library(라이브러리) 자리에 Space가 생겨 페이지·슬라이드·이미지·올린 파일을 그곳에서 찾아요.',tags:'윈도우 화면 버튼 메뉴 버전 답변 모양 차트 대화형 모바일 새 디자인 space 스페이스 라이브러리 library 탭 바 tab bar more 더보기 휴대폰 핸드폰'},
 {id:'signup',group:'시작과 화면',question:'계정을 어떻게 만드나요?',answer:'chatgpt.com에 접속해 “가입”을 누르고, 이메일 또는 Google·Microsoft·Apple 계정 중 하나로 시작합니다. 이메일로 가입하면 받은 편지함의 인증 메일을 확인한 뒤 이름과 생년월일을 입력해요. 무료로 시작할 수 있고 결제 정보는 필요 없습니다. 화면이 영어로 나오면 설정에서 언어를 한국어로 바꿀 수 있어요. 학교 계정을 쓸 때는 학교의 사용 기준을 먼저 확인하세요.',tags:'가입 회원가입 계정 만들기 로그인 무료 이메일 구글'},
 {id:'service-ready',group:'이 가이드 이용하기',question:'확장 과정은 어디까지 하면 되나요?',answer:'1~7편(저장·Git·GitHub·백업 이동)은 계정과 비용 없이 누구나 할 수 있어요. 8편부터는 터미널과 Node.js가 필요하고, 13편부터는 Firebase·Railway 같은 외부 계정과 결제 수단 확인이 필요한 심화 과정입니다. 준비물 점검 페이지에서 네 항목을 확인한 뒤 넘어가세요. 보드는 7편까지의 내용만으로도 매일 쓸 수 있습니다.',tags:'확장 심화 준비물 터미널 node 비용 어디까지 범위'},
 {id:'login',group:'시작과 화면',question:'ChatGPT 로그인이 안 되거나 계속 반복돼요.',answer:'먼저 주소가 chatgpt.com인지 확인하고, 가입할 때 쓴 방법(이메일 또는 Google·Microsoft·Apple)과 같은 버튼으로 들어가세요. 비밀번호를 잊었으면 로그인 화면의 “비밀번호 재설정”으로 메일을 받습니다. 로그인 직후 다시 로그인 화면으로 돌아오면 브라우저의 쿠키 차단이나 시크릿 모드가 원인일 수 있어요. 일반 창에서 다시 열고, 그래도 반복되면 브라우저를 완전히 닫았다가 엽니다. 학교 네트워크에서는 차단 정책일 수 있으니 담당자에게 확인하세요. 비밀번호와 인증번호는 이 가이드나 AI 대화에 적지 않습니다.',tags:'로그인 안 돼요 반복 로그아웃 비밀번호 재설정 쿠키 계정'},
 {id:'file-unreadable',group:'파일과 결과물',question:'파일을 올렸는데 읽지 못했다고 해요.',answer:'내 컴퓨터에서 파일이 정상적으로 열리는지 먼저 확인하세요. 실습 자료실의 작은 TXT 가상 자료로 다시 시작해 보세요. “지금 실제로 읽을 수 있는 자료 이름을 알려 줘”라고 확인하고, 읽지 못한 파일을 읽었다고 가정해 작업을 이어가지 않습니다.',tags:'첨부 업로드 형식 pdf 문서'},
 {id:'no-download',group:'파일과 결과물',question:'문서를 부탁했는데 글만 나왔어요.',answer:'원하는 파일 형식을 명시하고 현재 환경에서 파일을 만들 수 있는지 물어보세요. 지원되지 않으면 받은 본문을 문서 프로그램에 붙여 넣어 편집할 수 있습니다. 파일을 받았을 때도 직접 열어 내용과 페이지 구성을 확인합니다.',tags:'다운로드 docx 결과 파일'},
 {id:'wrong-answer',group:'파일과 결과물',question:'없는 사실을 덧붙였어요.',answer:'“이 내용은 내가 제공하지 않았어. 근거를 알려주고, 근거가 없으면 확인 필요 항목으로 옮겨 줘”라고 요청하세요. AI가 다시 검토한 답만 믿지 말고 날짜·숫자·장소는 원본과 대조합니다.',tags:'환각 틀린 답변 출처 검토'},
 {id:'app-not-running',group:'Codex와 수업 운영 보드',question:'보드 파일을 열었는데 화면이 안 나와요.',answer:'이 가이드의 보드는 HTML 파일 하나라서 파일 탐색기에서 더블클릭하면 브라우저에서 열립니다. 브라우저가 아닌 다른 프로그램이 열리면 파일을 오른쪽 클릭 → 연결 프로그램 → Edge나 Chrome을 고르세요. 주소창에 file:///로 시작하는 주소가 보이는 것이 정상이에요. 화면이 비어 있으면 F5로 새로고침하고, 그래도 안 되면 Codex에 “index.html을 더블클릭해도 화면이 비어 있어. 원인을 찾아 고쳐 줘”라고 파일 이름과 함께 알려 주세요. Codex가 localhost 같은 실행 주소를 알려 줬다면 “설치나 서버 없이 더블클릭으로 열리게 만들어 줘”라고 다시 요청합니다.',tags:'실행 오류 localhost 열리지 않음 더블클릭 연결 프로그램 빈 화면'},
 {id:'lost-data',group:'Codex와 수업 운영 보드',question:'다른 컴퓨터에서 수업이 안 보여요.',answer:'완성 예시는 현재 브라우저에 수업을 저장합니다. 자동으로 다른 컴퓨터와 동기화되지 않습니다. 원래 컴퓨터에서 ‘백업 다운로드’를 누르고, 다른 컴퓨터에서 ‘백업 불러오기’로 옮기세요. 브라우저 데이터를 지우기 전에도 백업합니다.',tags:'저장 사라짐 새로고침 백업 복원 동기화'},
 {id:'permissions',group:'Codex와 수업 운영 보드',question:'권한을 허용해 달라고 멈춰 있어요.',answer:'창에 적힌 대상 파일·폴더와 하려는 행동을 먼저 읽어 보세요.\n허용해도 되는 요청: 실습 폴더 안에서 파일을 만들거나 고치기, 내가 준 가상 자료 읽기, 결과 파일 만들기, 실습 폴더 안에서 앱 실행하기.\n멈추고 확인할 요청: 프로그램 설치, 실습 폴더 밖 파일 접근, 파일·폴더 삭제, 외부 사이트 연결·공유·발송, 로그인 정보 입력.\n판단이 어려우면 “무엇을 바꾸려는지, 기존 파일에 어떤 영향이 있는지 쉬운 말로 설명해 줘”라고 물은 뒤 정합니다. 실습은 비어 있는 실습 폴더에서 시작하고, 허용 범위를 무조건 넓히지 않아요.',tags:'권한 승인 permission 허용 거부 설치'},
 {id:'codex-install',group:'Codex와 수업 운영 보드',question:'Codex는 어디서 설치하나요?',answer:'이 가이드는 Windows 데스크톱 앱을 기준으로 합니다. 공식 시작 안내에서 설치 파일을 받아 설치하고, 사용하던 ChatGPT 계정으로 로그인한 뒤 제품 선택에서 Codex를 고릅니다. 화면별 순서는 Codex 1편 “작업 위치 확인”에 있어요. 설치가 막히면 공식 안내의 최신 조건(요금제·운영체제)을 확인하세요.',tags:'설치 다운로드 앱 데스크톱 시작 코덱스'},
 {id:'progress',group:'이 가이드 이용하기',question:'완료 표시와 이어보기는 어디에 저장되나요?',answer:'이 가이드를 여는 현재 브라우저에 저장됩니다. 회원가입이나 서버 전송은 없습니다. 다른 기기·브라우저에서는 이어지지 않으며, 브라우저 데이터를 지우면 초기화될 수 있습니다. 공통 입문 4편, 채팅 9편, 일 맡기기 9편, Codex 10편, 총 32편에 완료 표시가 제공됩니다.',tags:'진도 기록 학습 완료 개인정보'},
 {id:'planned',group:'이 가이드 이용하기',question:'32편을 모두 볼 수 있나요?',answer:'공통 입문 4편, 채팅 9편, 일 맡기기 9편, Codex 10편을 모두 볼 수 있습니다. 학습 지도에서 원하는 주제를 선택하세요. 실제 AI 기능은 계정과 사용 환경에 따라 다를 수 있습니다.',tags:'페이지 준비 개발 목차'}
];
const courses = [
 {key:'start',title:'공통 입문 · 처음 오셨나요?'},
 {key:'chat',title:'ChatGPT 채팅 · 같이 생각하기'},
 {key:'work',title:'ChatGPT 일 맡기기 (예전 Work)'},
 {key:'codex',title:'Codex · 내 도구 만들기'},
 {key:'service',title:'Codex · 내 도구를 서비스로 발전시키기 (선택 확장)'}
].map(g=>({...g,items:order[g.key]}));
glossary.push(...service.glossary);
/* 2026-11-07 기능 보강에 맞춘 용어와 FAQ. 레슨 단계는 2026-11-07-feature-additions.js에 있다. */
glossary.push(
 {term:'공유 링크',text:'대화를 링크로 보여 주는 기능. 링크를 가진 사람은 누구나 그 시점의 대화를 볼 수 있어요. 설정 → 데이터 제어 → Shared links에서 보고 지웁니다.'},
 {term:'맞춤 설정과 메모리',text:'모든 대화에서 지킬 말투·선호를 정하는 곳(설정 → Personalization)과, 대화에서 알게 된 내용을 다음 대화에 이어 쓰는 기능. 학생 정보는 기억시키지 않고, 필요 없으면 관리 화면에서 지웁니다.'},
 {term:'AGENTS.md',text:'Codex가 작업 전에 읽는 규칙 파일. 실습 폴더 맨 위에 두면 “쉬운 말로 설명하기”, “삭제 전에 묻기” 같은 부탁을 매번 반복하지 않아도 돼요.'},
 {term:'Appshots',text:'ChatGPT 데스크톱 앱에서 맨 앞 창 하나를 그림과 글자로 첨부하는 기능. Windows에서는 양쪽 Alt 키를 함께 눌러요. 화면 밖 글자도 함께 갈 수 있어 개인정보 창에서는 쓰지 않습니다.'},
 {term:'잠근 대화',text:'대화의 더보기(…) 메뉴에서 Lock chat으로 잠그면 일반 기록과 검색에서 숨겨지고, Projects > Locked chats에서 계정 PIN을 넣어야 다시 볼 수 있는 대화. PIN을 재설정하면 잠근 대화가 영구 삭제돼요.'},
 {term:'권한 모드',text:'Codex가 일할 때 얼마나 묻고 진행할지 정하는 방식. Ask for approval(승인 요청)은 중요한 동작마다 묻고, Approve for me는 자동 검토로 진행하며, Full access는 폭넓게 접근해요. 데스크톱 앱 Codex의 기본값은 Approve for me일 수 있고, 이 가이드는 Ask for approval로 바꿔 씁니다.'}
);
faqItems.push(
 {id:'sites',group:'Codex와 수업 운영 보드',question:'내 웹앱을 더 쉽게 공개하는 방법은 없나요? (Sites)',answer:'ChatGPT에는 말로 설명해 웹사이트를 만들고 공개하는 Sites 기능이 있어요. Plus 이상 요금제에서 쓸 수 있어요. 2026-11-30 공식 안내 기준으로 호스팅은 2027-01-31까지 무료이고, 2027-01-01부터 앱에 사용량이 표시되며, 2027-02-01부터 Plus·Pro·Business는 매달 받는 기본량(Plus 125크레딧)을 넘는 사용량에 비용이 붙을 예정입니다. 데이터를 저장하지 않는 사이트는 한 달 기본 요금이 0크레딧이지만, 데이터베이스가 있는 사이트는 비어 있어도 한 달 약 25크레딧이 들고 방문이 많을수록 더 쓰입니다. 사이트를 만들고 고치는 작업은 Codex 사용량에 포함돼요. 이 가이드는 비용이 들지 않는 GitHub Pages로 공개를 연습해요. Sites를 쓸 때도 학생 개인정보는 넣지 않습니다. 공식 안내: https://learn.chatgpt.com/docs/sites/usage-and-cost',tags:'sites 크레딧 무료 기간 사이트 웹사이트 공개 배포 호스팅 비용 plus'},
 {id:'plus-features',group:'이 가이드 이용하기',question:'예약 작업·음성 대화·플러그인 연결은 왜 안 다루나요?',answer:'정해진 시간에 자동으로 실행하는 예약 작업, 실시간 음성 대화, Google Drive·Gmail 같은 외부 도구를 연결하는 플러그인은 Plus 이상 요금제에서 제공되고 학교 계정과 연결할 때 주의가 필요해요. 이 가이드는 Free 계정에서도 따라 할 수 있는 기능을 기준으로 합니다. 쓰고 싶다면 공식 안내(learn.chatgpt.com의 automations, voice, plugins 문서)를 먼저 읽고, 학교 계정·업무 메일은 연결하지 마세요.',tags:'예약 자동 음성 voice 플러그인 plugins 연결 gmail drive 요금제 plus'}
);
/* 2026-11-30 업데이트에 맞춘 용어. 레슨 문장은 2026-11-30-updates.js에 있다. */
glossary.push(
 {term:'받아쓰기 (Dictate)',text:'입력창에서 말하면 글자로 바꿔 입력창에 넣어 주는 기능. 바로 보내지지 않으니 읽고 고친 뒤 보내요. 말하는 동안 바로 글자가 나오는 Live Dictation이 모든 요금제에 배포되고 있어요.'},
 {term:'Space',text:'Plus 계정 사이드바에 생긴 작업 공간. Library(라이브러리)를 대신해 페이지·슬라이드·이미지·올린 파일을 모아 두고, Space를 쓸 수 있는 사람을 초대해 함께 고칠 수 있어요.'}
);
/* 2026-11-23 Codex 기능 보강에 맞춘 용어와 FAQ. 레슨 문장은 2026-11-23-codex-additions.js에 있다. */
glossary.push(
 {term:'계획 모드 (/plan)',text:'Codex 입력창에 /plan을 입력해 켜고 끄는 모드. 여러 단계 작업의 계획부터 세워요. 켜 두어도 “아직 수정하지 마”는 요청문에 그대로 적습니다.'},
 {term:'사이드 채팅',text:'지금 작업을 멈추지 않고 옆에서 잠깐 묻는 임시 대화. 입력창에 /side를 입력하거나 Windows에서 Ctrl+Alt+S를 눌러 엽니다.'},
 {term:'리뷰 창',text:'Codex 앱에서 바뀐 파일과 줄을 보여 주는 창(Ctrl+Shift+G). 프로젝트가 Git 저장소일 때 작동하고, 변경을 되돌리는(Revert) 버튼도 있어요.'},
 {term:'스킬 (Skill)',text:'자주 반복하는 작업 절차를 이름 붙여 저장해 둔 것. Codex에서는 $skill-creator로 만들고 $스킬이름으로 불러 써요. 늘 지킬 규칙은 AGENTS.md, 반복 절차는 스킬로 나눕니다.'},
 {term:'원격 연결',text:'휴대폰 ChatGPT 앱에서 내 컴퓨터의 Codex 작업을 보고 승인하도록 잇는 기능. 데스크톱 앱 설정 → Connections → Control this Mac or PC에서 QR 코드로 연결하며, 내가 소유한 기기만 연결합니다.'}
);
faqItems.push(
 {id:'import-agent',group:'Codex와 수업 운영 보드',question:'Claude Code나 Claude Cowork에서 쓰던 설정을 가져올 수 있나요?',answer:'ChatGPT 데스크톱 앱은 Claude Code, Claude Cowork, Cursor의 지침·설정·스킬·플러그인·프로젝트·최근 작업을 가져올 수 있어요. 설정 → Import를 엽니다(메뉴가 없으면 General의 Import other agent setup). Import를 누르고 가져올 프로그램을 고른 뒤 Continue, Select items to import에서 가져올 항목을 고르고 다시 Continue를 누르세요. 가져와도 원래 프로그램의 설정은 바뀌거나 지워지지 않아요. 로그인 연결이 필요한 플러그인은 앱에서 다시 승인해야 하는데, 학교 계정·업무 메일이 연결된 항목은 고르지 않는 편이 안전합니다. Claude를 처음 배우는 중이라면 자매 사이트 Claude 가이드(https://limhs06082-eng.github.io/gssam-claude-guide/)를 함께 보세요. 공식 안내: https://learn.chatgpt.com/docs/import',tags:'import 가져오기 claude 클로드 claude code cowork cursor 설정 옮기기 이전'},
 {id:'codex-mobile',group:'Codex와 수업 운영 보드',question:'휴대폰으로 Codex 진행 상황을 보고 승인할 수 있나요?',answer:'계정과 배포 상태에 따라 가능해요. 컴퓨터의 ChatGPT 데스크톱 앱에서 설정 → Connections → Control this Mac or PC를 열고 Set up 또는 Add를 누른 뒤 원격 접근을 승인합니다. 화면의 QR 코드를 휴대폰으로 찍고 같은 ChatGPT 계정으로 로그인해 연결을 승인하세요. 그다음 휴대폰 ChatGPT 앱의 Codex(예전 화면은 Remote)에서 연결한 컴퓨터를 고르면 진행 상황 보기, 권한 승인, 바뀐 파일 확인, 새 작업 시작을 할 수 있어요. 컴퓨터는 켜져 있고 인터넷에 연결돼 있어야 합니다. 내가 소유하고 믿을 수 있는 기기만 연결하고, 학교 공용 컴퓨터는 연결하지 마세요. 휴대폰에서 승인할 때도 “권한을 허용해 달라고 멈춰 있어요”의 기준을 그대로 씁니다. 공식 안내: https://learn.chatgpt.com/docs/mobile',tags:'휴대폰 모바일 핸드폰 mobile remote 원격 승인 qr 연결 아이폰 안드로이드'}
);
faqItems.push(...service.faqs);
/* 날짜별 업데이트 파일(예: 2026-12-08-research-update.js)이 window.GUIDE_EXTRA로 넘긴 FAQ·용어를 덧붙인다. id가 겹치면 넣지 않는다. */
const extra=window.GUIDE_EXTRA||{};
faqItems.push(...(extra.faqs||[]).filter(f=>!faqItems.some(x=>x.id===f.id)));
glossary.push(...(extra.glossary||[]).filter(g=>!glossary.some(x=>x.term===g.term)));
faqItems.find(f=>f.id==='progress').answer=`이 가이드의 학습 기록은 현재 브라우저에 저장됩니다. 회원가입이나 서버 전송은 없고 다른 기기에서는 이어지지 않아요. 기본 과정 ${baseCount()}편과 선택 서비스 확장 ${order.service.length}편, 총 ${keys.length}편의 완료를 따로 표시할 수 있어요.`;
faqItems.find(f=>f.id==='planned').question=`${keys.length}편을 모두 볼 수 있나요?`;
faqItems.find(f=>f.id==='planned').answer=`기본 과정 ${baseCount()}편과 서비스 확장 ${order.service.length}편을 읽을 수 있어요. 확장 실습의 서버 설치·외부 계정·비용 확인은 단계별로 필요하며, 실제로 해보지 않은 단계는 미실습으로 기록합니다.`;
function serviceBanner() {
 return `<section class="service-banner"><div><span class="badge ready">Codex 다음 단계 · 선택 확장 ${order.service.length}편</span><h2>내 도구를 실제 서비스로 발전시켜요</h2><p>Git·데이터 저장부터 서버·로그인·Railway·실시간 동기화까지.<br>휴대폰에서 바꾸고 교실 화면에서 함께 보는 수업 운영 보드로 배웁니다.</p></div><a class="button primary" href="#/service">확장 과정 살펴보기 ${icon('arrow')}</a></section>`;
}
function serviceSidebar(key) {
 return `<p class="sidebar-group">${groupNames.service}</p><a class="sidebar-link" href="#/service">${icon('book')} 확장 과정 안내</a><div class="service-sidebar">${service.chapters.map(ch=>`<details ${ch.keys.includes(key)?'open':''}><summary>${esc(ch.title)}${ch.advanced?' <span class="badge">심화</span>':''}</summary>${ch.keys.map(k=>`<a class="sidebar-link ${k===key?'active':''}" href="#/lesson/${k}" ${k===key?'aria-current="page"':''}>${esc(names[k])} ${progress.completed.includes(k)?'✓':''}</a>`).join('')}</details>`).join('')}</div>`;
}
/* 확장 8편(서버)부터 필요한 준비물 점검. 네 항목을 이 브라우저에 저장하고, 모두 켜기 전에는 8편 상단에 점검 안내를 띄운다. */
const readyKey='gssam-service-ready-v1';
const readyItems=[['terminal','터미널을 열어 봤어요','Windows 검색에서 “PowerShell”을 열고 글자를 입력하는 창이 뜨는지 확인했어요. 확장 8편부터는 이 창에 명령을 붙여 넣습니다.'],['node','Node.js가 설치되어 있어요','터미널에 node -v 를 입력했을 때 v로 시작하는 숫자가 나와요. 없으면 공식 사이트에서 LTS 버전을 설치한 뒤 다시 확인합니다.'],['github','GitHub 계정에 로그인할 수 있어요','확장 3~5편에서 만든 계정으로 github.com에 들어갈 수 있어요. 13편부터는 코드를 올리고 서비스와 연결합니다.'],['billing','외부 서비스의 비용 구조를 이해했어요','13편 이후의 Firebase·Railway는 결제 수단 등록을 요구할 수 있고 사용량에 따라 요금이 나올 수 있다는 점, 학교 공용 카드와 학생 정보는 쓰지 않는다는 점을 알고 있어요.']];
let ready={};
try{const saved=JSON.parse(localStorage.getItem(readyKey)||'null');if(saved&&typeof saved==='object')ready=Object.fromEntries(readyItems.filter(([id])=>saved[id]===true).map(([id])=>[id,true]));}catch{ready={};}
const isReady=()=>readyItems.every(([id])=>ready[id]);
const advancedKeys=service.chapters.filter(ch=>ch.advanced).flatMap(ch=>ch.keys);
const gateKey=order.service[7];
function serviceReadyPage() {
 const done=readyItems.filter(([id])=>ready[id]).length;
 return `<div class="container page-bottom">${heading('BEFORE LESSON 8','확장 8편부터 필요한 준비물 점검','1~7편은 계정과 비용 없이 따라올 수 있지만, 8편부터는 터미널과 외부 서비스가 필요합니다. 네 가지를 직접 확인하고 켜 주세요.')}<section class="ready-list" aria-label="준비물 점검">${readyItems.map(([id,label,text])=>`<button class="ready-item" data-ready="${id}" aria-pressed="${ready[id]?'true':'false'}"><span class="ready-mark">${ready[id]?'✓':''}</span><span><strong>${esc(label)}</strong><small>${esc(text)}</small></span></button>`).join('')}</section>${isReady()?`<aside class="milestone"><strong>준비 완료 · ${done}/4</strong><p>이제 서버와 API 편으로 넘어가도 좋아요. 막히면 언제든 7편까지의 내용만으로도 보드를 충분히 쓸 수 있습니다.</p><a class="button primary" href="#/lesson/${gateKey}">8편 시작 ${icon('arrow')}</a></aside>`:`<aside class="service-note"><strong>여기까지만 해도 충분해요 · ${done}/4</strong><p>네 항목이 모두 켜지지 않았다면 지금은 확장 7편까지가 알맞은 범위입니다. 수업 운영 보드는 1~7편의 저장·백업·GitHub만으로도 매일 쓸 수 있어요. 준비가 되면 이 페이지로 돌아와 다시 켜 주세요.</p><div class="button-row"><a class="button" href="#/lesson/${order.service[6]}">7편 다시 보기</a><a class="button" href="#/courses">기본 과정 학습 지도</a></div></aside>`}<p class="section-note">이 점검 결과는 완료 표시처럼 이 브라우저에만 저장됩니다.</p></div>`;
}
const progressSplit=()=>`기본 ${progress.completed.filter(k=>!order.service.includes(k)).length}/${keys.length-order.service.length} · 확장 ${progress.completed.filter(k=>order.service.includes(k)).length}/${order.service.length}`;
/* 선택 확장 과정 공통 안내. 기본 과정과 달리 터미널·외부 계정·비용이 필요하므로 모든 확장 편과 안내 페이지 상단에 같은 문장을 둔다. */
function serviceNote() {
 return `<aside class="service-note"><strong>선택 확장 과정 · 개발 경험이 있거나 강사와 함께 진행하는 분께 권해요.</strong><p>기본 ${baseCount()}편과 달리 터미널 사용, 외부 계정(GitHub·Firebase·Railway), 비용 확인이 필요합니다. 실제 학생 정보는 넣지 않고, 비밀 키와 결제 수단은 본인이 직접 관리하세요.</p></aside>`;
}
function servicePage() {
 return `<div class="container page-bottom">${heading('CODEX · NEXT STEP','내 도구를 서비스로 발전시키기','Codex 입문 뒤에 필요한 만큼 배우는 선택 확장 '+order.service.length+'편입니다. 같은 수업 운영 보드를 PC와 휴대폰이 함께 쓰는 도구로 넓혀요.')}${serviceNote()}<section class="service-summary"><h2>언제 시작하면 좋을까요?</h2><p>보드를 열고 수정·백업까지 해봤다면 시작하세요. Git·브라우저 저장은 먼저 배울 수 있고, 서버 설치·외부 계정·비용이 필요한 실제 배포는 뒤에 이어집니다. 계정 없이 내용을 읽을 수 있지만 실제 확인하지 않은 단계는 미실습으로 남깁니다.</p><ol class="service-flow" aria-label="보드 확장 흐름"><li>① 코드와 자료 보관</li><li>② 로컬 요청 연습</li><li>③ 로그인·권한</li><li>④ 서버·DB 연결</li><li>⑤ 실제 두 기기 자동 반영</li></ol><table class="service-roles"><caption>각각 무엇을 맡나요?</caption><thead><tr><th scope="col">도구·저장 장소</th><th scope="col">이 실습에서 맡는 일</th></tr></thead><tbody><tr><th scope="row">Git · GitHub</th><td>코드와 변경 이력을 기록·보관해요. 입력한 수업의 자동 동기화는 별개예요.</td></tr><tr><th scope="row">브라우저 저장 · JSON</th><td>현재 브라우저의 수업과 다른 기기로 옮길 백업을 보관해요.</td></tr><tr><th scope="row">Railway · PostgreSQL</th><td>요청을 처리하는 서버와 실제 공유 데이터를 보관할 DB를 연결해요.</td></tr><tr><th scope="row">Firebase Authentication</th><td>Google 로그인과 서버의 계정 확인을 맡아요. 이번에는 Firebase DB를 추가하지 않아요.</td></tr><tr><th scope="row">변경 알림</th><td>허용된 화면에 변화 소식을 보내 자동 갱신해요. DB 저장과 따로 확인해요.</td></tr></tbody></table><p>가상 수업·모둠 상태만 씁니다. 원본 보드는 보관하고 별도 확장 폴더에서 시작하세요. Railway는 현재 요금·결제·사용량 제한을 확인한 뒤 선택해서 실습합니다.</p><div class="button-row"><a class="button primary" href="#/lesson/savebackup">저장·백업부터 시작 ${icon('arrow')}</a><a class="button" href="#/lesson/workspace">Codex 입문부터 보기</a><a class="button" href="#/resources">기록표와 강사 안내</a></div></section>${service.chapters.map(ch=>`<section class="course-group"><h2>${esc(ch.title)} <span class="badge">${ch.keys.length}편</span></h2><p class="service-chapter-note">${esc(ch.description)}</p>${ch.keys.map(k=>`<a class="course-row published" href="#/lesson/${k}"><span class="order">${String(order.service.indexOf(k)+1).padStart(2,'0')}</span><span>${esc(lessons[k].title)}</span><span class="row-minutes">약 ${lessons[k].minutes}분</span><span class="badge ready">${progress.completed.includes(k)?'✓ 완료':'학습하기 →'}</span></a>`).join('')}</section>`).join('')}</div>`;
}
function card(key,i) {
 const config={chat:['chat','같이 생각하기','질문하고, 글을 다듬고, 아이디어를 정리해요. 익숙한 대화로 첫걸음을 시작합니다.','안내문 초안 다듬기'],work:['work','일 맡기기','자료와 목표를 전달하고 결과물을 받아요. 반복되는 문서 업무를 함께 해결합니다.','공개수업 안내자료 만들기'],codex:['code','내 도구 만들기','필요한 도구를 만들고, 고치고, 다시 써요. 코딩이 처음이어도 차근차근 함께합니다.','나만의 수업 운영 보드']}[key];
 const first=order[key][0],done=order[key].filter(k=>progress.completed.includes(k)).length;
 return `<a class="path-card ${key}" href="#/lesson/${first}"><div class="card-top"><span class="icon-tile">${icon(config[0])}</span><span class="card-number">PATH 0${i+1} · ${order[key].length}편</span></div><div class="product-name">${names[key]}</div><h3>${config[1]}</h3><p>${config[2]}</p><div class="card-example"><span>대표 실습 · ${config[3]}</span>${icon('arrow')}</div><div class="card-footer"><span class="badge">첫 편 · 약 ${lessons[first]?.minutes || 10}분</span>${done?`<span>✓ ${done}/${order[key].length} 완료</span>`:''}<span class="card-first">${esc(lessons[first]?.title || '')}</span></div></a>`;
}
function home() {
 return `<div class="container"><section class="home-hero"><div><div class="eyebrow">선생님의 일상에, AI 한 걸음</div><h1>처음이라도 괜찮아요.<br>하나씩, <em>내 것으로.</em></h1><p class="hero-desc">질문을 나누는 채팅부터, 결과물을 맡기는 일 맡기기,<br>나만의 도구를 만드는 Codex까지.<br>어려운 용어보다 직접 해보는 경험으로 배워요.</p><div class="button-row"><a class="button primary" href="#/start">15분, 가볍게 시작하기 ${icon('arrow')}</a><a class="button" href="#/courses">전체 학습 지도</a></div><p class="hero-foot">${icon('check')} 가이드 회원가입 없이 · 필요한 만큼 · 내 속도로</p></div><div class="hero-visual" role="img" aria-label="완성 예시 수업 운영 보드의 개념 그림. 실제 ChatGPT 화면이 아닙니다."><div class="mini-window"><div class="window-top"><i></i><i></i><i></i><span>나의 수업 운영 보드</span></div><div class="mini-body"><div class="mini-label"><span>3학년 · 과학</span><span>준비 완료</span></div><h3>자석의 성질을 탐구해요</h3><p>오늘 수업도, 나만의 흐름으로.</p><div class="mini-activity"><b>01</b><span>생각 열기</span><small>5분</small></div><div class="mini-activity current"><b>02</b><span>모둠별 탐구 활동</span><small>25분</small></div><div class="mini-activity"><b>03</b><span>배움 정리하기</span><small>10분</small></div></div></div><div class="float-note note-one">${icon('code')} 아이디어가 내 도구로</div><div class="float-note note-two">${icon('check')} 작은 성공부터 차근차근</div><span class="visual-caption">Codex 실습 결과물 · 개념 미리보기</span></div></section>
 ${progressBanner()}
 ${foundationRoute()}<section class="learning-section"><div class="section-top"><div><h2>오늘, 무엇을 해볼까요?</h2><p>입문 4편 다음에는 세 경로 중 지금 필요한 것을 고르세요. 각 경로는 첫 편부터 순서대로 이어집니다.</p></div><a class="text-link" href="#/courses">${keys.length}편 전체 보기 ${icon('arrow')}</a></div><div class="path-grid">${pathKeys.map(card).join('')}</div><div class="start-strip"><span class="strip-icon">${icon('leaf')}</span><div><h3>아직 무엇부터 할지 모르겠다면</h3><p>채팅으로 안내문 한 편을 다듬어 보세요. 첫 질문은 완벽하지 않아도 괜찮아요.</p></div><a href="#/lesson/chat" class="text-link">첫 실습 시작 ${icon('arrow')}</a></div></section>
 ${serviceBanner()}<section class="section-tools"><div class="tool-grid three"><a class="tool-link" href="#/examples">${icon('code')}<div><h3>Codex로 이런 것도 만들어요</h3><p>소음 신호등·달 모양·자리 바꾸기 등 예시를 직접 써 보세요.</p></div><span class="arrow">↗</span></a><a class="tool-link" href="#/resources">${icon('folder')}<div><h3>실습 자료, 여기 모아 두었어요</h3><p>가상 자료와 점검표를 준비하고 시작하세요.</p></div><span class="arrow">↗</span></a><a class="tool-link" href="#/help">${icon('help')}<div><h3>잠깐, 여기서 막혔나요?</h3><p>화면이 다르거나 결과가 이상할 때 찾아보세요.</p></div><span class="arrow">↗</span></a></div></section><aside class="teacher-note"><span class="avatar">G</span><div><strong>G쌤의 한마디</strong><p>모든 기능을 한 번에 알 필요는 없어요. 오늘 필요한 일 하나를 해보고,<br>다음에 또 필요할 때 돌아오세요. 이 가이드가 옆에서 도와드릴게요.</p></div></aside></div>`;
}
function progressBanner() {
 if(!progress.completed.length&&!progress.last) return '';
 const next=nextLesson(),done=progress.completed.length;
 return `<section class="progress-banner" aria-label="학습 진행"><div class="progress-text"><strong>${done?'다시 오셨네요.':'이어서 볼까요?'}</strong> ${next?`다음 학습은 <b>${esc(names[next])}</b>이에요.`:`${keys.length}편을 모두 마쳤어요. 필요한 편을 다시 찾아보세요.`}</div><div class="progress-track" aria-label="전체 학습 ${done}개 완료"><span style="width:${done/keys.length*100}%"></span></div><span class="progress-count">${done}/${keys.length} 완료</span>${next?`<a class="button primary small" href="#/lesson/${next}">${esc(names[next])} 시작 ${icon('arrow')}</a>`:`<a class="button small" href="#/courses">학습 지도 보기 ${icon('arrow')}</a>`}${progress.last&&progress.last!==next&&!progress.completed.includes(progress.last)?`<a class="text-link" href="#/lesson/${progress.last}">마지막으로 본 ${esc(names[progress.last])} →</a>`:''}</section>`;
}
function heading(eyebrow,title,description) {return `<header class="page-heading"><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(description)}</p></header>`;}
function foundationRoute() {
 const times=foundationKeys.map(key=>lessons[key].minutes),minimum=Math.min(...times),maximum=Math.max(...times);
 const duration=minimum===maximum?String(minimum):minimum+'~'+maximum;
 return '<section class="course-group foundation-route"><h2>기초부터 차근차근 · 공통 입문 4편</h2><p class="foundation-intro">각 '+duration+'분, 내게 필요한 곳부터 시작해도 좋아요. 읽고 직접 확인한 뒤 완료를 표시해 보세요.</p>'+foundationKeys.map((key,i)=>`<a class="course-row published" href="#/lesson/${key}"><span class="order">0${i+1}</span><span>${esc(lessons[key].title)}</span><span class="badge ready">${progress.completed.includes(key)?'✓ 완료':'약 '+lessons[key].minutes+'분 →'}</span></a>`).join('')+'</section>';
}
function startPage() {
 return `<div class="container page-bottom">${heading('YOUR FIRST STEP','15분, 첫 성공을 만들어 볼까요?','처음 5분은 차이를 이해하고, 다음 10분은 안내문 한 편을 다듬어 봅니다.')}${visualFigure('start')}<div class="intro-grid"><div class="intro-card"><span class="icon-tile">${icon('chat')}</span><h2>채팅은 대화하며</h2><p>생각을 정리하고 글을 다듬어요. 답을 보고 다시 부탁하면서 원하는 방향을 찾습니다.</p></div><div class="intro-card"><span class="icon-tile">${icon('work')}</span><h2>일 맡기기는 목표를 맡겨</h2><p>자료와 완료 조건을 주고 검토할 결과물을 받아요. 문서 작업과 자료 분석부터 시작해 봅니다.</p></div><div class="intro-card"><span class="icon-tile">${icon('code')}</span><h2>Codex는 만들고 고쳐</h2><p>작동하는 도구를 만들고 발전시켜요. 파일과 실행 결과를 확인하는 경험을 익힙니다.</p></div></div><div class="info-note">세 경로는 배우기 쉬운 출발점이에요. 기능은 서로 겹칩니다. 일 맡기기에서도 프로그램 관련 일을 할 수 있고, Codex로 문서를 만들 수도 있어요. <a href="https://learn.chatgpt.com/docs/get-started-with-chatgpt" target="_blank" rel="noopener noreferrer">공식 설명 확인 ↗</a></div>${foundationRoute()}<h2>바로 해보고 싶다면 · 첫날에는 여기까지만</h2><ol class="step-route"><li><span class="step-num">01</span><div><h3>내가 원하는 결과를 골라요 <span class="badge">2분</span></h3><p>오늘은 ‘학부모가 읽기 편한 안내문’을 목표로 정합니다.</p></div></li><li><span class="step-num">02</span><div><h3>ChatGPT를 열고 준비해요 <span class="badge">3분</span></h3><p>본인 계정으로 로그인하고 새 채팅을 여세요. 학생 개인정보는 필요하지 않아요.</p></div><a class="button small" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT 열기 ↗</a></li><li><span class="step-num">03</span><div><h3>초안을 받고 한 번 고쳐요 <span class="badge">10분</span></h3><p>예시를 복사하고, 사실을 확인하고, 길이를 줄이는 실습입니다.</p></div><a class="button primary small" href="#/lesson/chat">안내문 실습 ${icon('arrow')}</a></li></ol><aside class="teacher-note"><span class="avatar">G</span><div><strong>시작 전 확인</strong><p>이 사이트는 학습 안내서입니다. AI가 실행되는 곳은 ChatGPT 또는 Codex예요. 실습 가능한 기능은 계정과 사용 환경에 따라 달라질 수 있습니다. 기본 안내는 Windows 기준이며 Mac에서는 메뉴가 다를 수 있어요.</p></div></aside><h2>다른 도구로 넓혀 보기</h2><p class="section-note">각 경로는 첫 편부터 순서대로 이어집니다. 기본 과정 ${baseCount()}편과 선택 확장 ${order.service.length}편은 <a href="#/courses">학습 지도</a>에 있어요.</p><div class="tool-grid"><a href="#/lesson/${order.work[0]}" class="tool-link">${icon('work')}<div><h3>자료로 결과물 만들기</h3><p>안내문에서 배포용 안내자료로 넓혀 보세요.</p></div><span class="arrow">→</span></a><a href="#/lesson/${order.codex[0]}" class="tool-link">${icon('code')}<div><h3>나의 수업 도구 만들기</h3><p>수업 순서와 자료를 운영 보드로 모아 보세요.</p></div><span class="arrow">→</span></a></div></div>`;
}
/* 학습 지도 행. 선택 확장의 심화 묶음(13편 이후)은 접어 두고, 완료했거나 다음 추천이 그 안에 있을 때만 펼친다. */
function courseRows(g,next){const row=(key,i)=>{const done=progress.completed.includes(key),isNext=key===next;return `<a href="#/lesson/${key}" class="course-row published${done?' done':''}${isNext?' next':''}"><span class="order">${String(i+1).padStart(2,'0')}</span><span>${esc(lessons[key].title)}</span><span class="row-minutes">약 ${lessons[key].minutes}분</span><span class="badge ${done?'ready':isNext?'next':''}">${done?'✓ 완료':isNext?'다음 추천 →':(g.key==='start'?'학습하기 →':'실습하기 →')}</span></a>`;};if(g.key!=='service')return g.items.map(row).join('');const basic=g.items.filter(k=>!advancedKeys.includes(k)),adv=g.items.filter(k=>advancedKeys.includes(k));return basic.map(row).join('')+`<details class="advanced-group" ${adv.some(k=>progress.completed.includes(k)||k===next)?'open':''}><summary>심화 ${basic.length+1}~${g.items.length}편 · 개발 경험자용 <small>로그인·권한·Railway·실제 DB·실시간 동기화 — 준비물 점검 후 진행</small></summary>`+adv.map((k,i)=>row(k,basic.length+i)).join('')+'</details>';}
function coursesPage() {
 const next=nextLesson();
 return `<div class="container page-bottom">${heading('LEARNING MAP','내 속도로 따라가는 학습 지도','공통 입문부터 순서대로 배우거나, 지금 필요한 편으로 바로 이동하세요. 각 경로는 준비편이 먼저, 실습이 그다음입니다.')}<div class="info-note">현재 <strong>공통 입문 ${order.start.length}편 + 채팅 ${order.chat.length}편 + 일 맡기기 ${order.work.length}편 + Codex ${order.codex.length}편 + 선택 서비스 확장 ${order.service.length}편, 총 ${keys.length}편</strong>을 이용할 수 있습니다. 완료 표시와 다음 추천은 이 브라우저의 학습 기록을 따릅니다. <a href="#/service">확장 과정 준비·비용 안내 →</a></div><p class="section-note">기본 과정 ${baseCount()}편 약 ${Math.round(keys.filter(k=>!order.service.includes(k)).reduce((a,k)=>a+lessons[k].minutes,0)/60)}시간 · 선택 확장 ${order.service.length}편 약 ${Math.round(order.service.reduce((a,k)=>a+lessons[k].minutes,0)/60)}시간. 읽기와 기본 실습 기준이며 설치·가입·오류 해결 시간은 따로 듭니다.</p><div class="course-tabs" role="group" aria-label="학습 경로 필터">${[['all','전체'],['start','처음 시작'],...pathKeys.map(k=>[k,names[k]]),['service','서비스 확장']].map(([k,n])=>`<button data-filter="${k}" class="${k==='all'?'active':''}" aria-pressed="${k==='all'}">${n}</button>`).join('')}</div>${courses.map(g=>`<section class="course-group" data-group="${g.key}"><h2>${g.title} <span class="badge">${g.items.length}개 주제</span></h2>${g.key==='service'?'<p class="service-chapter-note">같은 보드로 저장·서버·DB·로그인·Railway·동기화를 배워요. 실제 공개 전에 서버 권한을 확인하며, Railway는 비용 확인 후 선택 실습합니다.</p>':''}${courseRows(g,next)}</section>`).join('')}</div>`;
}
/* 자료실: 처음 두 파일(계획서·준비 메모)이 채팅·일 맡기기 실습 대부분의 출발점이므로 맨 위에 따로 보여 주고, 나머지는 과정별로 묶는다. */
const resources = [
 {group:'starter',title:'공개수업 가상 계획서',description:'일정·모둠 구성·수업 흐름·평가·안전 유의까지 실제 계획서처럼 정리된 자료예요. 파일 질문·프로젝트·일 맡기기 실습이 이 파일로 시작합니다.',file:'2026-09-20-공개수업-계획.txt',meta:'TXT · 가상 자료 · 3학년 과학 · 7개 항목'},
 {group:'starter',title:'공개수업 준비 메모',description:'협의 결과·내부 준비·미확정 정보·문서 제작 요청이 섞인 실제 메모 같은 자료예요. 계획서와 함께 첨부해 학부모에게 전달할 정보와 구분해 보세요.',file:'2026-09-20-공개수업-메모.txt',meta:'TXT · 가상 자료 · 교사용 · 함정 3가지 포함'},
 {group:'chat',title:'채팅 활용 기록표',description:'후속 요청·네 가지 단서·이미지 대조·수업 적용을 기록합니다.',file:'2026-09-22-채팅활용-기록표.md',meta:'브라우저 기록지 · 작성 예시 포함',sheet:true},
 {group:'chat',title:'사진 질문용 가상 일정',description:'HTML을 브라우저로 열고 일정 카드만 캡처해 이미지 질문에 사용하세요.',file:'2026-09-22-사진질문-연습화면.html',meta:'HTML · 가상 일정 화면'},
 {group:'work',title:'탐구 준비물 가상 비교자료',description:'세 가지 가상 공급안의 가격·배송비·세트 구성·반품 조건을 비교합니다. 빈칸과 조건 차이가 함정이에요. 실제 견적이나 구매 추천 자료가 아닙니다.',file:'2026-09-21-탐구준비물-비교자료.csv',meta:'CSV · 일 맡기기 비교·분석 실습'},
 {group:'work',title:'공개수업 검토용 초안',description:'가정통신문 모양으로 만든 초안에 오류 다섯 가지를 숨겨 두었습니다. 계획·메모와 대조하고 고쳐 보세요. 실제 배포 금지.',file:'2026-09-21-공개수업-검토용초안.txt',meta:'TXT · 의도적 오류가 있는 가상 자료'},
 {group:'work',title:'일 맡기기 결과 검토표',description:'초안 대조와 비교표 계산을 직접 채운 뒤, 접어 둔 확인 기준을 펼쳐 맞춰 보는 점검표입니다.',file:'2026-09-21-Work-결과검토표.md',meta:'브라우저 기록지 · 확인 기준 포함',sheet:true},
 {group:'work',title:'일 맡기기 작업설계표',description:'작업 환경·자료·완료 조건·방향 변경·재사용을 기록합니다.',file:'2026-09-22-Work-작업설계표.md',meta:'브라우저 기록지 · 작성 예시 포함',sheet:true},
 {group:'codex',title:'Codex 준비 점검표',description:'실습 폴더·파일·브라우저 저장 자료를 구분하고 실행 결과를 기록합니다.',file:'2026-09-21-Codex-준비점검표.md',meta:'브라우저 기록지 · 시작 위치와 실행 확인',sheet:true},
 {group:'codex',title:'Codex 실습 기록표',description:'기획의 완료 조건, 오류 재현 기록, 공개 전후 점검을 한 장의 기록으로 이어갑니다.',file:'2026-09-21-Codex-실습기록표.md',meta:'브라우저 기록지 · 기획·수정·배포 기록',sheet:true},
 {group:'codex',title:'Codex 수정·복원 기록표',description:'작은 변경의 영향과 코드·수업 데이터 복원 결과를 따로 기록합니다.',file:'2026-09-21-Codex-수정복원기록표.md',meta:'브라우저 기록지 · 변경 검토와 복원 확인',sheet:true},
 {group:'common',title:'결과물 확인 체크리스트',description:'안내문과 운영 보드를 사용하기 전에 직접 확인할 항목을 모았습니다.',file:'2026-09-20-실습-체크리스트.md',meta:'브라우저 기록지 · 체크하며 확인',sheet:true}
];
resources.push(...service.resources);
const resourceGroups=[['chat','ChatGPT 채팅'],['work','ChatGPT 일 맡기기'],['codex','Codex'],['service','Codex 서비스 확장'],['common','공통']];
function resourcesPage() {
 const card=r=>`<article class="resource-card">${icon('download')}<h2>${r.title}</h2><p>${r.description}</p><div class="file-meta">${r.meta}</div>${r.sheet?`<a class="button small primary" href="./${encodeURIComponent(r.file.replace(/\.md$/,'.html'))}" target="_blank" rel="noopener noreferrer">기록지 열기 · 바로 적고 인쇄 ↗</a><p><a class="button small" href="./${encodeURIComponent(r.file)}" download="${r.file}">텍스트 파일로 받기 ${icon('download')}</a></p>`:`<a class="button small" href="./${encodeURIComponent(r.file)}" download="${r.file}">자료 내려받기 ${icon('download')}</a>`}</article>`;
 const starters=resources.filter(r=>r.group==='starter');
 const example=`<article class="resource-card">${icon('code')}<h2>수업 운영 보드 완성 예시</h2><p>수업 만들기·활동 편집·진행 화면·저장·백업을 직접 경험해 보세요. Codex 준비 3편과 수정·복원 3편은 이 파일로 연습합니다.</p><div class="file-meta">브라우저에서 실행 · 개인정보 입력 없이</div><a class="button small" href="./2026-09-20-classroom-board.html" target="_blank" rel="noopener noreferrer">완성 예시 열기 ↗</a><p><a class="button small" href="./2026-09-20-classroom-board.html" download="2026-09-20-classroom-board.html">실습용 HTML 내려받기</a></p></article>`;
 return `<div class="container page-bottom">${heading('PRACTICE KIT','연습할 자료부터 준비해요','실제 학생 정보 없이도 충분히 실습할 수 있도록 가상 자료를 준비했습니다.')}<section class="starter-files" aria-labelledby="starter-title"><div><span class="badge ready">처음이면 이 두 파일</span><h2 id="starter-title">계획서와 준비 메모부터 받아 두세요</h2><p>파일 질문, 프로젝트, 일 맡기기 첫 실습이 모두 이 두 파일을 씁니다. 학생 정보가 없는 가상 자료이고, 다운로드 폴더에 저장돼요.</p></div><div class="button-row">${starters.map(r=>`<a class="button primary" href="./${encodeURIComponent(r.file)}" download="${r.file}">${r.title} ${icon('download')}</a>`).join('')}</div></section><div class="resource-grid">${resourceGroups.map(([g,label])=>`<h2 class="resource-group">${label}</h2>`+resources.filter(r=>r.group===g).map(card).join('')+(g==='codex'?example:'')).join('')}</div><div class="info-note">기록표는 <strong>기록지 열기</strong>를 누르면 브라우저에서 바로 적고 인쇄·PDF로 저장할 수 있어요. 적은 내용은 그 브라우저에만 남습니다. 다운로드한 자료는 모두 실습을 위해 만든 가상 내용입니다. 실제 학부모 안내문으로 그대로 사용하지 마세요. 파일 질문·프로젝트·일 맡기기 실습에서는 계획서와 준비 메모 두 파일을 함께 사용합니다.</div><h2>자료를 받았다면</h2><div class="button-row"><a class="button" href="#/lesson/files">파일 질문부터 연습하기 →</a><a class="button" href="#/lesson/projects">프로젝트로 모아 쓰기 →</a><a class="button primary" href="#/lesson/environment">일 맡기기 과정 시작 ${icon('arrow')}</a><a class="button" href="#/lesson/workspace">Codex 과정 시작</a></div></div>`;
}
function helpPage() {
 return `<div class="container page-bottom">${heading('WHEN YOU GET STUCK','막혔을 때, 여기서 다시 시작해요','처음부터 다시 할 필요는 없어요. 지금 겪는 상황과 가장 가까운 항목을 골라 보세요.')}<div class="button-row" style="margin-bottom:27px"><button class="button" data-search>${icon('help')} 증상이나 오류로 검색</button><a class="button" href="#/help?section=glossary">${icon('book')} 용어 사전</a><a class="text-link" href="https://learn.chatgpt.com/docs/get-started-with-chatgpt" target="_blank" rel="noopener noreferrer">공식 사용 안내 ↗</a></div>${[...new Set(faqItems.map(f=>f.group))].map(g=>`<section class="faq-group"><h2>${g}</h2>${faqItems.filter(f=>f.group===g).map(f=>`<details class="faq" id="faq-${f.id}"><summary>${f.question}</summary><p>${f.answer}</p></details>`).join('')}</section>`).join('')}<section id="glossary" class="glossary anchor-section" aria-labelledby="glossary-title"><h2 id="glossary-title">용어 사전</h2><p class="section-note">본문에서 처음 만나는 말을 한 줄씩 풀었어요. 검색창에 용어를 입력해도 이곳으로 옵니다.</p><dl>${glossary.map(g=>`<div><dt>${esc(g.term)}</dt><dd>${esc(g.text)}</dd></div>`).join('')}</dl></section><aside class="teacher-note"><span class="avatar">G</span><div><strong>오류를 설명하는 세 문장</strong><p>“이 순서로 눌렀어요. 이렇게 될 줄 알았어요. 실제로는 이렇게 나왔어요.”<br>이 세 가지를 함께 알려주면 수정할 곳을 찾기 쉬워집니다.</p></div></aside></div>`;
}
/* 설명 그림(2026-12-08): Codex 이미지 생성으로 만든 개념 그림을 레슨 위쪽에 한 장씩 보여 준다.
   실제 화면 캡처(GUIDE_SCREENS)와 헷갈리지 않도록 “설명 그림” 표시와 캡션을 함께 붙이고, 그림 속 글자는 캡션에서 다시 풀어 쓴다. */
function visualFigure(key) {
 const v=(window.GUIDE_VISUALS||{})[key];if(!v)return "";
 return `<figure class="concept-figure${v.height>v.width?" portrait":""}" id="concept-${esc(key)}"><img src="${esc(v.image)}" width="${v.width}" height="${v.height}" alt="${esc(v.alt)}" loading="lazy" decoding="async"><figcaption><span class="concept-label">${esc(v.label||"설명 그림")}</span>${esc(v.caption)}</figcaption></figure>`;
}
function lessonPage(key) {
 const l=lessons[key];if(!keys.includes(key)||!l)return notFound();
 progress.last=key;saveProgress();
 const pos=position(key),at=keys.indexOf(key),prevKey=keys[at-1],nextKey=keys[at+1];
 return `<div class="lesson-shell"><aside class="lesson-sidebar"><p class="sidebar-title">작은 성공부터, 차근차근</p><a class="sidebar-link" href="#/start">${icon('leaf')} 처음 시작하기</a>${['start',...pathKeys].map(g=>`<p class="sidebar-group">${groupNames[g]}</p>`+order[g].map(k=>`<a class="sidebar-link ${k===key?'active':''}" href="#/lesson/${k}" ${k===key?'aria-current="page"':''}>${icon(foundationKeys.includes(k)?'book':k==='codex'?'code':k)}${names[k]} ${progress.completed.includes(k)?'✓':''}</a>`).join('')).join('')}${serviceSidebar(key)}<a class="sidebar-link" href="#/resources">${icon('folder')} 실습 자료</a><a class="sidebar-link" href="#/help">${icon('help')} 문제 해결</a><div class="sidebar-note">전체 학습 ${progress.completed.length}/${keys.length} 완료<br>${progressSplit()}<br>학습 기록은 이 브라우저에<br>저장됩니다.</div></aside><article class="lesson-article"><div class="breadcrumb"><a href="#/">홈</a><span>/</span><a href="#/courses">학습 과정</a><span>/</span><span>${names[key]}</span></div><div class="eyebrow">${esc(l.eyebrow)}</div><p class="lesson-position">${pos.label} ${pos.index}/${pos.total} · 다음: ${esc(nextKey?names[nextKey]:'전체 학습 지도')}</p><h1 class="lesson-title">${esc(l.title)}</h1><p class="lesson-summary">${esc(l.summary)}</p><div class="lesson-meta"><span class="badge">${pos.label} ${pos.index}/${pos.total}</span><span>약 ${l.minutes}분</span><span>Windows 기본 안내</span><span>${esc(l.checkedDate || '2026-09-20')} ${pos.group==='service'?'문서 검토':'확인'}</span></div>${pos.group==='service'?'<aside class="service-lesson-note">Codex 다음 단계 · 선택 확장입니다. <a href="#/service">전체 흐름과 준비물</a>을 먼저 확인하세요. 안내 사이트에서 서버가 실행되는 것은 아니며, 요청문은 별도 실습 폴더의 Codex에 보냅니다. 설치·가입 대기 시간은 개인별로 달라요.</aside>':''}<div class="outcome"><strong>오늘의 완성 목표</strong><p>${esc(l.outcome)}</p></div>${visualFigure(key)}${order.service.includes(key)?serviceNote():''}${key===gateKey&&!isReady()?`<aside class="gate-note"><strong>8편부터는 준비물이 필요해요.</strong><p>터미널·Node.js·GitHub 계정·비용 이해, 네 가지를 먼저 점검하세요. 아직이면 7편까지만으로도 충분합니다.</p><a class="button small" href="#/service-ready">준비물 점검하기 →</a></aside>`:''}${advancedKeys.includes(key)?`<aside class="advanced-note"><strong>심화 · 개발 경험자용 (13~${order.service.length}편)</strong><p>로그인·권한·Railway·실제 DB·실시간 동기화는 외부 계정과 결제 수단이 필요하고 오류 해결에 시간이 듭니다. 준비물 점검을 통과한 뒤, 가능하면 강사와 함께 진행하세요.</p><a class="button small" href="#/service-ready">준비물 점검 →</a></aside>`:''}${l.caution?`<aside class="caution-box"><strong>주의</strong><p>${esc(l.caution)}</p></aside>`:''}
 ${key==='codex'?`<aside class="demo-banner"><strong>먼저 완성 모습을 경험해 보세요</strong><p>수업을 복제하고, 활동을 옮기고, 진행 화면을 열어 보세요. 직접 만들 도구가 한결 선명해집니다.</p><a class="button small" href="./2026-09-20-classroom-board.html" target="_blank" rel="noopener noreferrer">수업 운영 보드 열기 ↗</a></aside>`:''}
 <section id="prepare" class="anchor-section"><h2>시작 전에 준비해요</h2><ul>${l.prerequisites.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>${key==='work'?'<a class="button small" href="#/resources">실습 자료 받으러 가기 →</a>':''}${key==='codex'?'<p class="source-caption">Codex를 처음 여는 경우 <a href="https://learn.chatgpt.com/docs/quickstart" target="_blank" rel="noopener noreferrer">공식 시작 안내</a>에서 현재 설치·로그인 방법을 확인하세요. 계정과 앱에 따라 선택 화면이 다를 수 있습니다.</p>':''}</section><section id="practice" class="anchor-section"><h2>직접 해봅시다</h2>${l.steps.map((s,i)=>`<section class="lesson-step" id="step-${i+1}"><div class="step-heading"><span class="number">${i+1}</span><h3>${esc(s.title.replace(/^\d+\.\s*/,''))}</h3></div><p>${esc(s.text)}</p>${s.links?.length?`<div class="button-row">${s.links.map(link=>{const external=!link.url.startsWith('#');return `<a class="button small" href="${esc(link.url)}" ${external?'target="_blank" rel="noopener noreferrer"':''}>${esc(link.label)} ${external?'↗':'→'}</a>`;}).join('')}</div>`:''}${s.prompt?`<div class="prompt-box"><div class="prompt-top"><span>${esc(s.promptLabel||'이렇게 말해보세요')}</span><button class="copy-button" data-copy="${key}:${i}">${icon('copy')} 복사</button></div><pre>${esc(s.prompt)}</pre></div>`:''}</section>`).join('')}</section><section id="success" class="anchor-section"><h2>이렇게 나오면 성공입니다</h2><ul class="success-list">${l.checks.map(c=>`<li>${icon('check')}<span>${esc(c)}</span></li>`).join('')}</ul></section><section id="trouble" class="anchor-section"><h2>잘 안 된다면</h2>${l.troubleshooting.map(f=>`<details class="faq"><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`).join('')}</section><section id="tip" class="anchor-section"><h2>G쌤 팁</h2><p>${esc(l.tip)}</p></section><div class="sources">공식 근거 · 화면과 제공 기능은 업데이트될 수 있어요.<br>${l.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ↗</a>`).join('')}</div><div class="complete-panel"><div><strong>직접 해보셨나요?</strong><p>결과를 확인했다면 학습 기록을 남겨 주세요.</p></div><button class="button primary" data-complete="${key}" aria-pressed="${progress.completed.includes(key)}">${progress.completed.includes(key)?'✓ 학습 완료 · 취소':'완료로 표시'}</button></div>${key===order.codex[order.codex.length-1]?`<aside class="milestone"><strong>기본 과정 ${baseCount()}편을 모두 마쳤어요.</strong><p>채팅·일 맡기기·Codex 세 경로를 끝까지 따라오셨습니다. 이어지는 선택 확장 ${order.service.length}편은 터미널·외부 계정·비용 확인이 필요한 심화 과정이에요. 필요한 분만, 가능하면 강사와 함께 진행하세요.</p><a class="button small" href="#/courses">학습 지도에서 완료 확인 →</a></aside>`:''}<nav class="lesson-nav" aria-label="이전 다음 학습"><a class="nav-button prev" href="${prevKey?`#/lesson/${prevKey}`:'#/start'}"><small>이전</small><span>${prevKey?names[prevKey]:'처음 시작하기'}</span></a><a class="nav-button next" href="${nextKey?`#/lesson/${nextKey}`:'#/courses'}"><small>${nextKey&&order.service.includes(nextKey)&&!order.service.includes(key)?'다음 · 선택 확장':'다음'}</small><span>${nextKey?names[nextKey]:'전체 학습 지도'}</span></a></nav></article><aside class="lesson-toc"><p>이 페이지에서</p>${[['prepare','시작 전 준비'],['practice','직접 해봅시다'],['success','성공 기준'],['trouble','잘 안 된다면'],['tip','G쌤 팁']].map(([id,t])=>`<a href="#/lesson/${key}?section=${id}" data-scroll="${id}">${t}</a>`).join('')}<p class="tip-small">예시 요청문은 출발점이에요.<br>나의 상황에 맞춰<br>조금씩 바꿔 보세요.</p></aside></div>`;
}
/* 만든 사람 소개. Claude 가이드(gssam-claude-guide)의 /about 페이지와 같은 내용을 이 사이트에 맞게 옮겼다.
   이메일은 수집 봇을 피하려고 [at]으로 적고 mailto 링크를 만들지 않는다. */
function aboutPage(){
 const roles=['AI 디지털 선도학교 교사지원단','AI 중점학교, AI 디지털 선도학교 운영','지식샘터 지식샘(교사 연수 강사)'];
 return `<div class="container page-bottom">${heading('ABOUT','만든 사람','이 가이드를 만든 G쌤을 소개합니다.')}<div class="about-body">
<section aria-labelledby="about-intro"><h2 id="about-intro">소개</h2><p>안녕하세요. 이 사이트를 만든 G쌤입니다.</p><p>15년째 초등학교에서 아이들을 가르치고 있고, 지금은 교무부장을 맡고 있습니다. 2023년부터 수업과 학교 업무에 여러 AI를 써 왔고, 요즘은 수업에 AI를 적용하는 방법과 바이브코딩을 주제로 선생님들과 연수를 하고 있습니다.</p></section>
<section aria-labelledby="about-work"><h2 id="about-work">하고 있는 일</h2><ul>${roles.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></section>
<section aria-labelledby="about-site"><h2 id="about-site">이 사이트에 대해</h2><p>ChatGPT와 Codex를 처음 쓰는 선생님과 비개발자가 부담 없이 시작할 수 있도록 만든 개인 학습 자료입니다. 레슨마다 나오는 “G쌤 팁”은 수업과 업무에 직접 써 보며 얻은 요령입니다.</p><p>OpenAI의 공식 자료가 아니며, ChatGPT·Codex 앱의 화면과 기능은 업데이트에 따라 달라질 수 있습니다. 바뀐 내용은 확인하는 대로 고쳐 두고 있습니다.</p><p>Claude를 배우고 싶다면 자매 사이트 <a class="text-link" href="https://limhs06082-eng.github.io/gssam-claude-guide/" target="_blank" rel="noopener noreferrer">G쌤의 Claude 초보자 가이드 ↗</a>도 있어요.</p></section>
<section aria-labelledby="about-contact"><h2 id="about-contact">연락처</h2><p>틀린 내용을 발견하셨거나 궁금한 점이 있으면 이메일로 알려 주세요.</p><p class="about-mail">이메일: limhs06082 [at] gmail.com</p><p>보내실 때 [at]을 @로 바꿔 주세요.</p></section>
</div></div>`;
}
/* Codex 예시: 요청문 하나로 만든 교실 도구. 데이터는 2026-12-08-examples.js(window.GUIDE_EXAMPLES). */
function examplesPage(){
 const ex=window.GUIDE_EXAMPLES||[];
 const open=e=>`href="./${encodeURIComponent(e.file)}" target="_blank" rel="noopener noreferrer"`;
 return `<div class="container page-bottom">${heading('CODEX SHOWCASE','Codex로 이런 것도 만들 수 있어요','요청문 하나로 마이크·소리·음성·시뮬레이션까지 쓰는 교실 도구를 만든 예시입니다. 화면을 누르면 새 탭에서 바로 써 볼 수 있어요.')}<div class="info-note">아래 예시는 모두 카드 속 요청문을 Codex에 그대로 보내 만든 결과입니다. Codex가 먼저 계획을 보여 주면 “좋아, 그 계획대로 진행해 줘.”라고 답했고, 만든 뒤 브라우저에서 직접 눌러 확인했습니다. 모두 인터넷 연결 없이 동작하는 HTML 파일 하나이며 학생 정보를 어디에도 보내지 않습니다. 같은 요청문이라도 Codex가 만드는 화면은 할 때마다 조금씩 다릅니다.</div><div class="example-grid">${ex.map((e,i)=>`<article class="example-card" id="example-${esc(e.id)}"><a class="example-shot" ${open(e)} aria-label="${esc(e.title)} 새 탭에서 열기"><img src="./${encodeURIComponent(e.image)}" width="1200" height="750" alt="${esc(e.alt)}" loading="lazy"></a><div class="example-body"><span class="badge">${esc(e.subject)}</span><h2>${esc(e.title)}</h2><p>${esc(e.wow)}</p><p class="example-point"><strong>요청문의 비결</strong>${esc(e.point)}</p><div class="button-row"><a class="button small primary" ${open(e)}>직접 열어 보기 ↗</a>${e.note?`<span class="example-note">${esc(e.note)}</span>`:''}</div><details class="example-prompt"><summary>Codex에 보낸 요청문 보기</summary><div class="prompt-box"><div class="prompt-top"><span>이렇게 말해보세요</span><button class="copy-button" data-copy="example:${i}">${icon('copy')} 복사</button></div><pre>${esc(e.prompt)}</pre></div></details></div></article>`).join('')}</div><section class="example-common" aria-labelledby="example-common-title"><h2 id="example-common-title">여섯 요청문의 공통점</h2><ul><li><strong>무엇을, 어떤 형태로</strong> 만들지 첫 줄에 적었어요. “index.html 파일 하나로”</li><li><strong>눌렀을 때 무슨 일이 일어나는지</strong>를 한 줄에 하나씩 적었어요.</li><li><strong>지켜야 할 것</strong>을 따로 적었어요. 녹음하지 않기, 이름을 밖으로 보내지 않기, 인터넷 없이 동작하기.</li><li><strong>누가, 어디서</strong> 쓰는지 적었어요. 교실 뒤에서도 보이게, 태블릿 손가락으로 누르기 쉽게.</li></ul><p>처음 결과가 완벽하지 않아도 괜찮아요. 직접 눌러 보고 “신호등이 너무 자주 깜빡여”처럼 본 대로 말하면 Codex가 고쳐 줍니다. 마이크·소리·음성을 쓰는 도구는 수업 전에 교실 컴퓨터에서 꼭 한 번 열어 보세요.</p></section><div class="button-row"><a class="button primary" href="#/lesson/workspace">Codex 과정 처음부터 ${icon('arrow')}</a><a class="button" href="#/lesson/plan">만들기 전에 계획 세우기 →</a></div></div>`;
}
function notFound(){return `<div class="container">${heading('TAKE A STEP BACK','이 페이지는 찾을 수 없어요.','홈이나 학습 지도에서 다시 시작해 주세요.')}<div class="empty-state"><a class="button primary" href="#/">홈으로 돌아가기</a></div></div>`;}
let currentRoute='';
function render() {
 const route=(location.hash.slice(1)||'/');const [path,query]=route.split('?');const params=new URLSearchParams(query||'');currentRoute=path;
 const page=path==='/'?home:path==='/start'?startPage:path==='/service'?servicePage:path==='/service-ready'?serviceReadyPage:path==='/courses'?coursesPage:path==='/resources'?resourcesPage:path==='/help'?helpPage:path==='/about'?aboutPage:path==='/examples'?examplesPage:path.startsWith('/lesson/')?()=>lessonPage(path.split('/')[2]):notFound;
 main.innerHTML=page();if(searchDialog.open)searchDialog.close();
 const sidebar=$('.lesson-sidebar'),activeLesson=$('.lesson-sidebar [aria-current="page"]');
 if(sidebar&&activeLesson) sidebar.scrollTop+=activeLesson.getBoundingClientRect().top-sidebar.getBoundingClientRect().top-40;
 const key=path.split('/')[2];document.title=(path==='/'?'':path.startsWith('/lesson/')&&lessons[key]?lessons[key].title+' · ':({'/start':'처음 시작하기','/service':'서비스 확장','/courses':'학습 지도','/resources':'실습 자료','/help':'문제 해결','/service-ready':'확장 준비물 점검','/about':'만든 사람','/examples':'Codex 예시'}[path]||'페이지 찾기')+' · ')+'G쌤의 AI 교실';
 document.querySelectorAll('.top-nav a').forEach(a=>{const active=a.hash==='#'+path||((path.startsWith('/lesson/')||path==='/service')&&a.hash==='#/courses');a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 $('.top-nav').classList.remove('open');$('.mobile-menu').setAttribute('aria-expanded','false');$('.mobile-menu').setAttribute('aria-label','메뉴 열기');
 const root=document.documentElement,previous=root.style.scrollBehavior;root.style.scrollBehavior='auto';window.scrollTo(0,0);root.style.scrollBehavior=previous||'';main.focus({preventScroll:true});
 if(params.has('faq')){const item=document.getElementById('faq-'+params.get('faq'));if(item){item.open=true;requestAnimationFrame(()=>item.scrollIntoView({block:'center'}));}}
 if(params.has('section')){const item=document.getElementById(params.get('section'));if(item)requestAnimationFrame(()=>item.scrollIntoView());}
 if(!storageOK)warnStorage();
}
const searchDialog=$('#search-dialog');
const searchData=[{title:'내 도구를 서비스로 발전시키기',category:'선택 확장',url:'#/service',body:'서비스 확장 과정 준비물 단계 Git GitHub 데이터베이스 서버 로그인 동기화 Railway'},...keys.filter(k=>lessons[k]).map(k=>({title:lessons[k].title,category:names[k],group:groupNames[groupOf(k)],url:`#/lesson/${k}`,body:[names[k],groupNames[groupOf(k)],lessons[k].title,lessons[k].summary,...lessons[k].steps.map(s=>s.text+' '+(s.prompt||'')),...lessons[k].troubleshooting.map(t=>t.question+' '+t.answer)].join(' ')})),...faqItems.map(f=>({title:f.question,category:'문제 해결',group:service.faqs.includes(f)?groupNames.service:undefined,url:`#/help?faq=${f.id}`,body:f.answer+' '+f.tags})),{title:'용어 사전',category:'문제 해결',url:'#/help?section=glossary',body:glossary.map(g=>g.term+' '+g.text).join(' ')},{title:'실습 자료 내려받기',category:'자료실',url:'#/resources',body:'공개수업 계획서 메모 파일 다운로드 체크리스트 완성 예시'},{title:'15분, 첫 성공을 만들어 볼까요?',category:'처음 시작하기',url:'#/start',body:'처음 차이 계정 시작 채팅 일 맡기기 Work Codex 생각 수준'},{title:'만든 사람 · G쌤 소개',category:'이 가이드',url:'#/about',body:'G쌤 소개 만든 사람 제작자 연락처 이메일 교사 연수 지식샘터'},{title:'Codex로 이런 것도 만들 수 있어요',category:'Codex 예시',url:'#/examples',body:'바이브코딩 예시 쇼케이스 '+(window.GUIDE_EXAMPLES||[]).map(e=>e.title+' '+e.subject+' '+e.wow).join(' ')}];
/* 빈 검색은 학습 순서대로 보여 준다. 선택 확장 안내는 가장 어려운 과정이므로 목록 맨 뒤로 보낸다. */
searchData.push(...searchData.splice(searchData.findIndex(r=>r.url==='#/service'),1));
/* 초보자가 실제로 입력하는 말을 사이트 용어로 넓혀 준다. 검색어 한 단어가 아래 후보 중 하나라도 본문에 있으면 맞는 것으로 본다. */
const synonyms={'코덱스':['codex'],'프롬프트':['요청문','요청'],'챗지피티':['chatgpt'],'챗gpt':['chatgpt'],'지피티':['chatgpt'],'gpt':['chatgpt'],'워크':['work'],'업로드':['첨부'],'붙여넣기':['붙여'],'붙여넣':['붙여'],'캡처':['화면','캡처'],'스크린샷':['화면','캡처'],'회원가입':['가입'],'가입':['가입','계정'],'에러':['오류'],'버그':['오류'],'다운로드':['내려받','다운로드'],'다운':['내려받'],'지침':['프로젝트','지침'],'되돌리기':['되돌'],'삭제':['지우','삭제'],'사진':['사진','이미지','화면'],'이미지':['이미지','사진'],'복사':['복사','붙여'],'깃':['git'],'깃허브':['github'],'리포지토리':['repository','저장소'],'레일웨이':['railway'],'db':['db','데이터베이스'],'디비':['데이터베이스'],'싱크':['동기화'],'커밋':['커밋','git'],'푸시':['push'],'환경 변수':['환경변수'],'모바일':['휴대폰','mobile'],'핸드폰':['휴대폰'],'클로드':['claude'],'제작자':['만든 사람']};
/* 검색 순위: 경로 이름 일치 3점, 제목 2점, 짧은 이름 1점. 같은 점수면 기본 과정이 선택 확장보다 먼저, 그다음 학습 순서. */
function search(){const query=$('#search-input').value.trim().toLocaleLowerCase();const words=query.split(/\s+/).filter(Boolean);const hit=(text,w)=>[w,...(synonyms[w]||[])].some(v=>text.includes(v));const result=searchData.filter(r=>{const hay=(r.title+' '+r.category+' '+(r.group||'')+' '+r.body).toLocaleLowerCase();return words.every(w=>hit(hay,w));}).map((r,i)=>({r,i,score:words.reduce((s,w)=>s+Math.max(hit((r.group||'').toLocaleLowerCase(),w)?3:0,hit(r.title.toLocaleLowerCase(),w)?2:0,hit(r.category.toLocaleLowerCase(),w)?1:0),0),svc:r.group===groupNames.service?1:0})).sort((a,b)=>b.score-a.score||a.svc-b.svc||a.i-b.i).map(x=>x.r);$('#search-results').innerHTML=result.length?result.slice(0,12).map(r=>`<a class="search-result" href="${r.url}" data-search-result><strong>${esc(r.title)}</strong><small>${esc(r.category)}</small></a>`).join(''):`<p class="search-empty">“${esc(query)}”에 맞는 결과가 없어요.<br>‘파일’, ‘저장’, ‘일 맡기기’처럼 짧게 검색해 보세요.</p>`;}
function openSearch(){searchDialog.showModal();$('#search-input').value='';search();$('#search-input').focus();}
document.addEventListener('click',async event=>{
 const target=event.target.closest('button,a');if(!target)return;
 if(target.hasAttribute('data-search'))openSearch();
 if(target.hasAttribute('data-close-search'))searchDialog.close();
 if(target.hasAttribute('data-search-result'))searchDialog.close();
 if(target.classList.contains('mobile-menu')){const isOpen=$('.top-nav').classList.toggle('open');target.setAttribute('aria-expanded',String(isOpen));target.setAttribute('aria-label',isOpen?'메뉴 닫기':'메뉴 열기');}
 if(target.dataset.filter){const filter=target.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter===filter);b.setAttribute('aria-pressed',String(b.dataset.filter===filter));});document.querySelectorAll('[data-group]').forEach(g=>g.hidden=filter!=='all'&&g.dataset.group!==filter);}
 if(target.dataset.ready){ready[target.dataset.ready]=!ready[target.dataset.ready];try{localStorage.setItem(readyKey,JSON.stringify(ready));}catch{}main.innerHTML=serviceReadyPage();}
 if(target.dataset.scroll){event.preventDefault();document.getElementById(target.dataset.scroll)?.scrollIntoView({behavior:'smooth'});}
 if(target.dataset.copy){const [key,index]=target.dataset.copy.split(':');const value=key==='example'?window.GUIDE_EXAMPLES[Number(index)].prompt:lessons[key].steps[Number(index)].prompt;try{await navigator.clipboard.writeText(value);toast('요청문을 복사했어요. ChatGPT 또는 Codex에 붙여 넣으세요.');}catch{const text=target.closest('.prompt-box').querySelector('pre');const range=document.createRange();range.selectNodeContents(text);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);toast('자동 복사를 사용할 수 없어요. 선택된 요청문을 Ctrl+C로 복사해 주세요.');}}
 if(target.dataset.complete){const key=target.dataset.complete;const isDone=progress.completed.includes(key);progress.completed=isDone?progress.completed.filter(k=>k!==key):[...progress.completed,key];saveProgress();target.setAttribute('aria-pressed',String(!isDone));target.textContent=isDone?'완료로 표시':'✓ 학습 완료 · 취소';const sidebar=$('.sidebar-note');if(sidebar)sidebar.innerHTML=`전체 학습 ${progress.completed.length}/${keys.length} 완료<br>${progressSplit()}<br>학습 기록은 이 브라우저에<br>저장됩니다.`;document.querySelectorAll('.lesson-sidebar .sidebar-link').forEach(link=>{const k=link.hash.split('/').pop();if(keys.includes(k))link.innerHTML=icon(foundationKeys.includes(k)?'book':k==='codex'?'code':k)+names[k]+(progress.completed.includes(k)?' ✓':'');});toast(isDone?'완료 표시를 취소했어요.':storageOK?'작은 성공 하나를 기록했어요. 잘하셨어요!':'이 화면에 완료를 표시했어요. 브라우저 저장은 사용할 수 없어요.');}
 if(target.getAttribute('href')==='#main'){event.preventDefault();main.focus();main.scrollIntoView();}
});
$('#search-input').addEventListener('input',search);
document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();if(searchDialog.open)searchDialog.close();else openSearch();}});
searchDialog.addEventListener('click',event=>{if(event.target===searchDialog){const r=searchDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)searchDialog.close();}});
window.addEventListener('hashchange',render);
window.addEventListener('storage',event=>{if(event.key===storageKey||event.key===null){try{const saved=JSON.parse(event.newValue||'null');progress={completed:Array.isArray(saved?.completed)?[...new Set(saved.completed.filter(k=>keys.includes(k)))]:[],last:keys.includes(saved?.last)?saved.last:null};
 const y=window.scrollY;
 if(currentRoute==='/')main.innerHTML=home();
 const complete=$('[data-complete]');if(complete){const done=progress.completed.includes(complete.dataset.complete);complete.setAttribute('aria-pressed',String(done));complete.textContent=done?'✓ 학습 완료 · 취소':'완료로 표시';}
 const note=$('.sidebar-note');if(note)note.innerHTML=`전체 학습 ${progress.completed.length}/${keys.length} 완료<br>${progressSplit()}<br>학습 기록은 이 브라우저에<br>저장됩니다.`;
 document.querySelectorAll('.lesson-sidebar .sidebar-link').forEach(link=>{const k=link.hash.split('/').pop();if(keys.includes(k))link.innerHTML=icon(foundationKeys.includes(k)?'book':k==='codex'?'code':k)+names[k]+(progress.completed.includes(k)?' ✓':'');});
 window.scrollTo(0,y);
 }catch{toast('다른 탭의 학습 기록을 읽지 못했어요.');}}});
render();
})();
