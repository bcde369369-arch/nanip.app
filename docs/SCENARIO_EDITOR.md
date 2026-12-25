# 도시괴전기 시나리오 편집기

시나리오는 Firebase 프로젝트 nanip-43895의 Firestore에 저장한다. worlds/urban-chronicle이 방문자가 보는 이야기이고, 그 아래 versions에 올린 버전이 남는다.

## 처음 한 번: 보안 규칙 추가
1. Firebase 콘솔에서 nanip-43895 프로젝트의 Firestore Database → 규칙을 연다.
2. 기존 규칙은 지우지 않는다. `match /databases/{database}/documents {` 줄 바로 아래에 다음을 붙여 넣고 게시를 누른다. 기존 `match /worlds/{id}` 줄은 남아 있어도 된다.

```
    // Official scenarios. An account may publish when admins/{its uid} exists; that list is edited in the Firebase console only.
    match /worlds/{id} {
      function scenarioAdmin() {
        return request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
      }
      function validScenario() {
        let d = request.resource.data;
        return d.keys().hasOnly(['version','note','scenarioJson','updatedAt'])
          && d.version is int && d.version >= 1
          && d.note is string && d.note.size() <= 60
          && d.scenarioJson is string && d.scenarioJson.size() < 900000
          && d.updatedAt == request.time;
      }
      allow read: if true;
      allow create: if scenarioAdmin() && validScenario() && request.resource.data.version == 1;
      allow update: if scenarioAdmin() && validScenario()
        && request.resource.data.version == resource.data.version + 1;
      match /versions/{number} {
        allow read: if scenarioAdmin();
        allow create: if scenarioAdmin() && validScenario() && number == string(request.resource.data.version);
        allow delete: if scenarioAdmin() && number != string(get(/databases/$(database)/documents/worlds/$(id)).data.version);
      }
    }
```

## 처음 한 번: 관리자 등록
1. https://nanip.app/?admin=1 에서 로그인하고 ‘도시괴전기 시나리오 편집’ 아래쪽의 Google 로그인을 누른다.
2. 화면에 나온 ID를 복사한다.
3. Firebase 콘솔의 Firestore Database → 데이터에서 admins 컬렉션을 만들고, 문서 ID에 복사한 ID를 넣어 저장한다. 필드는 비워도 된다.
4. 편집기에서 ‘다시 확인’을 누른다. 등록 안내가 사라지면 끝난 것이다.

admins는 콘솔에서만 바꿀 수 있다. 등록된 계정은 시나리오를 올릴 수 있으므로 믿는 사람만 넣는다.

## 쓰는 방법
1. 목차에서 장면을 골라 고친다. 수정본은 그 브라우저에 자동으로 저장된다.
2. 미리 플레이로 확인한다. 미리 플레이는 원래 게임 기록을 건드리지 않는다.
3. 올리기를 누르면 사이트를 새로 여는 방문자부터 보인다.
4. 되돌리려면 이전 버전 보기에서 버전을 불러와 다시 올린다.
5. 사이트에서 내리기를 누르면 새로 난입하는 사람은 기본 이야기를 본다. 내린 시나리오는 이전 버전에 남는다. (worlds 문서의 scenarioJson을 "null"로 바꾸며 versions에는 기록을 만들지 않아 버전 번호가 하나 건너뛴다.)
6. 이전 버전 보기의 삭제는 그 버전을 완전히 지운다. 지금 사이트에 나오는 버전은 규칙에서도 지울 수 없다.

삭제 규칙을 나중에 넣는 경우: `match /versions/{number}` 안의 `allow create` 줄 바로 아래에 `allow delete`로 시작하는 줄만 더하고 게시한다.

진행 중인 게임은 시작할 때의 시나리오로 끝까지 이어진다. 새로 난입하면 새 시나리오가 나온다.

## 뒷이야기와 앞날
- 목차의 ‘인물과 세상의 뒷이야기’에서 조연 7명과 세상의 글을 고친다. 어느 결말 뒤에나 붙으므로 아버지와 서아의 결말은 쓰지 않는다.
- 장면의 선택지마다 ‘성공하면 앞날이 바뀌는 인물’을 고른다. 같은 인물을 여러 번 바꾸면 마지막 선택이 남는다.

