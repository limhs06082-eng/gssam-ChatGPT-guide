/* 2026-12-08 업데이트 반영. 근거: 공식 Space 시작 안내(learn.chatgpt.com/docs/space/getting-started, 12월 개정:
   Your items·제목 검색·Shared with you, 휴대폰 편집 제한, 링크 복사≠공개). 휴대폰 앱 탭 바·More 탭(릴리스 노트 12-02)은
   guide.js의 FAQ `screen-different`에 넣었다. 레슨 순서·편수·단계 수는 바꾸지 않고 문제 해결만 더한다. 모델 이름은 넣지 않는다. */
(() => {
'use strict';
const L = window.GUIDE_LESSONS || {};
const DATE = '2026-12-08';
const src = {
  spaceStart: {label: '공식 Space 시작 안내 · 2026-12-08 확인', url: 'https://learn.chatgpt.com/docs/space/getting-started'}
};
const addSource = (lesson, s) => { if (!lesson.sources.some(x => x.url === s.url)) lesson.sources.push(s); };
const touch = (key, fn) => { const l = L[key]; if (!l) return; fn(l); l.checkedDate = DATE; };

/* 채팅 9편(teaching) · Space에 저장한 자료 다시 찾기 */
touch('teaching', l => {
  l.troubleshooting.push({question: 'Space에 저장된 자료를 다시 찾기 어려워요.', answer: '사이드바에서 Space를 열고 검색에 페이지 제목을 넣거나 Your items(내 항목)에서 찾아보세요. 다른 사람이 공유해 준 자료는 Shared with you에 있어요. 나중에 찾기 쉽도록 “3학년 분수 플래시카드”처럼 알아보기 쉬운 제목을 붙여 두면 좋습니다. 휴대폰 앱에서는 페이지를 열 수는 있어도 편집 버튼이 보이지 않을 수 있으니, 고칠 때는 데스크톱 앱이나 웹을 쓰세요. 링크를 복사했다고 바로 공개되는 것은 아니에요. 동료에게 보낼 때는 그 사람이 열 수 있는지 확인하고, 학생 개인정보가 들어간 페이지는 공유하지 마세요. 계정·앱 버전에 따라 메뉴 이름이 다를 수 있어요.'});
  addSource(l, src.spaceStart);
});
})();
