# TeachMe Client — Claude 작업 지침

React Native + Expo(expo-router, TypeScript) 클라이언트. 백엔드는 Supabase.
기획: `docs/teachme-plan.md` / 서버 API 명세: teachme-server 레포 `docs/api-spec.md`.

## 프로젝트 개요
- **서비스 한 줄 설명**: 사용자가 선생님이 되어 AI 학생(답답이·초롱이·똑똑이·깐족이)을 가르치며, 말로 설명하는 능동적 인출 학습으로 "안다는 착각"을 줄이는 학습 앱.
- **핵심 흐름**: 온보딩(소셜 로그인 → 프로필 → 학교·학년 → 공부 고민 → 첫 AI 학생 매칭) → 홈(시험 D-Day) → 수업 준비(과목·단원 → 교재 업로드 → AI 학생 선택) → 가르치기 라이브(READY → 음성 설명·메모·힌트 → 종료) → AI 분석 리포트 → 하이라이트 숏폼 → 티치톡 게시.
- **앱이 맡는 일**: 화면/UI, 마이크 녹음·교재 파일 업로드·숏폼 재생 등 기기 기능, Supabase Auth 로그인, 단순 CRUD(RLS 전제). 하단 탭은 홈·티치톡·마이.
- **앱이 맡지 않는 일**: STT/LLM/RAG/TTS 같은 AI 호출, 숏폼 렌더링(Creatomate)은 서버 Edge Functions가 처리하고 앱은 `src/lib/api.ts`로 호출만 한다.
- 프로토타입 목표는 심사 현장에서 온보딩부터 티치톡 게시까지 실제로 동작하는 전체 시연이다. 댓글·팔로우·DM·알림은 화면과 기본 동작 위주.

## 원칙
- 앱에는 AI/외부 서비스 키를 넣지 않는다. AI가 필요한 기능은 서버 Edge Function을 `src/lib/api.ts`를 통해 호출한다.
- 단순 CRUD는 Supabase 클라이언트(`src/lib/supabase.ts`)로 직접 접근한다 (RLS 전제).
- 기능 코드는 `src/features/<기능>/` 안에 모으고, 라우트 파일(`app/`)은 얇게 유지한다.
- 색상·간격·폰트는 `src/theme/` 토큰만 사용하고 하드코딩하지 않는다.
- 서버 API 명세는 teachme-server 레포 `docs/api-spec.md`를 따른다. 명세에 없는 엔드포인트는 임의로 만들지 말고 사용자에게 물어본다.
- 한국어로 소통하고, 코드와 식별자는 영어를 쓴다.

## 개발 규칙 (Git)
- main에는 직접 커밋/push하지 않는다. 모든 변경은 브랜치 → PR → 머지로 진행한다. (최초 뼈대 커밋만 예외)
- 브랜치는 항상 최신 main에서 따고, 이름은 feature/ fix/ chore/ docs/ 접두사 + 소문자 하이픈을 쓴다. (예: feature/auth)
- 한 브랜치는 한 기능만 다룬다. 범위를 벗어난 작업이 필요하면 멈추고 사용자에게 묻는다.
- 커밋은 Conventional Commits 형식으로 작은 단위로 나눠서 한다.
- 브랜치 push는 사용자가 요청했을 때만 한다. 커밋만 하고 push는 사용자의 지시를 기다린다.
- PR은 내가 요청했을 때만 만든다. PR 본문에는 변경 요약, 테스트 방법, 관련 화면/엔드포인트를 적는다.
- 머지는 Squash merge로 한다. 머지된 브랜치는 삭제하지 않고 그대로 둔다.
- 머지 후 다음 작업은 main을 pull한 뒤 새 브랜치에서 시작한다.

## 구조
- `app/` — expo-router 라우트: `(onboarding)`, `(tabs)`(홈/티치톡/MY), `lesson`
- `src/components/` 공용 컴포넌트, `src/features/` 기능별 코드, `src/hooks/`, `src/theme/`, `src/types/`
- `src/lib/` — `supabase.ts`(클라이언트), `api.ts`(Edge Function 호출 래퍼)
- `src/types/` — 서버 스키마를 옮긴 타입(`profile.ts`: Profile/StudyConcern/AiStudent, `school.ts`). 스키마는 teachme-server `docs/db-schema.md`를 따른다.
- import alias: `@/*` → `src/*`