## 결말 엔진
- 목차의 ‘결말 엔진’을 열면 지금 편집 중인 시나리오로 자동 계산한다. 고친 뒤 다시 열면 새로 계산한다.
- ‘자동 연결 제안’은 등장인물과 고른 길로 정하는 제안이다. 글의 뜻은 읽지 못하므로 맞는 것만 적용한다.
- 확률은 가상 플레이 결과다. 쉬기와 물건 사용은 넣지 않아 실제와 조금 다를 수 있다.

## 추가 결말
- 목차의 ‘추가 결말’에서 만든다. 마지막 선택 뒤에 위에서부터 확인하므로, 조건이 까다로운 결말을 위에 둔다.
- 비워 둔 조건은 따지지 않는다. 조건이 하나도 없는 결말은 올릴 수 없다.
- ‘이 결말 미리 플레이’는 안정, 유대, 인물의 앞날을 조건에 맞춘 채 마지막 막을 연다. 마지막 선택과 판정은 직접 맞춰야 한다.

## 이어지는 뒷이야기
- 두 인물과 각각의 앞날을 고르고 글을 쓴다. 둘 다 맞을 때만 두 사람의 글 뒤에 나온다. 결말 번호는 바뀌지 않는다.

## 확률 맞춤과 결말까지 가는 길
- ‘결말 엔진’에서 결말 이름을 누르면 장면별로 무엇을 골라야 하는지 나온다. 모든 장면에서 성공하는 길만 보여 준다.
- ‘확률 맞춤’에서 결말과 원하는 확률을 정하면 바꿀 곳을 제안한다. 확률은 가상 플레이로 잰 추정치다. 적용해도 올리기 전에는 사이트에 반영되지 않는다.

## 집필 도구
- 집필 화면은 전체 화면이다. PC는 왼쪽 장면 목록, 가운데 글, 오른쪽 도구이고 ‘도구 접기’로 글을 넓힌다. 휴대폰은 위쪽 버튼(장면 목록 · 글쓰기 · AI 도구)으로 바꿔 본다.
- 글 칸 위의 ‘집필 도구’를 누르면 서재의 집필 화면이 그 글로 열린다. 쓰는 대로 수정본에 저장되고, ‘올리기’를 눌러야 사이트에 반영된다.
- 장면을 고르면 그 장면의 성공 글과 실패 글이 옆에 함께 나온다. ‘새 장면’은 지금 막의 끝에 장면을 만든다.
- 여기서는 글, 제목, 소개, 표지만 바뀐다. 장소, 선택지, 난이도, 조건은 시나리오 편집에서 정한다.
- 소설 백업을 불러오면 1화부터 차례로 장면에 들어간다.

## 이야기 속 기술
- 선택지마다 ‘이 선택으로 장면을 지나면 얻는 기술’을 고른다. 두 번 실패해서 넘어가도 얻지만 보너스가 1 낮다.
- 직접 쓴 행동으로 장면을 지나면 그 행동에 맞는 길의 기술을, 맞는 길이 없으면 인간의 길 기술을 얻는다.

## 대결 판정
- ‘등장인물 능력치’에서 인물마다 여섯 능력치를 1~30으로 정한다. 주인공은 9~17로 시작한다.
- 선택지의 ‘겨루는 상대’를 고르면 능력치 차이로 성공 확률이 정해진다. 상대는 그 장면에 나오는 인물이어야 한다.
- ‘성공하면 다음 대결에 남는 것’을 고르면 그 인물과 다시 겨룰 때 +2 또는 -2가 더해진다. 여러 개가 쌓여도 4까지다.
- ‘세 합 대결’을 고르면 두 번 먼저 이겨야 성공한다. 겨루는 상대가 있어야 하고, 중요한 싸움 2~3곳에만 쓰는 것이 좋다.
- 무력과 내구는 상대의 무력, 이능은 이능, 기동과 영향력은 상대의 감각, 감각은 상대의 영향력과 겨룬다.
- 상대가 있으면 난이도 13이 보통 상황이다. 1 낮출 때마다 주인공이 5% 유리해진다.

## 영혼을 만나는 장면

장면 편집 칸의 ‘이 장면에서 영혼을 만난다’를 켜면 그 장면에 들어갈 때 주사위로 능력을 얻는다. 한 이야기에 일곱 번까지다.
