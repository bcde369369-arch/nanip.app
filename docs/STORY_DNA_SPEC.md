# Story DNA Engine Specification (NANIP STUDIO)

## 1. 목적
작가나 사용자가 등록한 소설 원문(텍스트, `.txt`, `.md`, 회차별 입력)을 분석해 **NANIP Core Engine이 즉시 실행할 수 있는 구조화된 세계관 데이터(World Snapshot)**로 변환한다.

## 2. 변환 파이프라인
1. **Novel Parser**: 회차/장/문단 분리 및 화자(대사) 구분.
2. **Entity Extraction**: 등장인물, 종족, 직업, 세력, 지역, 아이템, 능력 체계(마법·무공·기술) 추출.
3. **Character Builder**: 인물별 성격, 가치관, 초기 관계, 원작 생존 여부, 비밀 정보 구조화.
4. **Timeline & Snapshot Engine**: 회차별 핵심 사건 타임라인 생성 → 유저가 원하는 회차 시점(예: 1권 14장)에 난입할 수 있는 `worldSnapshot` 생성.
5. **Rule Generator**: 소설 속 능력 체계를 NANIP 통합 6대 능력치(`PWR/AGI/VIT/ARC/SNS/INF`)와 `RuleSet`에 자동 매핑.
6. **Knowledge Graph Builder**: 인물–세력–지역–사건 간 초기 관계망 구축.

## 3. 사실 vs 추론 분리 원칙
- 모든 추출 데이터는 `source: "canon_extracted" | "ai_inferred" | "author_edited"` 메타데이터를 가진다.
- 작가는 STUDIO 편집기에서 모든 등장인물, 타임라인, 공개 범위(비공개/공개)를 검토·수정한 뒤 배포할 수 있다.
