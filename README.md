# Survive The Amaconda

[🎮 브라우저에서 바로 플레이하기](https://gobright12.github.io/STA/)

아나콘다와 아마겟돈을 합친 아마콘다가 밤마다 활동하는 폐허 세계의 2D 생존 게임입니다.
세 도시에서 밤을 버티고 랜드마크를 닮은 아마콘다 보스를 쓰러뜨리면 쉘터에서 장비를 정비할 수 있습니다.

## 실행

브라우저에서 `index.html`을 엽니다. 패키지 설치나 빌드가 필요 없습니다.
`처음부터 하기`를 누르고 WASD나 방향키로 움직입니다. 터치 화면에서는 왼쪽 원형 조이스틱을 원하는 방향으로 끕니다. 멀리 끌수록 빨라지고 손을 떼면 멈춥니다. 이동하면서 오른쪽 회피나 피리 버튼을 함께 누를 수 있습니다.
적이 사정거리에 들어오면 자동으로 공격하며, 드롭 가까이 가면 자동으로 줍습니다.
각 밤은 5분의 생존전과 시간 제한이 없는 보스전으로 구성됩니다. 캠페인은 생존 15분에 보스전 및 정비 시간이 더해집니다.
매분 더 빠른 무리가 습격합니다. 보스가 나오면 일반 적의 추가 출현이 멈추고 보스 체력이 표시됩니다. 보스 체력이 절반 이하가 되면 공격이 강해집니다.
보스를 처치하면 60 / 120 / 180코인을 추가로 받고, 마지막 보스 처치 후에는 세 밤의 기록을 봅니다.
타이틀의 **보스 연습전**에서는 미리 강화한 마체테와 보급품으로 원하는 보스와 바로 싸울 수 있습니다. 보상과 기록은 캠페인과 분리됩니다.

이동 중 Space 또는 회피 버튼을 누르면 그 방향으로 돌진합니다. 정지 중에는 바라보는 방향으로 달립니다. 무적 시간은 0.3초, 재사용 시간은 2.4초입니다.
피리는 구매 후 F 키나 화면 버튼으로 사용하고, Esc로 일시정지합니다. 레벨업 카드는 클릭하거나 1, 2, 3 키로 선택합니다.
창을 전환하면 전투가 일시정지됩니다. 일시정지 메뉴에서 철수하면 이번 밤의 보상과 성장을 포기하고 쉘터로 돌아옵니다.
전투 중 5초마다 자동 저장합니다. Esc → **저장 후 타이틀로**를 누르면 전투 중에도 저장하고 나갈 수 있습니다. **이어하기**로 전투를 복원한 뒤 계속하기를 누릅니다. 레벨업 중인 경우 이전에 제시된 카드부터 다시 고릅니다. **처음부터 하기**에서 초기화를 확인하면 이전 기록을 덮어씁니다.
브라우저에서 처음 클릭하거나 키를 누르면 소리가 활성화됩니다. 음악과 효과음은 별도로 켜고 끌 수 있습니다. 타이틀, 쉘터, 세 전장, 보스전의 여섯 곡은 Web Audio API로 사각파 멜로디와 삼각파 베이스, 타악기를 합성합니다.
완료한 스테이지와 장비, 능력, 경험치는 같은 브라우저에 저장됩니다. 전투에서 쓰러지면 마지막 쉘터의 장비와 상태로 해당 스테이지를 다시 시작합니다.

## 동작과 공격

`scenes/actors.js`에서 이동 거리에 맞춰 걸음과 팔 동작을 그립니다. 뱀의 몸은 `objects/mob/amaconda.js`에서 머리의 경로를 따라 16개 관절을 갱신합니다. 뱀의 접촉 피해 판정은 머리에 있습니다.
`scenes/combat-fx.js`에서 마체테의 검광, 곤봉의 충격파, 석궁의 화살과 새총의 돌멩이, 보스별 특수 공격을 그립니다. 근접 무기는 휘두르는 순간 범위 내 적을 공격하고 원거리 무기는 발사 시 지정한 적에게 투사체가 도달할 때 피해를 줍니다.

## 폴더 구조

```text
assets/
  scenes/     타이틀, 낮 쉘터, 3개 야간 스테이지 배경
  player/     생존자 스프라이트
  mob/        Normal, Striped 및 보스 3종 스프라이트
  drops/      허물, 이빨, 고기, 독주머니 아이콘
  items/      해독제, 신발, 방검복, 피리 아이콘
  weapons/    마체테, 가시 곤봉, 석궁, 새총 아이콘
  atlas/      드롭·보급품·무기 아이콘 원본 시트
scenes/       장면 정의, 세 스테이지 전투와 렌더링, 성장 선택 UI
objects/
  progression.js  경험치 곡선, 능력, 진화 레시피
  player/     플레이어의 이동, 체력, 레벨
  mob/        적 유형, 이동, 공격
  drops/      전리품 생성과 획득
  items/      보급품과 강화 효과
  weapons/    무기 선택과 교체, 공격, 무기 경험치
```

`objects/`에는 플레이어 성장, 적, 전리품, 보급품, 무기 로직이 있습니다. 리버티 부두는 통로가 좁고, 템스 강변은 줄무늬 아마콘다와 무리 출현 빈도가 더 높습니다.

## 게임 규칙

낮에는 쉘터에서 돈으로 보급품을 사고, 무기를 교체하고, 장비 효과를 강화합니다. 밤에는 적을 피하고 쓰러뜨리며 버팁니다.

| 전장 | 보스 | 모티브 | 공격 |
| --- | --- | --- | --- |
| 맨해튼 폐허 | 뇌전의 엠파이어 | 엠파이어 스테이트 빌딩 | 연속 낙뢰와 직선 전격, 광폭화 시 교차 전격 |
| 리버티 부두 | 성화의 리버티 | 자유의 여신상 | 부채꼴 불꽃과 바닥에 남는 불길 |
| 템스 강변 | 자정의 빅벤 | 빅벤 | 회전하는 시곗바늘과 방사형 탄막, 광폭화 시 바늘 추가 |

| 밤에 얻는 드롭 | 효과 |
| --- | --- |
| 허물 | 캐릭터 경험치 |
| 이빨 | 무기 경험치 |
| 고기 | 체력 회복과 경험치 |
| 독주머니 | 쉘터에서 쓸 돈 |

보급품은 체력을 회복하는 해독제, 기본 이동속도를 올리는 신발, 최대 체력을 올리는 방검복, 불면 주변 적을 느리게 하는 피리입니다.
마체테와 새총은 처음부터 보유하며 가시 곤봉과 석궁은 쉘터에서 구매합니다.
장비마다 최대 3레벨까지 강화할 수 있습니다. 두 장비가 각각 2레벨이 되면 해당 세트 효과가 자동으로 켜지고, 세 세트가 동시에 작동할 수 있습니다.

| 세트 | 장비 | 효과 |
| --- | --- | --- |
| 기동 방패 | 신발 + 방검복 | 18초마다 피해 1회 무효화 |
| 메아리 걸음 | 신발 + 피리 | 회피 시 주변 적 2초 감속 |
| 공명 갑옷 | 방검복 + 피리 | 피리 사용 시 범위 피해 90 |

## 레벨업과 진화

| 성장 대상 | 첫 레벨업 | 이후 레벨업당 증가 | 레벨업당 최대 요구량 |
| --- | --- | --- | --- |
| 캐릭터 | 18 XP | +8 XP | 186 XP |
| 장착 무기 | 12 XP | +5 XP | 120 XP |

허물과 이빨은 기본 5 XP, 고기는 2 XP를 주며, 줄무늬 아마콘다의 XP 드롭에는 2 XP가 추가됩니다.
레벨업 카드는 한밤에 3회까지 다시 뽑을 수 있습니다. 다른 구성이 없으면 횟수가 줄지 않습니다.
무기를 바꿔도 각 무기의 레벨, XP, 능력은 따로 남습니다. 레벨업 시 선택지 3개가 뜨고, 가능한 진화가 있으면 적어도 하나의 진화가 포함됩니다.

캐릭터 기본 능력은 이동속도, 최대 체력, 방어, XP 보너스, 주기적 광역 피해, 회수 범위, 자동 회복, 고기 회복량입니다.
무기 기본 능력은 공격력, 사거리, 공격 속도, 연쇄 번개, 화상, 냉기, 처치 회복, 파편 피해입니다.

모든 능력은 2랭크까지 강화할 수 있습니다. 진화는 레시피 재료가 모두 최고 랭크일 때 선택할 수 있습니다. 재료는 한 번만 쓰이고, 기존 효과는 계승됩니다. 1·2·3단계 진화도 2랭크까지 강화합니다. 쉘터와 레벨업 화면에서 보유 능력과 전체 레시피를 확인할 수 있습니다.

| 대상 | 단계 | 결과 | 재료 |
| --- | --- | --- | --- |
| 캐릭터 | 1 | 정찰 방패 | 날랜 발 + 경량 장갑 |
| 캐릭터 | 2 | 밤의 파수꾼 | 정찰 방패 + 고동치는 심장 + 야전 회복 |
| 캐릭터 | 3 | 새벽의 등불 | 밤의 파수꾼 + 폐허의 감각 |
| 캐릭터 | 3 | 도시의 수호자 | 정찰 방패 + 고동치는 심장 + 폐허의 감각 + 구급 행낭 |
| 무기 | 1 | 뇌전 | 연쇄 번개 + 속사 |
| 무기 | 2 | 극야 폭풍 | 뇌전 + 빙하 + 강타 |
| 무기 | 3 | 백야의 낙뢰 | 극야 폭풍 + 포식자의 파편 |
| 무기 | 3 | 사계 종말 | 뇌전 + 용광로 + 빙하 + 포식자의 파편 |

이전 버전에서 엠파이어 스테이트 빌딩을 한 번 이상 클리어했다면, 코인·장비·경험치를 이어받아 자유의 여신상부터 시작합니다.

## 전투 검증

프로젝트 루트에서 Node.js 22로 `node tests/campaign.cjs`를 실행합니다. 보스 등장 시점, 광폭화, 회피 무적, 처치 보상과 세 가지 난수 시드의 전투 시뮬레이션을 검사합니다.

## ImageGen prompts

현재 전투 배경은 `assets/scenes/arena1.png`부터 `arena3.png`까지이며 대응하는 보스는 `assets/mob/boss1.png`부터 `boss3.png`까지입니다. 기존 랜드마크 풍경은 초기 콘셉트 자료로 보관합니다.

내장 ImageGen으로 배경 5장, 스프라이트 3장, 인벤토리 아틀라스 1장을 생성했습니다. 아틀라스는 4열 × 3행의 표준 순서대로 개별 투명 PNG로 분리했습니다.

<details>
<summary>생성에 사용한 전체 프롬프트</summary>

### main-screen

```text
Use case: stylized-concept. Asset type: main title screen background of Survive The Amaconda, landscape 16:9. Cute chibi scavenger wearing an ochre hood, rust-red scarf, dark teal padded coat and brown backpack stands with a lantern in a ruined city street at night. Two gigantic cartoon anacondas hem in the right side, one moss green and one ochre with dark purple bands. Let an illuminated sliver of the shelter appear behind the scavenger. Place the principal characters across the right 60% and use softly layered dark empty skyline and fog in the left 40% for HTML title and controls. Do not render any lettering, UI or extra figures. Show tension through moonlight and scale, no horror gore. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### empire-state-building

```text
Use case: stylized-concept. Asset type: landscape 16:9 stage-select and loading illustration for a top-down survival game. Establishing view from a slightly elevated camera. Keep strong recognizable landmark silhouette and a quiet open approach in the lower foreground, no characters, no snakes, no text. Use only the specified landmark. Stage 1, Empire State Building. Recognizable stepped Art Deco tower with long spire, rising in the upper center beyond an abandoned New York city street with a broken taxi, modest rubble and puddles. Midnight deep cobalt, a handful of amber windows. The street is readable and open across the foreground. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### statue-of-liberty

```text
Use case: stylized-concept. Asset type: landscape 16:9 stage-select and loading illustration for a top-down survival game. Establishing view from a slightly elevated camera. Keep strong recognizable landmark silhouette and a quiet open approach in the lower foreground, no characters, no snakes, no text. Use only the specified landmark. Stage 2, Statue of Liberty. The recognizable mint-patina figure with seven-point crown and raised torch stands on its stone pedestal on Liberty Island, surrounded by dark New York harbor. A slightly broken but open broad promenade in the foreground, submerged railings at the outer edges, fog and distant city lights across the water. Moonlit sea-green with soft gold torch glow. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### big-ben

```text
Use case: stylized-concept. Asset type: landscape 16:9 stage-select and loading illustration for a top-down survival game. Establishing view from a slightly elevated camera. Keep strong recognizable landmark silhouette and a quiet open approach in the lower foreground, no characters, no snakes, no text. Use only the specified landmark. Stage 3, Big Ben in London. Recognizable Elizabeth Tower with luminous round clock faces and Gothic spire, Palace of Westminster silhouette and the River Thames nearby. An open stone approach in foreground with a vacant abandoned red double-decker bus parked to one edge, mist in distance. Rain-wet violet stone and pale amber clock light. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### shelter-day

```text
Use case: stylized-concept. Asset type: landscape 16:9 daylight shelter shop backdrop. Inside a reinforced post-apocalyptic subway maintenance shelter in cute hand-painted 2D game style. Warm hazy daylight from a high grated window, cozy hand-built supply counter and pegboards, weapon rack, crates, bandages and small antidote bottles. Safe and lived-in after a long night. Quiet central foreground and no people, snakes, signs, text, UI, or logos. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### survivor

```text
Use case: stylized-concept. Asset type: in-game single idle gameplay sprite for a top-down 2D survivor game. Square image, clean genuinely transparent background with usable real alpha. One subject only, front three-quarter view seen slightly from above, head oriented toward the bottom-right, full silhouette centered with 10% padding all around. No backdrop, floor, cast shadow, border, sprite sheet, label, or text. Clear at 64 pixels, use simple chunky outlines and few broad colors. One cute adult chibi survivor, whole body standing idle with both short arms relaxed, ochre hood with the face visible, rust-red scarf, dark teal padded coat, small weathered brown backpack, charcoal boots, peach face and dark bead-like eyes. Gear-neutral pose, no held weapon. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### amaconda-normal

```text
Use case: stylized-concept. Asset type: in-game single idle gameplay sprite for a top-down 2D survivor game. Square image, clean genuinely transparent background with usable real alpha. One subject only, front three-quarter view seen slightly from above, head oriented toward the bottom-right, full silhouette centered with 10% padding all around. No backdrop, floor, cast shadow, border, sprite sheet, label, or text. Clear at 64 pixels, use simple chunky outlines and few broad colors. One cute but determined thick-bodied normal fictional anaconda enemy, a rounded S curve with big rounded head, olive green scales and muted jade belly, a few subdued irregular olive oval spots, no stripes, expressive light yellow eyes. Whole tapered tail visible. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### amaconda-striped

```text
Use case: stylized-concept. Asset type: in-game single idle gameplay sprite for a top-down 2D survivor game. Square image, clean genuinely transparent background with usable real alpha. One subject only, front three-quarter view seen slightly from above, head oriented toward the bottom-right, full silhouette centered with 10% padding all around. No backdrop, floor, cast shadow, border, sprite sheet, label, or text. Clear at 64 pixels, use simple chunky outlines and few broad colors. One cute but determined thick-bodied striped fictional anaconda enemy, a rounded S curve with big rounded head, warm ochre-orange scales and muted pale belly, distinctly visible dark plum crossbands from neck down the back, expressive light yellow eyes. Whole tapered tail visible. Original cute 2D hand-painted indie game artwork, confident dark ink contours, rounded readable shapes, simplified layered cel shading and subtle printed-paper texture. A cozy-looking but clearly abandoned snake-overrun dystopia, midnight navy and desaturated teal, selective warm amber and lilac accents. Family-friendly and non-graphic. No watermark, logos or UI chrome.
```

### inventory-atlas

```text
Use case: stylized-concept. Asset type: inventory icon atlas for a cute 2D indie survival game, square image. Exactly 4 columns by 3 rows, equally spaced invisible cells, with one isolated icon centered per cell on true transparent background, no dividers, frames or labels. Generous clear padding so cells never touch. Row 1, left to right: rolled pale snakeskin, one curved ivory fang, one red meat cut with a cream fat edge, one purple venom pouch. Row 2: capped cyan antidote vial with a simple plus mark, a single rugged yellow boot, dark padded blue protective vest, short wooden flute. Row 3: short rounded machete with wrapped grip, heavy spiked club, wooden crossbow, small slingshot. Consistent dark ink outlines, chunky shapes, compact sprite-ready silhouettes. No cast shadows, backdrop, text, extra objects or decorative elements.
```

</details>
