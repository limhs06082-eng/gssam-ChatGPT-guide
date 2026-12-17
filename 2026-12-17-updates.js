/* 2026-12-17 업데이트 반영. 근거:
   - 2026-12-14 Chat과 Work 통합(learn.chatgpt.com/docs/whats-new/chat-and-work, help.openai.com 20001733):
     Work 탭이 없어지고 같은 대화에서 생각 수준(Instant → Medium 이상)을 올려 파일 만들기·내장 브라우저를 씀.
     Plus·Pro·Business는 ChatGPT와 Codex가 사용량을 함께 쓰고, Instant 글 대화는 무제한. 설정 → 사용량에서 확인.
   - 2026-12-11 GPT-6.3 Astra의 영상·소리 파일 분석(릴리스 노트). 모델 이름은 본문에 넣지 않는다.
   - 2026-12 Codex 데스크톱 앱 기본 권한 Approve for me(docs/permission-modes, docs/sandboxing/auto-review).
   레슨 본문의 "Work 선택" 안내는 각 레슨 파일에서 직접 고쳤고, 이 파일은 새 FAQ·용어·출처·확인일만 더한다. 편수·단계 수는 그대로. */
(() => {
'use strict';
const L = window.GUIDE_LESSONS || {};
const DATE = '2026-12-17';
const src = {
  merge: {label: '공식 도움말: Chat과 Work 통합 · 2026-12-17 확인', url: 'https://help.openai.com/en/articles/20001733'},
  start: {label: '공식 ChatGPT 시작 안내(생각 수준 고르기) · 2026-12-17 확인', url: 'https://learn.chatgpt.com/docs/get-started-with-chatgpt'},
  autoReview: {label: '공식 Approve for me(자동 검토) 안내 · 2026-12-17 확인', url: 'https://learn.chatgpt.com/docs/sandboxing/auto-review'}
};
const addSource = (lesson, s) => { if (!lesson.sources.some(x => x.url === s.url)) lesson.sources.push(s); };
const touch = (key, fn) => { const l = L[key]; if (!l) return; if (fn) fn(l); l.checkedDate = DATE; };

/* Work 안내를 고친 편: 확인일을 바꾸고, 통합 안내 출처를 붙인다. */
['choose', 'setup', 'environment', 'brief', 'work'].forEach(k => touch(k, l => { addSource(l, src.merge); addSource(l, src.start); }));
['chat', 'search', 'teaching', 'compare', 'documents', 'review', 'redirect', 'dots'].forEach(k => touch(k));
touch('workspace', l => addSource(l, src.autoReview));

/* 일 맡기기 1편(environment): 자동으로 생각 수준이 올라가는 경우 */
touch('environment', l => {
  l.troubleshooting.push({question: 'Instant로 물었는데 ChatGPT가 스스로 생각 수준을 올렸어요.', answer: '복잡한 요청이면 ChatGPT가 생각 수준을 자동으로 올리거나 “올려서 진행할까요?”라고 물을 수 있어요. 대화 안에 지금 쓰는 모델과 생각 수준이 표시됩니다. 자동으로 올리는 것이 싫으면 설정 → 일반(General)에서 Higher Intelligence를 끄세요. 꺼도 Work 탭이 다시 생기지는 않고, ChatGPT가 제안만 하고 시작은 내가 정합니다. 생각 수준을 올린 단계는 요금제 사용량을 써요.'});
});

const X = window.GUIDE_EXTRA = window.GUIDE_EXTRA || {};
X.faqs = X.faqs || [];
X.glossary = X.glossary || [];
X.faqs.push(
  {id: 'shared-usage', group: '시작과 화면', question: '“사용량”이 줄었다고 나와요. ChatGPT와 Codex가 같이 쓰나요?', answer: '2026-12-14부터 Plus·Pro·Business에서는 ChatGPT와 Codex가 하나의 사용량을 함께 써요. Instant로 글을 주고받는 대화는 웹 검색·파일 질문을 해도 사용량에서 빠지지 않고(무제한), 생각 수준을 Medium 이상으로 올린 단계·이미지 만들기·음성 대화·Deep research·Codex 작업이 사용량을 씁니다. Instant로 시작했어도 ChatGPT가 생각 수준을 올리거나 그림을 만든 단계는 들어가요. 남은 양과 다시 채워지는 시간은 설정 → 사용량(Usage)에서 봅니다. 다 써도 Instant로는 계속 대화할 수 있어요. Plus는 5시간 한도와 주간 한도를 둘 다 확인하세요.', tags: '사용량 한도 리밋 limit usage 공유 codex 인스턴트 instant 무제한 크레딧 초기화 리셋'},
  {id: 'old-work-chats', group: '시작과 화면', question: '예전에 Work에서 만든 대화와 파일은 어디 있나요?', answer: '같은 계정(학교 계정이면 같은 워크스페이스)으로 로그인한 뒤 사이드바의 최근 대화(Recents)나 검색에서 찾으세요. 프로젝트 안에서 했다면 그 프로젝트를 엽니다. 내 컴퓨터에서만 실행한 작업이라면 그 컴퓨터의 데스크톱 앱을 열고 결과를 저장한 폴더를 확인하세요. 공유 프로젝트나 프로젝트 전용 메모리를 쓰는 프로젝트에서는 고를 수 있는 생각 수준이 적을 수 있어요. “Work를 쓸 수 없다”는 안내가 나오면 Instant처럼 고를 수 있는 항목을 선택하세요.', tags: '예전 work 대화 파일 찾기 사라짐 최근 검색 프로젝트'},
  {id: 'video-audio', group: '파일과 결과물', question: '수업 영상이나 녹음 파일도 올려서 물어볼 수 있나요?', answer: '2026-12-11부터 일부 최신 모델(Plus 이상, 차례로 제공)에서 올린 영상의 장면과 소리, 녹음 파일을 직접 분석할 수 있어요. 모델 선택에 해당 모델이 있어야 하고, ChatGPT와 Codex에서 되는 범위가 다를 수 있습니다. 분석은 빠뜨리거나 틀릴 수 있으니 “몇 분 몇 초”처럼 시각을 적어 묻고 중요한 내용은 원본에서 다시 확인하세요. 학생 얼굴·목소리·이름이 담긴 수업 영상과 상담 녹음은 개인정보이므로 올리지 마세요. 연습은 내 목소리로 만든 녹음이나 학생이 나오지 않는 화면 녹화로 합니다.', tags: '영상 동영상 비디오 녹음 오디오 소리 음성 파일 분석 업로드 개인정보 수업 촬영'}
);
X.glossary.push(
  {term: '생각 수준 (슬라이더)', text: '입력창의 모델 이름을 누르면 열리는 조절 막대. 왼쪽 Instant는 빠른 답, 오른쪽 Medium 이상은 오래 생각하며 파일 만들기·고치기와 내장 브라우저 같은 일 맡기기 도구까지 써요. 2026-12-14에 Chat·Work 탭이 합쳐지면서 Work를 고르는 대신 이 막대를 씁니다. 보이는 단계는 요금제마다 달라요.'},
  {term: 'Instant', text: 'ChatGPT의 빠른 답 단계. Plus·Pro·Business에서는 Instant로 글을 주고받는 대화가 사용량에서 빠지지 않아요(무제한). 복잡한 요청이면 ChatGPT가 생각 수준을 올리자고 하거나 스스로 올릴 수 있습니다.'}
);
})();