## 홈·탭
- 홈 화면(`src/features/home/screens/HomeScreen.tsx`)은 Figma "홈 → 수업 시작"의 홈 화면(16:798)이다. `app/(tabs)/index.tsx`는 이 화면을 re-export만 한다. profile은 `useAuth()`의 값만 쓰고 다시 조회하지 않으며, `matched_student`에 맞는 일러스트를 `ILLUSTRATIONS.students`에서 가져온다.
- 칠판(`ExamBoard`)은 시험 일정 기능이 없어 빈 상태("시험 일정을 등록해 주세요")만 보여준다. 메뉴·알림·칠판은 `home/comingSoon.ts`의 "준비 중이에요" 알림만 띄운다(다른 팀원이 화면 제작 예정).
- 교실 바닥은 `ILLUSTRATIONS.classroomFloor`(`assets/images/classroom-floor.png`, Figma 16:808에 multiply 틴트를 적용한 626px 텍스처)를 `resizeMode="cover"`로 깐다. 학생은 `ILLUSTRATIONS.students`(얼굴, 온보딩 카드)와 `ILLUSTRATIONS.studentsFull`(머리+몸통, 홈)을 구분해 쓴다. 두 PNG는 Figma 캐릭터모음(16:1576)에서 3x로 만든 투명 배경 원본이다.
- 하단 알약 탭바는 `home/components/HomeTabBar.tsx`이며 `app/(tabs)/_layout.tsx`가 `tabBar`로 꽂는다(`expo-router/tabs`의 `BottomTabBarProps`). 탭 이름 `index`/`teachtok`/`my`에 맞춰 `TABS`를 늘린다. 탭바는 화면 위에 떠 있으므로(absolute) 새 탭 화면은 `tabBarClearance(insets.bottom)`만큼 아래를 비워야 한다.
- `lesson/*`은 `(tabs)` 밖에 있어 수업 화면에서는 탭바가 보이지 않는다. `teachtok`은 플레이스홀더다.

## 마이 (my)
- `app/(tabs)/my.tsx`는 `features/my/screens/MyScreen.tsx`를 re-export만 한다. Figma 마이페이지(16:1299)를 따르며 프로필 카드·통계 카드·최근 공부 3개·설정·로그아웃으로 구성된다. @핸들은 서버 컬럼이 없어 그리지 않고, 설정 항목·전체보기·프로필 chevron은 `showComingSoon`만 띄운다. 로그아웃은 확인 Alert 후 `useAuth().signOut()`.
- 데이터는 `myService.ts`가 `lessons`(status='ended') + 임베드된 `lesson_reports`를 한 번 읽고(RLS), 팔로워 수만 RPC `get_teachtok_profile`의 `follower_count`로 가져온다(실패해도 페이지는 유지). 모든 계산은 `stats.ts`의 순수 함수: 총 시간(`duration_sec` 합), 완강(ended 개수), 평균 이해도(done 리포트의 `understanding` 반올림 평균), 연속 수업(KST 날짜 기준, 오늘 없으면 어제부터), **메운 개념 구멍 = done 리포트 `concept_results`에서 `status==='correct'` 개수(`countFilledGaps` 한 곳, 정의가 바뀌면 이 함수만 고친다)**. 탭에 포커스가 올 때마다 `useMyPage`(useFocusEffect)가 다시 읽는다.

