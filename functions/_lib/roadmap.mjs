// Private admin document. Delivered only after successful authentication.
export const roadmap = String.raw`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>난입 · 개발 로드맵 100</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#10121b;color:#eeeef6;font:15px/1.65 system-ui,"Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}main{max-width:950px;margin:auto;padding:24px 16px 70px}header{background:linear-gradient(120deg,#28243f,#182133);padding:24px;border-radius:18px;border:1px solid #433d57}small,a,summary b{color:#efca86}small{letter-spacing:.12em}h1{margin:4px 0;font-size:clamp(23px,4vw,34px)}p{margin:6px 0 12px;color:#c3c6d8}progress{display:block;width:100%;height:12px;accent-color:#63dbbd}nav,footer{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}button,input,select{font:inherit;background:#212637;color:inherit;border:1px solid #41485d;border-radius:9px;padding:8px 12px;min-width:0}button,summary,label,select{cursor:pointer}button:hover,summary:hover{background:#2d3349}input[type=search]{flex:1 1 170px}details{background:#191d2a;border:1px solid #34394c;border-radius:13px;margin:10px 0;overflow:hidden}summary{padding:16px;font-weight:700}summary b{margin-right:10px}summary em{float:right;font-style:normal;color:#80e1c8;font-size:14px}.goal{padding:0 16px 14px;color:#c6cadb}.goal a{display:inline-block;margin:4px 12px 0 0;font-size:13px}label{display:flex;align-items:flex-start;gap:12px;border-top:1px solid #303548;padding:13px 16px}label:hover{background:#222738}input[type=checkbox]{width:21px;height:21px;flex:none;accent-color:#72dbbc;margin:3px 0}label span{display:block;font-size:14px;color:#b5bbd1}label:has(:checked) strong{color:#76dfc1;text-decoration:line-through}i{font:13px monospace;color:#c3a9f5;margin-right:8px}output{color:#90e2cf}#note{font-size:13px}#next{color:#ffdb9c}button:focus-visible,summary:focus-visible{outline:2px solid gold;outline-offset:-3px}@media(max-width:510px){main{padding:8px}header{padding:15px}summary{font-size:14px;padding:13px 9px}label{padding:12px 9px;gap:8px}summary b{margin-right:5px}}
</style><main>
<header><small>NANIP　/　PRODUCT ROADMAP　·　2026.12</small>
<h1>한 세계에서 기억에 남는 100턴</h1>
<p>도시괴전기에서 선택의 결과가 끝까지 이어지는지 먼저 확인합니다. 이후 작가 도구와 공개 범위를 넓힙니다.</p>
<strong id="total" aria-live="polite"></strong><progress max="100" value="0" aria-label="전체 완료율"></progress>
<div id="next"></div></header>
<nav><input type="search" placeholder="기능 또는 완료 기준 검색" aria-label="검색"><select aria-label="진행 상태"><option>모든 항목</option><option>미완료</option><option>완료</option></select><button id="expand">모두 펼치기</button><button id="fold">모두 접기</button></nav>
<p id="status"></p><section></section>
<footer><button id="save">진행 기록 내보내기</button><button id="load">기록 합치기</button><input hidden id="file" type="file" accept=".json"></footer>
<output role="status"></output><p id="note">체크는 현재 브라우저에 저장됩니다. 다른 PC나 웹사이트로 옮길 때 JSON을 내보낸 뒤 합치세요. 항목별로 더 최근의 체크 또는 해제 기록이 적용됩니다. 로드맵은 제안이며 각 단계 링크는 설계 참고 자료입니다.</p></main>
<script>
const raw=["기록과 판정의 신뢰|1 2 3|같은 행동의 결과와 세이브가 기기를 바꿔도 일치한다","보상 판정 분리|AI가 51골드를 제안해도 엔진이 정한 보상만 반영한다","중복 요청 차단|동일 턴을 두 기기에서 재전송해도 보상은 한 번만 준다","동기화 상태 표시|오프라인에서 저장하면 로컬 저장과 전송 대기가 구분된다","저장 충돌 복구|두 기기의 같은 슬롯이 갈라지면 두 사본을 보존하고 선택하게 한다","이전 버전 복원|손상된 저장 파일을 감지하고 직전 정상 턴으로 복구한다","공통 방문 통계|동의한 두 브라우저의 일반 방문은 합산하고 관리자 방문은 제외한다","초반 이탈 구간 측정|원문을 수집하지 않고 입장·첫 행동·10턴·재방문 전환을 집계한다","턴 비용 계기판|모델별 호출 수와 지연 시간 및 실패율을 날짜별로 본다","배포 전 자동 검사|미리보기에서 새 게임·저장·복귀 중 하나라도 실패하면 운영 반영을 막는다","100턴 기준 시나리오|고정 입력으로 네오강호 100턴을 재생해 모순 발생 턴을 보고한다","첫 10턴의 재미|2 4 5|처음 온 사람이 도움 없이 첫 결정을 내리고 결과를 설명할 수 있다","30초 체험 입장|가입이나 API 키 없이 한 번 눌러 첫 갈등에 진입한다","한 문장 역할 선택|세 가지 역할 중 하나를 고르면 첫 장면의 목표가 달라진다","첫 장면 갈등 실험|구출과 추격 두 도입부의 10턴 도달률을 비교한다","선택별 대가 예고|결정 전에 잃을 수 있는 자원과 관계를 스포일러 없이 보여준다","자유 행동 길잡이|현재 소지품과 인물을 활용한 입력 예시를 두 개 제시한다","첫 실패의 반전|첫 판정 실패로 끝나지 않고 다른 단서나 경로가 열린다","주사위 해설|첫 판정 후 성공선과 능력치 보정이 결과에 끼친 영향을 설명한다","첫 10턴 결산|선택으로 달라진 인물 한 명과 사건 한 가지를 짚는다","다시 시작할 이유|복귀 카드에 미해결 약속과 바로 할 수 있는 행동을 표시한다","모바일 한 손 모드|폭 360px에서 선택과 자유 입력을 가로 스크롤 없이 조작한다","100턴의 기억|7 8 10 11|과거의 사건을 근거와 함께 회상하고 잘못된 기억을 고칠 수 있다","장기 약속 장부|3턴의 약속이 80턴까지 남아 이행 여부가 반영된다","사건 근거 링크|회상한 문장을 누르면 실제 사건이 발생한 턴으로 이동한다","기억 고정과 해제|고정한 설정은 요약을 반복해도 유지되며 해제할 수 있다","기억 오류 정정|플레이어가 오기억을 수정하면 다음 턴부터 정정본을 사용한다","인물별 지식 경계|비밀을 듣지 못한 NPC는 전해 듣기 전까지 이를 대사에 쓰지 않는다","사망과 부활 추적|사망한 인물은 근거가 있는 부활 사건 후에만 다시 행동한다","원작과 분기 구별|같은 인물의 원작 상태와 현재 캠페인 상태를 나란히 비교한다","요약 손실 검사|20턴 요약 전후 핵심 인물·물건·약속 누락을 경고한다","문맥 예산 시각화|응답에 포함한 기억과 제외한 기억의 이유를 운영자가 확인한다","중간 사건 회상 평가|같은 단서를 초반·중반·후반에 넣고 각 위치의 정답률을 비교한다","살아 있는 네오강호|6 8 9|NPC의 독립 행동이 플레이어가 확인할 수 있는 결과를 만든다","인물별 일과표|대표 NPC 10명이 시간대에 따라 장소를 바꾸고 부재 이유를 남긴다","경쟁자의 성장|플레이어가 쉬는 동안 라이벌이 목표 하나를 달성하고 소식을 보낸다","소문 전달 경로|소문의 최초 목격자와 중간 전달자를 추적할 수 있다","거짓 소문과 정정|증거를 제시하면 오해가 풀리고 신뢰도가 회복된다","세력 간 휴전|적대 세력 둘이 공동 위협에 대응하며 휴전 만료 후 관계를 재평가한다","은혜를 갚는 조연|초반에 도운 조연이 이후 위기에서 직접 개입한다","동료의 거절권|동료가 신념에 반하는 명령을 거부하고 대안을 제시한다","마을의 경제 변화|보급로 차단과 복구가 특정 상품 가격에 반영된다","부재중 세계 보고서|장거리 이동 후 다른 지역의 주요 변화 세 가지와 원인을 보여준다","인과관계 감사|세계 사건을 선택하면 발단·행동 주체·결과를 차례로 확인한다","선택과 전투의 깊이|5 6 9|한 사건을 세 가지 이상 다른 방식으로 해결할 수 있다","비전투 결투|같은 보스전을 협상·잠입·정면전으로 각각 완료할 수 있다","강적의 약점 조사|도감 단서를 확인한 뒤 전투에서 새 대응 행동이 열린다","지형 활용 행동|같은 기술도 골목과 광장에서 다른 효과를 내며 이유가 표시된다","전투력 역전 해설|낮은 전투력으로 이긴 경우 실제 승패를 가른 요인 두 개를 보여준다","철수 후 재도전|패배 직전 철수하면 적도 전술을 바꾸고 재대결이 가능하다","부상과 회복 서사|부상이 일시적으로 행동을 바꾸고 치료 퀘스트로 회복된다","라이벌 연전 기록|같은 상대와 세 번 싸우면 승패와 전술 변화가 누적된다","도감 미지종 관찰|첫 조우에는 일부만 공개하고 관찰과 연구로 정보를 채운다","난이도 사전 검증|고정된 캐릭터 조합으로 100회 모의전 결과를 버전별로 비교한다","평행세계 분기 저장|같은 결정 직전으로 돌아가 다른 선택을 해도 원래 결말이 남는다","소설에서 게임으로|5 6 8 11|작가가 원고 한 편을 검토 가능한 플레이 장면으로 바꾼다","분석 범위 지도|긴 원고에서 AI가 실제로 읽은 구간과 표본 구간을 색과 문자로 구분한다","등장인물 별칭 병합|본명과 별호 후보를 보여주고 작가 승인 후 한 인물로 묶는다","동명이인 분리|같은 이름의 두 인물에게 서로 다른 관계와 대사를 할당한다","세계관 금지 규칙|작가가 정한 불가능한 행동이 등장하면 출판 전에 표시한다","난입 시점 추천|원작의 갈등을 기준으로 진입점 세 곳과 예상 변화를 제안한다","조연 시점 전환|원작 정보가 해당 조연의 시야에 맞춰 제한된다","세계관 카드 호출|작가가 별칭과 키워드를 지정하고 해당 장면에서만 설정을 불러온다","사건 연결 지도|도달하지 못하는 장면과 끊긴 선택지를 출판 전에 찾는다","특정 회차 시험 플레이|작가가 5화에서 바로 시작해 상태를 임시 변경하고 원복한다","원고 개정 비교|수정한 회차가 영향을 주는 NPC와 분기를 목록으로 제시한다","창작과 독서 경험|4 5 11|플레이 기록 한 편을 다듬어 읽고 공유할 수 있다","플레이 기록 소설화|판정 숫자를 숨긴 소설판과 원래 로그를 전환한다","화자 일관성 검사|1인칭 원고 중 시점이 달라진 문장을 표시하고 작가가 판단한다","대사 말투 대조|주요 인물의 최근 대사와 현재 대사를 한 화면에서 비교한다","복선 회수표|심은 복선에 회수 장면을 연결하고 미회수 목록을 본다","인물 외형 기준표|의상·흉터·머리색을 저장하고 다음 초상화 요청에 반영한다","표지 후보 비교|같은 작품의 표지 두 개를 모바일 썸네일 크기로 비교한다","이미지 대체 설명|표지와 인물 이미지에 직접 수정 가능한 대체 텍스트를 제공한다","움직임 줄이기|기기 설정에 맞춰 주사위와 화면 전환 애니메이션을 생략한다","키보드 완주|마우스 없이 시작부터 열 번째 행동과 저장까지 도달한다","회차 묶음 내보내기|선택한 회차를 목차와 함께 HTML로 내보내 오프라인에서 읽는다","창작자 공개 준비|3 5 12|소규모 작가 그룹이 비공개 검토부터 수정 배포까지 직접 진행한다","비공개 체험 초대|만료일이 있는 링크로 초대받은 독자만 초안을 연다","장면별 피드백|테스터가 턴 번호를 첨부해 의견을 남기고 작가가 처리 상태를 바꾼다","플레이 경로 비교|익명 테스트 세션의 선택 비율을 장면 지도 위에서 비교한다","공개 전 점검표|출처·이용 범위·콘텐츠 안내 누락 시 공개 전 확인을 요청한다","스포일러 구간 지정|특정 회차 이후의 인물 정보가 미리보기에 노출되지 않는다","작품 등급 필터|독자가 제외한 소재 태그가 있는 작품은 추천에서 빠진다","작품 버전 고정|작가가 개정해도 진행 중인 독자는 기존 버전으로 끝낼 수 있다","신규 버전 이주|변경된 설정을 미리 보고 복사본에서만 새 버전으로 전환한다","신고 검토함|신고 접수·검토·조치가 기록되고 원문 공개 범위가 제한된다","작가별 권한 분리|공동 편집자는 원고만 고치고 소유자만 공개 범위를 변경한다","재방문과 발견|2 6 12|독자가 저장한 세계로 돌아오고 새 작품을 발견하는 이유를 측정한다","짧은 완결작 모음|10턴 안에 결말을 볼 수 있는 검증된 작품만 골라 본다","취향 기반 첫 추천|선택한 장르와 피하고 싶은 소재에 맞춰 세 작품과 추천 이유를 제시한다","같은 출발 다른 운명|동일 시작 조건으로 진행한 두 결말을 동의한 사용자끼리 비교한다","스포일러 없는 결과 카드|인물 이름과 원문을 감춘 채 플레이 성향 카드만 공유한다","작가 팔로우|팔로우한 작가의 신작만 모아 보고 구독을 취소할 수 있다","연재 재개 알림|수신을 선택한 사용자만 새 회차 알림을 받고 해제할 수 있다","주간 세계 사건|일주일 동안 하나의 공식 사건을 다양한 경로로 해결하고 결과를 집계한다","초심자 추천 선반|첫 10턴 완주율과 표본 수를 함께 노출해 입문작을 고른다","중단 이유 한 번 묻기|종료 시 선택 응답을 한 번만 요청하고 건너뛰기를 제공한다","7일 복귀 비교|첫 10턴 완주 여부별로 다음 주 재방문율과 표본 수를 비교한다","운영과 지속 가능성|1 2 3 12|비용과 독자 만족을 함께 측정하고 정식 공개 범위를 결정한다","모델별 원가표|텍스트와 이미지의 실제 사용량을 분리해 100턴당 추정 원가를 표시한다","사용량 상한|설정한 월간 한도에 도달하면 유료 호출을 중지하고 무료 진행을 안내한다","무료 엔진 인계|AI 장애 때 기존 장면을 잃지 않고 오프라인으로 진행한 뒤 복귀한다","고비용 생성 확인|이미지 생성 전에 사용 횟수를 표시하고 취소하면 호출하지 않는다","응답 품질 비교|동일 장면의 두 모델 답변을 이름을 가리고 평가해 비용과 함께 본다","작품별 운영 지표|작가가 자기 작품의 완주율과 재방문율만 조회한다","사용자 자료 내려받기|계정별 원고와 캠페인을 내려받아 새 테스트 환경에 복구한다","자료 삭제 확인|삭제 범위를 미리 보여주고 완료 후 해당 데이터가 다시 동기화되지 않는다","유료 기능 수요 조사|결제 없이 추가 슬롯과 고급 집필 기능의 관심도를 각각 집계한다","공개 확대 결정표|100턴 모순·저장 실패·재방문·원가를 한 화면에서 보고 출시 판단을 기록한다"];
const sources=[["Firebase 오프라인 저장","https://firebase.google.com/docs/firestore/manage-data/enable-offline"],["Firebase 이벤트 측정","https://firebase.google.com/docs/analytics/events"],["Cloudflare 미리보기 배포","https://developers.cloudflare.com/pages/configuration/preview-deployments/"],["WCAG 2.2","https://www.w3.org/TR/WCAG22/"],["Twine 구간 테스트","https://w.twinery.org/reference/en/publishing/testing.html"],["ink 분기 작성법","https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md"],["AI Dungeon 기억 시스템","https://help.aidungeon.com/faq/the-memory-system"],["AI Dungeon 스토리 카드","https://help.aidungeon.com/faq/story-cards"],["Generative Agents 연구","https://arxiv.org/abs/2304.03442"],["Lost in the Middle 연구","https://arxiv.org/abs/2307.03172"],["NovelAI 문맥 설정","https://docs.novelai.net/en/text/editor/advancedsettings/"],["itch.io 창작자 플랫폼","https://itch.io/docs/general/about"]];
const $=s=>document.querySelector(s), key='nanip-roadmap-100-v1', groups=[], boxes=[];
let state={};
function valid(v){
 return v && typeof v==='object' && !Array.isArray(v) && Object.entries(v).every(([k,r])=>/^(?:[1-9]\d?|100)$/.test(k)&&r&&typeof r.done==='boolean'&&Number.isSafeInteger(r.at)&&r.at>0&&r.at<=Date.now()+300000);
}
try{const data=JSON.parse(localStorage.getItem(key)||'{}');if(valid(data))state=data;else throw Error()}catch{$('output').textContent='저장 기록을 읽을 수 없습니다. JSON 백업을 사용하세요.'}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(state));$('output').textContent='이 브라우저에 저장했습니다.'}catch{$('output').textContent='저장 불가 · 창을 닫기 전에 진행 기록을 내보내세요.'}
}
for(let i=0;i<10;i++){
 const [title,refs,goal]=raw[11*i].split('|'),d=document.createElement('details');
 d.open=i===0;
 d.innerHTML='<summary><em></em><b>'+String(i+1).padStart(2,'0')+'</b>'+title+'</summary><div class="goal">'+goal+'<br>'+refs.split(' ').map(id=>{const [name,url]=sources[id-1];return '<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+name+' ↗</a>'}).join('')+'</div>';
 const list=[];
 for(let j=1;j<=10;j++){
  const id=i*10+j,[name,check]=raw[i*11+j].split('|'),row=document.createElement('label');
  row.innerHTML='<input type="checkbox"><div><i>'+String(id).padStart(3,'0')+'</i><strong>'+name+'</strong><span>'+check+'</span></div>';
  const box=row.firstChild;
  box.onchange=()=>{state[id]={done:box.checked,at:Date.now()};persist();refresh()};
  d.append(row);const item={id,name,row,box,text:(title+name+check).toLowerCase()}; list.push(item);boxes.push(item);
 }
 $('section').append(d);groups.push({d,list});
}
function refresh(search=false){
 const q=$('input[type=search]').value.toLowerCase().trim(),f=$('select').selectedIndex;
 let shown=0,n=0;
 for(const {d,list} of groups){
  let count=0,matches=0;
  for(const {id,box,row,text} of list){
   box.checked=!!state[id]?.done;
   if(box.checked)count++;
   const show=text.includes(q)&&(!f||box.checked===(f===2));
   row.style.display=show?'':'none';if(show)matches++;
  }
  d.querySelector('em').textContent=count+' / 10';d.hidden=!matches;
  if(search)d.open=q||f?!!matches:d===groups[0].d;
  n+=count;shown+=matches;
 }
 $('progress').value=n;$('#total').textContent='완료 '+n+' / 100　·　'+n+'%';
 const next=boxes.find(x=>!x.box.checked);
 $('#next').textContent=next?'다음 추천　'+next.id+'. '+next.name:'100개 항목을 모두 완료했습니다.';
 $('#status').textContent=shown?'표시 '+shown+'개 · 아래 기준을 충족하면 체크하세요.':'일치하는 항목이 없습니다.';
}
$('input[type=search]').oninput=$('select').onchange=()=>refresh(true);
$('#expand').onclick=()=>groups.forEach(g=>g.d.open=true);
$('#fold').onclick=()=>groups.forEach(g=>g.d.open=false);
$('#save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({key,state})],{type:'application/json'}));a.download='nanip-roadmap-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
$('#load').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 try{const file=e.target.files[0];if(!file)return;if(file.size>50000)throw Error();
 const data=JSON.parse(await file.text());if(data.key!==key||!valid(data.state))throw Error();
 for(const [id,r] of Object.entries(data.state))if(!state[id]||state[id].at<r.at)state[id]=r;
 persist();refresh()}catch{$('output').textContent='난입 로드맵 백업 JSON 파일을 확인해 주세요.'}finally{e.target.value=''}
};
window.addEventListener('storage', e=>{
 if(e.key!==key || !e.newValue)return;
 try{const updated=JSON.parse(e.newValue);if(valid(updated)){state=updated;refresh()}}catch{}
});
refresh();
groups.forEach(g=>g.d.open=g===groups.find(x=>x.list.some(y=>!y.box.checked)));
</script></html>
`;
