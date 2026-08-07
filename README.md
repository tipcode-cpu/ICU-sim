# ICU-sim — 중환자 교육 시뮬레이터

중환자·심부전 혈역학을 실제 수치 입력으로 해석하는 인터랙티브 교육 도구 모음입니다.
각 시뮬레이터는 의존성 없는 단일 HTML 파일이며, `index.html` 또는 개별 파일을
브라우저에서 바로 열면 동작합니다.

## 시뮬레이터

| 파일 | 내용 |
|---|---|
| `hemodynamic_simulator.html` | 혈역학 프로파일 해석 · 쇼크 분류 — CO·SV·SVR·MAP(+ Swan-Ganz CVP·PCWP·PAP·SvO₂·젖산)로 CI·SVI·SVRI·CPO·PAPi·PVR을 산출하고, 쇼크 4형(cardiogenic·hypovolemic·distributive·obstructive) + Forrester·Nohria·SCAI로 자동 분류, 관류×울혈 사분면 맵과 방향성 치료 안내를 제공 |
| `vexus_simulator.html` | VExUS 정맥울혈 · RAP 추정 — IVC를 관문으로 간정맥·문맥·신정맥 도플러 파형을 통합해 grade 0~3을 산출 |
| `rhc_fick_simulator.html` | 우심도자 · Fick 심박출량 — VO₂(측정/LaFarge/Dehmer)와 동·정맥 산소함량차로 Fick CO를 구하고, RA·PA·PCWP와 묶어 PVR·PVRI·TPG·DPG·SVR·SVRI·PAPi·CPO·PA compliance·RVSWI를 계산해 폐고혈압 혈역학 분류(ESC/ERS 2022)를 판정. 산소포화도 단계측정(oximetry run)을 켜면 Flamm 혼합정맥·단계상승·Qp/Qs·PVRI 기반 폐쇄 가능성까지 산출. 도자 되당김 압력 파형과 PCWP×PVR 사분면 지도, 열희석법 대조, 시나리오 10종 + 무작위 증례 시뮬레이션 |

## 임계값 근거

SCAI SHOCK Stage Classification (2022 update)과 표준 혈역학 참고치를 따릅니다.
CPO = MAP·CO/451 (정상 0.8–1.1 W, 위험 <0.6), PAPi = (PAs−PAd)/CVP (정상 >2, RV부전 <0.9),
CI 정상 2.5–4.0(저관류 <2.2), SVR 800–1200 dyn·s·cm⁻⁵, PCWP >18 울혈.

폐고혈압 혈역학 정의는 ESC/ERS 2022를 따릅니다 — mPAP >20 mmHg가 전제이고,
모세혈관 전(PCWP ≤15 & PVR >2 WU) · 단독 모세혈관 후 IpcPH(PCWP >15 & PVR ≤2) ·
혼합 CpcPH(PCWP >15 & PVR >2) · 미분류(PCWP ≤15 & PVR ≤2)로 나눕니다.

단락 계산은 혼합정맥을 Flamm `(3·SVC + IVC)/4`로 추정하고
`Qp/Qs = (SaO₂ − MVO₂)/(PV − PA)`를 씁니다. 유의한 단계상승은 심방 ≥7%p ·
심실 ≥5%p · 대혈관 ≥5%p, 폐쇄 가능성은 PVRI <4 대개 가능 / 4–8 경계 / >8 대개 금기.
단락이 있으면 폐동맥 검체가 혼합정맥이 아니므로 PVR은 Qp, SVR은 Qs 기준으로 계산됩니다.

## 검증

`node test_rhc_fick.js` — Fick·유도값 계산, VO₂ 추정식, ESC/ERS 분류 경계값,
Qp/Qs·Flamm·단계상승, 퇴행 입력(SvO₂ ≥ SaO₂, PV = PA, RA 0, PCWP 0, 맥압 0),
시나리오 프리셋 10종의 분류, render() 런타임 오류를 점검합니다.
Playwright 없이 node `vm` + 최소 DOM 스텁으로 HTML의 스크립트를 그대로 실행합니다.

## 면책

교육·의사결정 보조 도구입니다. 실제 쇼크는 흔히 mixed이며 단일 수치가 아니라
젖산·SvO₂·소변량·신체진찰·심초음파·경과를 통합해 판단해야 합니다. SCAI stage는
신체진찰·기계보조·경과 정보 없이 입력값만으로 추정한 근사치이고, 치료 안내는 처방이
아닌 교육적 방향입니다.