## 수업 준비 (lesson)
- 흐름: 홈 "수업 시작하기" → `lesson/subject`(과목 + 자료 업로드) → `lesson/student`(AI 학생 선택 + 저장) → `lesson/ready`(`lessonId` 파라미터). 단원 입력은 없고 `lesson/upload` 라우트는 subject에 합쳐졌다. ready/live/end/report는 플레이스홀더.
- 화면 간 상태(과목, 자료 파일·메모, 선택한 학생)는 `app/lesson/_layout.tsx`의 `LessonSetupProvider`(`features/lesson/`)가 들고 있고, 수업은 student 화면의 마지막 단계에서 한 번에 만든다(`lessonService.createLesson`: lessons insert → lesson-materials 업로드 → lesson_materials insert, 실패하면 올린 파일과 lessons 행을 지우고 롤백).
- 제한값(자료 1~5개, 개당 32MB, 메모 200자, 과목명 1~50자, 허용 형식 PDF/PNG/JPG)은 `features/lesson/constants.ts` 한 곳에 있고 서버 `db-schema.md`와 맞춘다. 저장 경로는 `{user_id}/{lesson_id}/{uuid}.{ext}`이며 원본 파일명은 `file_name`에만 쓴다. `processing_status`는 건드리지 않는다.
- 수업 진행(`lesson/ready` → `live` → `end` → `report`, 모두 `lessonId` 파라미터): `features/lesson/screens/{Ready,Live,End,Report}Screen.tsx`, 컴포넌트·훅은 `features/lesson/live/`. 서버 호출은 `features/lesson/sessionService.ts` 한 곳에서만 한다(`materials`, `sessions/{start,turn,hint,end,report}`, 테이블 `lesson_materials`·`material_chunks`·`lesson_memos`).
  - ready: 진입 시 `materials` 처리 시작(실패해도 진행) → 수업 화면 위 어두운 막 + "수업을 시작합니다" + READY 5→1 카운트다운(버튼 없음, 자동 시작) → 마이크 권한 → `live?mic=1|0`. live 진입 1.5초 뒤 학생이 먼저 첫 질문(`sessions/nudge` opening). 이해 리액션(2.5초) 뒤에는 `understood.next_question`을 바로 띄운다. 침묵은 예외용: 15초 조용하면 말을 건다(silence: 대기 질문이 있으면 다시 묻고, 없으면 새 질문. 연속 3번까지, 3번째엔 서버가 막힘 처리 후 다음 질문 → 약 45초). 진짜 인식된 설명이 오면 리셋되고, 마이크에 소리가 잡힌 지 2초 안이면 기다린다. 말풍선 상태는 `live/bubbleState.ts` reducer 하나로만 바꾸고, 개발 빌드에서 `[bubble]` 로그를 남긴다. 서버 `state.phase`가 `finished`면 토스트로 끝내기 안내.
  - live: `sessions/start`(재진입 안전)로 받은 `started_at` 기준 시계. 마이크가 켜져 있으면 `useSpeechChunker`(expo-audio, metering)가 말이 멈출 때마다 녹음 조각을 잘라 `sessions/turn`으로 순서대로 보낸다. 응답 3초 넘으면 말풍선 "생각 중". 메모는 패널을 닫을 때 `lesson_memos`에 저장, 종료 시 `sessions/end`에도 같이 보낸다. 안드로이드 뒤로가기·iOS 스와이프는 종료 확인으로 막는다.
  - end: `sessions/report`를 2초마다 조회, `done`이면 report로 이동. `failed`면 다시 시도(`sessions/end` 재호출).
  - report: 질문 칸을 누르면 그때 내 설명. "하이라이트 숏폼 만들기"는 숏폼 화면이 생길 때까지 `showComingSoon`.
  - 교실 일러스트는 홈과 같은 치수(`live/ClassroomStage.tsx`의 `STAGE`)와 `ILLUSTRATIONS`를 쓴다. 녹음 감도: 음성 기준은 최근 약 6초 소음(하위 20%)+`VOICE_MARGIN_DB`로 적응하며 `VOICE_DB`(하한)~`VOICE_DB_MAX`로 제한되고(개발 빌드 `[voice]` 로그), 마지막 진짜 transcript 후 limit×2가 지나면 말하는 중 대기(`SPEAKING_GRACE_MS`)를 무시한다. `SILENCE_MS` 등은 실기기 리허설 때 조정한다.
- 과목 목록은 `subjectService.fetchSubjects`가 한 번 조회해 메모리에 두고 검색은 클라이언트에서 한다. AI 학생 카드 문구·난이도(고정값)는 `lesson/constants.ts`의 `STUDENT_CARD`, 캐러셀 순서는 `STUDENT_ORDER`(답답이 → 똑똑이 → 깐족이 → 초롱이).

