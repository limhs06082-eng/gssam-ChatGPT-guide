/* 2026-11-30 업데이트 반영. 근거: ChatGPT 릴리스 노트(help.openai.com, 11-18 Live Dictation·11-19 새 모바일 디자인·
   11-20 Space가 Plus에서 Library 대체), 공식 prompting 문서(Dictate), Codex 앱 26.1117(ZIP 보기)·26.1120(CSV 표 미리보기).
   레슨 순서·편수·단계 수는 바꾸지 않고 문장과 문제 해결만 고친다. 모델 이름은 넣지 않는다. */
(() => {
'use strict';
const L = window.GUIDE_LESSONS || {};
const DATE = '2026-11-30';
const src = {
  dictate: {label: '공식 받아쓰기 안내(prompting) · 2026-11-30 확인', url: 'https://learn.chatgpt.com/docs/prompting'},
  space: {label: '공식 Space 안내 · 2026-11-30 확인', url: 'https://learn.chatgpt.com/docs/space'},
  files: {label: '공식 파일 미리보기 안내 · 2026-11-30 확인', url: 'https://learn.chatgpt.com/docs/artifacts-viewer'}
};
const addSource = (lesson, s) => { if (!lesson.sources.some(x => x.url === s.url)) lesson.sources.push(s); };
const touch = (key, fn) => { const l = L[key]; if (!l) return; fn(l); l.checkedDate = DATE; };

/* 입문 3편 · 말로 입력하기(Dictate, Live Dictation) */
touch('prompt', l => {
  l.troubleshooting.push({question: '타자가 느려요. 말로 입력할 수 있나요?', answer: 'ChatGPT 데스크톱 앱에서는 입력창의 Dictate(받아쓰기)를 누르고 말하면 말이 글자로 바뀌어 입력창에 들어가요. 바로 보내지지 않으니 읽어 보고 틀린 글자를 고친 뒤 보내세요. 2026-11-18부터 모든 요금제에 말하는 동안 바로 글자가 나타나는 Live Dictation이 배포되고 있어요(웹·데스크톱 앱·휴대폰). 처음에는 마이크 사용 허용을 묻는 창이 뜹니다. 교실에서 쓸 때는 학생 이름이나 개인정보를 말하지 마세요. 대화하듯 주고받는 음성 대화(Voice)와는 다른 기능이에요.'});
  addSource(l, src.dictate);
});

/* 채팅 9편(teaching) · 플래시카드 저장 위치: Plus에서는 Library 자리에 Space */
touch('teaching', l => {
  l.steps.forEach(st => { st.text = st.text.replace('만든 카드는 라이브러리에 자동 저장되니 나중에 라이브러리에서 열거나 “플래시카드 다시 보여 줘”라고 말하면 됩니다.', '만든 카드는 라이브러리에 자동 저장되니 나중에 라이브러리에서 열거나 “플래시카드 다시 보여 줘”라고 말하면 됩니다. 2026-11-20부터 Plus 계정에서는 사이드바의 라이브러리 자리에 Space가 생기고 있어요. 라이브러리가 보이지 않으면 Space를 열어 보고, 그래도 없으면 같은 대화에서 “플래시카드 다시 보여 줘”라고 요청하세요.'); });
  l.checks = l.checks.map(c => c.replace('라이브러리에서 다시 열 수 있다는 것을 확인했어요', '라이브러리(또는 Space)나 같은 대화에서 다시 열 수 있다는 것을 확인했어요'));
  addSource(l, src.space);
});

/* Codex 2편 · 앱 안 파일 보기(CSV 표, ZIP 둘러보기) */
touch('folders', l => {
  l.troubleshooting.push({question: 'Codex 앱 안에서 파일 내용을 바로 볼 수 있나요?', answer: '앱 버전에 따라 채팅 옆 파일 보기에서 열 수 있어요. HTML은 화면 미리보기와 코드 보기를 오갈 수 있고, CSV(표 자료)는 표 모양으로 보이며 View source를 누르면 같은 자리에서 원본 글자를 고칠 수 있어요. ZIP 파일은 압축을 풀지 않고 안의 폴더를 둘러보고 PDF·그림을 미리 볼 수 있습니다. 보기만 할 때는 아무것도 바뀌지 않지만, View source에서 고치면 실제 파일이 바뀌니 보관 폴더의 원본은 열어서 고치지 마세요. 백업 JSON은 내용을 직접 고칠 필요가 없어요.'});
  addSource(l, src.files);
});
})();
