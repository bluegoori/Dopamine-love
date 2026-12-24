# Dopamine-love

사진과 계정 로그인 없이 사용하는 개인용 공연·야구 직관 아카이브입니다.

## 기능
- 공연 기록: 콘서트, 팬미팅, 뮤지컬/연극, 페스티벌, 기타
- 야구 직관 기록: 구단, 상대 팀, 홈/원정, 경기 결과 및 점수
- 연도별 홈 대시보드, 캘린더, 통계
- 브라우저 로컬 저장 및 JSON 백업/복원
- PWA 설치 지원

## 데이터 저장 안내
기록은 현재 사용하는 브라우저의 localStorage에 저장됩니다. 서버로 전송하거나 다른 기기와 자동 동기화하지 않습니다. 브라우저 데이터 삭제 또는 기기 변경 전에 JSON 백업을 내려받아 보관하세요.

## GitHub Pages 배포
저장소 이름이 `dopamine-love`인 경우 GitHub Pages를 `main` 브랜치의 `/ (root)`로 설정합니다. 빌드 산출물은 GitHub Actions의 Vite 정적 배포 워크플로 또는 `npm run build`로 생성되는 `dist` 폴더를 사용하세요.

로컬 실행: `npm install` 후 `npm run dev`
