# 도시괴전기 시나리오 편집기

## 처음 한 번: 저장 공간 연결
1. Cloudflare 대시보드에서 Storage & Databases → KV로 들어가 네임스페이스를 하나 만든다. 이름 예: nanip-scenario
2. Workers & Pages에서 nanip.app이 연결된 Pages 프로젝트를 연다.
3. Settings → Bindings → Add → KV namespace를 고른다.
4. Variable name에 SCENARIO_KV를 넣고, 1번에서 만든 네임스페이스를 골라 저장한다.
5. Deployments에서 가장 최근 배포를 Retry deployment로 다시 배포한다. 연결은 새 배포부터 적용된다.

https://nanip.app/api/scenario 를 열었을 때 connected가 true이면 연결된 것이다.

## 쓰는 방법
1. https://nanip.app/?admin=1 에서 로그인하고 ‘도시괴전기 시나리오 편집’을 연다.
2. 목차에서 장면을 골라 고친다. 수정본은 그 브라우저에 자동으로 저장된다.
3. 미리 플레이로 확인한다. 미리 플레이는 원래 게임 기록을 건드리지 않는다.
4. 비밀번호를 넣고 올리기를 누른다. 모든 방문자에게 보이기까지 1분쯤 걸릴 수 있다.
5. 되돌리려면 이전 버전 보기에서 버전을 불러와 다시 올린다.

진행 중인 게임은 시작할 때의 시나리오로 끝까지 이어진다. 새로 난입하면 새 시나리오가 나온다.