## 인증·온보딩 흐름
- `src/features/auth/AuthProvider.tsx`가 세션과 profile 상태(`profileState`: loading/none/ready/error)를 들고 있다. profiles 행이 있으면 온보딩 완료로 본다. 온보딩 완료 후에는 `refreshProfile()`을 호출한다.
- 라우팅은 루트 `app/_layout.tsx`의 `Redirect` 한 곳에서만 결정한다 (`app/index.tsx`는 만들지 않는다).
  - 세션 없음 → login / 세션 있음 + profile 없음 → `(onboarding)` profile → school → concern → welcome / profile 있음 → `(tabs)`
  - 네이티브 스플래시는 폰트·세션·profile 조회가 끝날 때까지 유지된다. profile이 있어도 `welcome`은 온보딩을 마치도록 막지 않는다.
- 이메일 로그인/회원가입은 Figma "이메일 로그인"(16:235)·"이메일 회원가입 - 입력"(16:261)을 따르며 `features/auth/screens/EmailAuthScreen.tsx` 하나가 `mode`(login/signup)로 둘을 그린다. 레이아웃은 `OnboardingLayout`(진행 바 없이)을 재사용한다. 회원가입은 이메일·비밀번호(영문·숫자 포함, 8자 이상, `PasswordRules` 칩)·약관 동의(필수)만 받고 **이름 입력란은 없다**(활동명은 온보딩 1단계). 약관 "보기", 이메일/비밀번호 찾기는 이동할 화면이 없어 "준비 중" 알림만 띄운다. `TextInput`은 `rightAccessory`로 비밀번호 보기 토글(`PasswordToggle`)을 받는다.
- 온보딩은 Figma "회원가입 1/4~4/4" 4단계다: 1 활동명(아바타 색/사진, 추천 닉네임), 2 학생 구분·학교·학년, 3 공부 고민, 4 환영. 진행 표시와 레이아웃은 `components/OnboardingLayout.tsx`.
- 온보딩 중간 값은 `src/features/onboarding/OnboardingProvider.tsx`(메모리)에 두고, concern 단계에서 한 번만 저장한다. 순서는 (사진이 있으면) `avatars/{user_id}/avatar.jpg` 업로드 → profiles insert. 업로드가 실패해도 가입은 진행하고 `avatar_url`은 null로 둔다(welcome에 안내). 닉네임 중복(23505)이면 profile 단계로 돌려보낸다.
- 학생 구분(`student_type`): 중학생·고등학생만 학년을 받고, 중학생은 중학교, 고등학생은 고등학교만 검색 결과에 보인다(클라이언트 필터). N수생·일반인은 학년과 학교가 선택/없음이라 `grade`, `school_*`를 null로 저장한다 — **서버 `profiles.grade`, `school_name`이 nullable이어야 한다**(db-schema.md 기준 아직 NOT NULL).
- 사진: `expo-image-picker`로 고르고 `expo-image-manipulator`로 512px 정사각형 JPEG로 변환한다(`avatarService.ts`). `avatar_url`은 공개 URL에 `?v=타임스탬프`를 붙여 저장한다.
- 일러스트(`assets/images/`)의 경로는 `src/features/onboarding/constants.ts`의 `ILLUSTRATIONS` 한 곳에서만 참조한다. `chalkboard.png`에는 환영 문구와 학생 3명이 이미 그려져 있어 그 위에 덧붙이지 않는다.
- concern → AI 학생 매핑은 `src/features/onboarding/constants.ts`의 `CONCERN_TO_STUDENT` 한 곳에만 둔다. 카드의 얼굴·"→ OO 매칭"·CTA 문구·저장값(`matched_student`)이 모두 이 상수를 따른다. 현재 Figma 기준: just_for_fun→chorongi, cant_explain_terms→dapdapi, confused_causality→ttokttogi, trips_on_tricky_questions→kkanjogi (teachme-server `db-schema.md`의 표는 앞 둘이 반대로 적혀 있어 서버 문서 갱신이 필요하다).
- 외부 호출(Supabase 테이블/RPC, Edge Function)은 `profileService.ts`, `schoolService.ts`를 통해서만 한다. Edge Function 에러는 `ApiError`(`status`, `code`)로 온다.

