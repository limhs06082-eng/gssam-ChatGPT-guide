/* 푸터의 방문자 수 한 줄. Claude 가이드와 같은 Supabase 프로젝트(gssam-guide-visits)를 쓰고 site 값만 다르다.
 * - 아래 키는 브라우저에서 쓰라고 만든 공개 키다. 표는 RLS로 막혀 있고 record_visit 함수 하나만 열려 있다.
 * - 같은 브라우저는 하루(한국 시간)에 한 번만 센다. 그 표시는 이 브라우저의 LocalStorage에만 남는다.
 * - 배포 주소에서만 센다. 로컬 미리보기에서는 숫자를 읽기만 한다.
 * - 숫자를 못 받아 오면 줄을 숨긴 채로 둔다(사이트 이용에는 지장이 없다). */
(function () {
  // 검사 스크립트가 이 파일을 브라우저 밖(node)에서 읽을 때는 아무 일도 하지 않는다.
  if (typeof document === 'undefined') return;
  var el = document.getElementById('visit-counter');
  if (!el || typeof fetch !== 'function') return;
  var endpoint = 'https://wmdoqdlruoqfahknpgrg.supabase.co' + '/rest/v1/rpc/record_visit';
  var key = 'sb_publishable_BaTfp5heEYIGwIG9Lb9B8A_K7aTZpAL';
  var storageKey = 'gssam-chatgpt-guide-visit-day';
  var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  var counted = null;
  try { counted = localStorage.getItem(storageKey); } catch (e) {}
  var shouldCount = location.hostname === 'limhs06082-eng.github.io' && counted !== today;
  fetch(endpoint, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_site: 'chatgpt-guide', p_count: shouldCount })
  })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || typeof data.today !== 'number' || typeof data.total !== 'number') return;
      if (shouldCount) { try { localStorage.setItem(storageKey, today); } catch (e) {} }
      el.textContent = '오늘 방문자 ' + data.today.toLocaleString('ko-KR') + '명 · 전체 방문자 ' + data.total.toLocaleString('ko-KR') + '명';
      el.hidden = false;
    })
    .catch(function () {});
})();
