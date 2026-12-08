/* 2026-11-23 Codex 기능 보강. 공식 문서(learn.chatgpt.com)와 changelog로 확인한 Codex 데스크톱 앱 기능 가운데
   기존 Codex 10편에 빠져 있던 것을 해당 레슨의 단계 문장·문제 해결로 덧붙인다. 레슨 순서와 편수, 단계 수는 바꾸지 않는다.
   근거: reference/slash-commands(/plan·/init·/side·/review), reference/commands(Windows 단축키), code-review(리뷰 창),
   notifications(알림·Activity), pets, artifacts-viewer(HTML 미리보기), skills-and-plugins($skill-creator),
   changelog 26.1103·10월 앱 노트(Send·Queue·Steer, 작업 중 방향 바꾸기). 모델 이름은 넣지 않는다. */
(() => {
'use strict';
const L = window.GUIDE_LESSONS || {};
const DATE = '2026-11-23';
const src = {
  slash: {label: '공식 슬래시 명령 안내 · 2026-11-23 확인', url: 'https://learn.chatgpt.com/docs/reference/slash-commands'},
  keys: {label: '공식 단축키 안내 · 2026-11-23 확인', url: 'https://learn.chatgpt.com/docs/reference/commands'},
  review: {label: '공식 코드 리뷰 안내 · 2026-11-23 확인', url: 'https://learn.chatgpt.com/docs/code-review'},
  notify: {label: '공식 알림 안내 · 2026-11-23 확인', url: 'https://learn.chatgpt.com/docs/notifications'},
  files: {label: '공식 파일 미리보기 안내 · 2026-11-23 확인', url: 'https://learn.chatgpt.com/docs/artifacts-viewer'},
  skills: {label: '공식 스킬·플러그인 안내 · 2026-11-23 확인', url: 'https://learn.chatgpt.com/docs/skills-and-plugins'},
  long: {label: '공식 오래 걸리는 작업 안내 · 2026-11-23 확인', url: 'https://learn.chatgpt.com/docs/long-running-work'}
};
const addSource = (lesson, s) => { if (!lesson.sources.some(x => x.url === s.url)) lesson.sources.push(s); };
const touch = (key, fn) => { const l = L[key]; if (!l) return; fn(l); l.checkedDate = DATE; };
const stepOf = (l, re) => l.steps.find(st => re.test(st.title));

/* Codex 3편 · 앱 안 HTML 미리보기는 보조 확인 */
touch('run', l => {
  l.troubleshooting.push({question: 'Codex 앱 안에서 바로 화면을 볼 수는 없나요?', answer: '앱 버전에 따라 Codex가 만든 .html 파일을 채팅 옆에서 바로 열어 볼 수 있어요(HTML 미리보기). 미리보기와 코드 보기를 오가며 확인할 수 있습니다. 다만 이 가이드의 완료 확인은 언제나 파일을 더블클릭해 연 브라우저에서 합니다. 교실에서 실제로 쓸 화면이 그 브라우저이기 때문이에요. 미리보기는 “방금 바뀐 곳이 어디쯤인지” 빨리 보는 용도로 씁니다.'});
  addSource(l, src.files);
});

/* Codex 4편 · 작업 중에 조건 보태기(Steer·Queue), 사이드 채팅, 알림 */
touch('codex', l => {
  const st = l.steps[1];
  if (st) st.text = st.text.replace('Codex가 작업하는 동안에는 답이 끝날 때까지 기다리고,', 'Codex가 작업하는 동안 빠뜨린 조건이 생각나면 입력창에 이어서 보내도 돼요(아래 문제 해결 참고). 그 밖에는 답이 끝날 때까지 기다리고,');
  l.troubleshooting.push(
    {question: 'Codex가 일하는 중인데 빠뜨린 조건이 생각났어요.', answer: '멈추지 말고 입력창에 바로 적어 보내세요. 공식 앱 노트에 따르면 응답 중에 메시지를 보내 방향을 바꾸면(Steer) 중간까지 쓴 답은 위에 남고, 고친 답은 내 메시지 아래에 이어서 나와요. 입력창 옆 버튼이 Send·Queue·Steer로 나뉘어 보이면 Steer는 지금 바로 반영, Queue는 지금 작업이 끝난 뒤 보낼 메시지로 줄 세우기예요(누를 수 없는 버튼은 흐리게 보여요). 완전히 다른 방향이면 작업을 멈추고 새로 요청하는 편이 깔끔합니다. 이미 바뀐 파일은 메시지를 보낸다고 되돌아가지 않으니 7편 방법으로 확인하세요.'},
    {question: '작업을 끊지 않고 용어 뜻만 물어보고 싶어요.', answer: '사이드 채팅을 여세요. 입력창에 /side를 입력하거나 Windows에서 Ctrl+Alt+S를 누르면, 지금 대화를 방해하지 않는 임시 대화가 열려요. “방금 말한 localStorage가 뭐야?”처럼 짧게 묻고, 작업 지시는 원래 대화에 보냅니다.'},
    {question: '오래 걸려서 다른 창에서 일하고 싶어요. 끝나면 알 수 있나요?', answer: '설정에서 작업이 끝났을 때 알림을 받을지(안 받기·앱이 뒤에 있을 때만·항상) 고를 수 있고, 권한 요청과 질문 알림도 따로 켜고 끌 수 있어요. Windows가 알림 허용을 물으면 허용하세요. 사이드바의 종 모양(Activity)을 누르거나 Ctrl+Alt+U를 누르면 읽지 않은 대화, 진행 중인 대화, 내 답을 기다리는 대화가 모여 보입니다. 원하면 /pet으로 다른 창 위에 떠서 진행 상태(진행 중·입력 필요·완료·막힘)를 알려 주는 펫을 켤 수도 있어요. 권한 승인 창이 떠 있으면 작업이 멈춰 있으니 알림을 보면 바로 돌아오세요.'}
  );
  addSource(l, src.notify); addSource(l, src.keys); addSource(l, src.long);
});

/* Codex 5편 · 계획 모드(/plan), AGENTS.md를 /init으로 시작, 반복 절차는 스킬로 */
touch('plan', l => {
  const ask = stepOf(l, /계획부터 제안/);
  if (ask) ask.text += ' 입력창에 /plan을 입력하면 여러 단계 작업의 계획부터 세우는 계획 모드(Plan mode)를 켜고 끌 수 있어요. 계획 모드를 켰더라도 요청문의 “아직 파일은 수정하지 마”는 지우지 않습니다. 계획을 확인한 뒤 /plan을 다시 입력해 끄고 4단계로 넘어가세요.';
  const agents = stepOf(l, /AGENTS\.md/);
  if (agents) agents.text += ' 처음부터 직접 쓰기 어렵다면 입력창에 /init을 입력해 Codex가 AGENTS.md 뼈대를 만들게 한 뒤, 위 네 가지 규칙이 들어 있는지 확인하고 고쳐도 됩니다.';
  l.troubleshooting.push({question: '매번 같은 점검 순서를 길게 붙여 넣고 있어요.', answer: '늘 지킬 규칙(쉬운 말로 설명하기, 삭제 전에 묻기)은 AGENTS.md에, 자주 반복하는 작업 절차(예: “보드 수정 후 점검 순서”)는 스킬(Skill)로 남길 수 있어요. 입력창에 $skill-creator를 입력하고 목표·순서·결과 형식을 설명하면 스킬 초안을 함께 만들어 줍니다. 초안을 읽고 실제 요청으로 시험한 뒤 다음부터 $스킬이름으로 불러 쓰세요. 학생 정보나 비밀번호는 스킬에 넣지 않습니다.'});
  addSource(l, src.slash); addSource(l, src.skills);
});

/* Codex 7편 · 리뷰 창(Ctrl+Shift+G)과 /review */
touch('changes', l => {
  const cmp = stepOf(l, /설명과 실제 파일/);
  if (cmp) cmp.text = cmp.text.replace('Codex 앱에서 변경 보기나 파일 비교 기능이 보이면 열어 봅니다.', 'Codex 앱의 리뷰 창(Ctrl+Shift+G)은 바뀐 줄을 보여 주지만, 실습 폴더가 Git 저장소일 때만 작동해요. 이 실습 폴더는 Git을 쓰지 않으므로 저장소를 만들라는 안내가 나와도 지금은 넘어갑니다(Git은 선택 확장 과정에서 배워요).');
  l.troubleshooting.push({question: '리뷰 창과 /review는 언제 쓰나요?', answer: '프로젝트가 Git 저장소가 된 뒤에 씁니다. Ctrl+Shift+G로 여는 리뷰 창은 아직 기록(커밋)하지 않은 변경을 파일·줄 단위로 보여 주고, 줄마다 의견을 남길 수 있어요. 입력창에 /review를 입력해 Review uncommitted changes를 고르면 Codex가 파일을 바꾸지 않고 문제를 중요한 순서대로 알려 줍니다. 어느 쪽이든 Codex의 검토 결과도 화면에서 직접 확인한 결과와 따로 기록하세요.'});
  addSource(l, src.review);
});

/* Codex 9편 · 리뷰 창의 Revert는 코드만 되돌린다 */
touch('backup', l => {
  l.troubleshooting.push({question: '리뷰 창의 Revert(되돌리기) 버튼을 눌러도 되나요?', answer: 'Git 저장소인 프로젝트에서는 리뷰 창에서 전체(Revert all)·파일·부분 단위로 아직 기록하지 않은 변경을 되돌릴 수 있어요. 다만 이 버튼은 프로그램 파일만 되돌리고 브라우저 저장 공간의 수업 내용은 그대로예요. 누르기 전에 현재 HTML을 보관 폴더에 복사하고 수업은 “백업 다운로드”로 받아 두세요. 무엇이 되돌아가는지 모르겠으면 누르지 말고 “이 변경을 되돌리면 어떤 파일의 어느 부분이 바뀌는지 설명해 줘”라고 먼저 물어보세요.'});
  addSource(l, src.review);
});
})();