## 명령어
- `npx expo start` 개발 서버 / `npm run typecheck` 타입 검사 / `npm run lint`
- 패키지는 `npx expo install <pkg>`로 설치한다 (SDK 호환 버전 해결).
- Expo SDK는 변경이 잦으므로 API를 쓰기 전 `AGENTS.md`의 안내대로 버전별 공식 문서를 확인한다.

## 디자인 시스템
출처: Figma "TeachMe 개발" 파일의 디자인 시스템 노드(1:493). 화면은 다른 페이지에 있으며 여기서는 토큰/공통 컴포넌트만 다룬다.

**토큰 (`src/theme/`, `@/theme`에서 import)**
- `colors`: green 50~900(500=brand), neutral 0~800, semantic(success/warning/error/info + Bg), illustration(교실 팔레트), 역할 토큰 `bg`/`text`/`border`. 다크 역할 값은 `darkColors`에 있으나 컴포넌트는 아직 라이트만 사용.
- `typography`: displayLg/Md, heading1~3, title1~2, subtitle, body1~2, caption, micro. 굵기는 `fontFamily`에 포함되므로 `fontWeight`를 쓰지 않는다.
- `spacing`(4·8·12·16·20·24·32·40, 키=px), `layout`(screenMargin 20, cardGap 12, ctaHeight 56), `radius`(xs~3xl, full), `shadow`(none/e1/e2/brand).
- 폰트 로딩: `src/theme/fonts.ts`의 `fontAssets`를 `useAppFonts`(`src/hooks/`)가 로드하고, `app/_layout.tsx`에서 로딩이 끝날 때까지 스플래시를 유지한다.
- 폰트 파일은 Vercel이 node_modules를 배포하지 않으므로 `assets/fonts`에 둔다(`@expo-google-fonts` 패키지에서 직접 import하지 않는다).

**공통 컴포넌트 (`src/components/`)**: `Button`(variant primary/secondary/outline/text, size L/M, disabled·loading·fullWidth·leftIcon·rightIcon), `TextInput`(label, helperText, helperTone, clearable, error, disabled), `Checkbox`(약관 동의용). 그 외는 각 기능 브랜치에서 필요할 때 추가한다.

**못 옮긴 항목 / 확인 필요**
- **Paperlogy(display 폰트)**: display 토큰이 Bold(700)만 쓰므로 `Paperlogy-7Bold.ttf`만 로드한다(`assets/fonts/Paperlogy/`). 이 폴더에는 사용하는 파일만 둔다. display 토큰에 다른 굵기가 필요해지면 해당 파일을 추가하고 `fonts.ts`에 등록한다. 라이선스는 사용자가 파일을 제공한 것으로 갈음했으며 앱스토어 배포 전에 라이선스 조건 확인이 필요하다.
- Figma의 "Nanum Pen"은 Google Fonts의 Nanum Pen Script로 가정했다. 다른 폰트라면 알려줘야 한다.
- 다크 모드 컴포넌트 적용, Button의 S 크기·icon 버튼·Focus 링, TextInput의 leftIcon·에러 아이콘, Checkbox 외 선택 컨트롤(radio/switch/segmented), Chip/Badge, Card, Navigation, Feedback은 구현하지 않았다.
- Figma 변수/스타일이 아닌 프레임에 그려진 값이라 토큰이 아니다. 스케일에 없는 컴포넌트 고유 값(Button M 반경 14, Input 라벨 간격 6·테두리 1.5·높이 52, Checkbox 18)은 해당 컴포넌트 안의 상수로 두었다.
- 디자인 문서 내 불일치: Button M 라벨이 상태 표에서는 15, 크기 표에서는 14(코드는 15 = `subtitle` 사용). 흰 글자 on green.500은 대비 2.6:1(AA 미달)이라는 디자인 메모가 있으나 디자인대로 구현했다.
- 그림자는 CSS blur를 RN `shadowRadius`(blur/2)로 환산했고, Android는 `elevation` 근사값이다.

## 환경변수
`.env.example`을 `.env`로 복사해 사용. `EXPO_PUBLIC_*`는 앱 번들에 노출되므로 anon key만 둔다. service key 금지.
