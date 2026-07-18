# ICU-sim — 중환자 교육 시뮬레이터

중환자·심부전 혈역학을 실제 수치 입력으로 해석하는 인터랙티브 교육 도구 모음입니다.
각 시뮬레이터는 의존성 없는 단일 HTML 파일이며, `index.html` 또는 개별 파일을
브라우저에서 바로 열면 동작합니다.

## 시뮬레이터

| 파일 | 내용 |
|---|---|
| `hemodynamic_simulator.html` | 혈역학 프로파일 해석 · 쇼크 분류 — CO·SV·SVR·MAP(+ Swan-Ganz CVP·PCWP·PAP·SvO₂·젖산)로 CI·SVI·SVRI·CPO·PAPi·PVR을 산출하고, 쇼크 4형(cardiogenic·hypovolemic·distributive·obstructive) + Forrester·Nohria·SCAI로 자동 분류, 관류×울혈 사분면 맵과 방향성 치료 안내를 제공 |

## 임계값 근거

SCAI SHOCK Stage Classification (2022 update)과 표준 혈역학 참고치를 따릅니다.
CPO = MAP·CO/451 (정상 0.8–1.1 W, 위험 <0.6), PAPi = (PAs−PAd)/CVP (정상 >2, RV부전 <0.9),
CI 정상 2.5–4.0(저관류 <2.2), SVR 800–1200 dyn·s·cm⁻⁵, PCWP >18 울혈.

## 면책

교육·의사결정 보조 도구입니다. 실제 쇼크는 흔히 mixed이며 단일 수치가 아니라
젖산·SvO₂·소변량·신체진찰·심초음파·경과를 통합해 판단해야 합니다. SCAI stage는
신체진찰·기계보조·경과 정보 없이 입력값만으로 추정한 근사치이고, 치료 안내는 처방이
아닌 교육적 방향입니다.
