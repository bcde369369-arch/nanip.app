# 두 컴퓨터에서 난입 개발하기

노트북 최초 설정은 Git을 설치하고 GitHub에 로그인한 뒤 원하는 상위 폴더에서 실행한다. 기존 27.난입 폴더가 있다면 먼저 저장소와 로컬 변경을 확인한다.

    git clone -b develop https://github.com/bcde369369-arch/nanip.app.git 27.난입
    cd 27.난입

두 PC에서 각자 27.난입을 연다. 한 기기에서 작업을 마치고 푸시한 뒤 다른 기기에서 시작한다. 아래 명령은 저장소 루트 기준이다.

1. 시작할 때 git status -sb로 미저장 변경을 확인한다. 깨끗하면 git switch develop 후 git pull --ff-only origin develop을 실행한다. 분기되면 강제 덮어쓰기 없이 변경을 비교한다.
2. AGENTS.md, docs/HANDOVER.md, docs/NEXT_TASK.md를 읽는다. 종료 전 다음 작업과 진행 기록을 갱신하고 Node 24에서 node --test --test-isolation=none tests/*.test.mjs를 실행한다.
3. git add로 변경한 파일만 지정한다. git diff --cached 검토 후 git commit -m "변경 요약" 및 git push origin develop을 실행한다. 다른 기기에 로컬 세이브, 로그인, API 키와 대화는 전달되지 않는다.
4. 운영 배포 요청이 있을 때만 최신 main에서 검증한 develop을 git merge --ff-only origin/develop으로 반영하고 git push origin main을 실행한다. 운영 응답을 확인한 뒤 git switch develop으로 돌아온다. develop도 호스팅 설정에 따라 미리보기 배포가 생길 수 있다.

## 2026-12-25

v7.2.0에서 시작했다. 인물·세력 초상화 기본 모델과 대체 경로 테스트를 추가했다. 기존 게임 수치와 저장 형식은 유지했다. 서버 키나 사용자 원고는 저장소에 넣지 않는다.
