# CLAUDE.md

Limes（リメス）：走行中の道路の最高速度（規制速度または法定速度）を公開データから推定し、GPS速度と並べて表示する日本国内向けアプリ（iOS／Android同時リリース）。

## 構成（モノレポ）

| パス | 内容 | 状態 |
| --- | --- | --- |
| `core/` | Rustワークスペース。`limes-core`（判定・マップマッチ・DB読込・更新管理）、`limes-ffi`（UniFFI）、`limes-cli`（パイプライン用判定） | Phase 1（判定・条件評価・DB・マップマッチ・UniFFI・更新管理まで） |
| `ios/` | Swift / SwiftUI、StoreKit 2 | 走行・設定・ダウンロード・有料プラン画面、データ更新（起動時・前面に戻ったとき・バックグラウンドの処理タスク）、無料期間と期間終了時の制限、課金（StoreKit 2：`com.osprey74.limes.premium.monthly`・`.yearly`。Xcode の StoreKit テスト用に `ios/Limes.storekit`）、アイコン・起動画面まで。Android版の動作は `docs/ios-handoff.md` にまとめてある。Android版で直す項目は `docs/android-handoff.md` |
| `android/` | Kotlin / Jetpack Compose、Play Billing | 走行・設定・ダウンロード画面、データ更新、アイコン・起動画面、無料期間と Play Billing（定期購入 `premium`：`monthly`・`yearly`）まで |
| `server/` | Cloudflare Workers＋D1。無料期間の開始日の記録（`POST /v1/trial`）と、データ更新の定期実行の見張り（1日1回、止まっていたら Issue を立てる） | limes-trial.osprey74.workers.dev にデプロイ済み |
| `web/` | Cloudflare Worker。`https://limes.osprey74.com/` で `site/` のページと、アプリが読むデータ（`/data/`、R2 の `limes-map-data` から）を返す。`.github/workflows/site.yml` がデプロイする | 2026-12-22 からリポジトリで管理 |
| `data-pipeline/` | Python（uv）。JARTIC取得・集計、のちにOSM・国土地理院データ結合 | Phase 0 |
| `docs/phase0/` | データ検証レポートと所見 | — |

## 設計上の決定（要点）

- 判定ロジックはRustの `limes-core` に一元化し、アプリ（UniFFI経由）とパイプライン（`limes-cli`）の両方から使う。Swift／Kotlin／Pythonで判定を再実装しない
- 判定は上から順に評価：規制速度 → 高速自動車国道 → 自動車専用道路 → 中央分離帯 → 中央線・車両通行帯の証拠 → 農道等 → 生活道路(30) → 不明。速度と信頼度（high/mid/low）を必ずセットで出す。実装は `core/limes-core/src/decide.rs`、期待値は `core/limes-core/tests/golden/decide.json`
- 高速自動車国道は本線車道・加減速車線のみ100（施行令第27条）。ランプ（OSM `motorway_link`）は60（第11条第1号イ）
- JARTICの規制条件は対象ブロック（NO.41-85）と除外ブロック（NO.86-130）の両方を評価する（`conditions.rs`）
- 信頼度lowで60を表示しない。道路幅員だけを根拠に60と判定しない（幅員区分では中央線の有無を予測できない。`docs/phase0/findings.md` 6.3）
- 中央線の証拠として、地理院航空写真からの自動検出を使う（60・mid）。証拠のない一般道路は安全側に倒して30（low）
- OSM `highway=track`（未舗装の農道・林道が中心）はデータベースから除外する（2026-11-09決定）。その上を走ると照合先がなく「不明」になる
- 判定不能時は数値を出さず「不明」
- 日曜・祝日の規制に使う祝日は `limes-core` の `holiday.rs` で計算する（2000年以降。内閣府「国民の祝日」CSVと `tests/golden/holidays.txt` で照合）。R2配信やアプリ側の表は使わない（2026-11-09決定）
- 検証ゲート（`data-pipeline/limes_pipeline/gate.py`）の前回比閾値は±10%で運用を始め、数か月分の実際の変動を見て調整する（2026-11-09決定）
- 速度超過の警告・表示は実装しない
- カメラによる標識認識は搭載しない。LED可変標識は撮影で欠けやすく、天候による規制が出る悪天候時は前方を撮れないため（2026-11-10、実走テストを受けて決定）。高速道路の可変速度についての注意書きも出さない（運転者には自明）
- 規制の割り当て：JARTICの規制1件は1本の道路のもの。線全体に最もよく沿う道路だけに付け、並行する道路（高架下の一般道など）には付けない（`evidence.py` の `parallel_roads`・`closer_road`。札幌新道で札樽道の80が付いた不具合、2026-11-10）
- アイコンはメーター（画面デザインの案C、2026-11-10確定）。OSの起動画面はアイコンと背景色だけにし（Android 12以降は文字を置けない、iOSのHIGも文字を避けるよう求める）、アプリ名と「道路状況や実際の交通規制にあわせ、安全運転を心がけましょう」は起動のたびにアプリ自身の画面で約1.5秒出す。タップで飛ばせる
- 速度マップ（地図に速度線を重ねる画面）は搭載しない。利用頻度が高くないと判断（2026-11-09決定）。アプリは地図なしで、走行画面・設定画面で構成する
- 保持データは県単位・地方単位でダウンロードと削除ができる。既定は「Wi-Fi接続時のみ」。設定画面に合計容量と地方ごとの容量を横棒グラフで表示する。地方ごとのまとめて削除は、その地方に2県以上保持しているときだけ表示する（2026-11-09決定）
- 無料体験（2週間）が終わったら、最高速度の判定・データのダウンロードと保持を止め、GPSの「現在の速度」だけを表示する。保持データはサブスクリプションが本当に終わってから（Google Playの猶予期間・アカウント保留の間は消さない）自動削除し、削除したことを画面で一度知らせる。起動後の時間制限（例：10分で課金画面へ切り替え）は、走行中に画面操作を促すため採らない（2026-11-11決定）
- 無料期間はストアの無料体験ではなく、アプリ側で最初のデータダウンロードから14日間。開始日は `server/`（Workers＋D1）に、再インストールでも変わらないID（Android `ANDROID_ID`、iOS キーチェーンのID）のSHA-256で記録し、再インストールしても延びないようにする。件数はCloudflareの管理画面（D1コンソール）で見る（2026-11-11決定）
- 優待：アプリ独自のクーポンで有料機能を解放することはApp Store審査ガイドライン3.1.1で禁止。使うならApple Offer Codes／Google Playプロモーションコード（期間限定の割引・無料）。特定の人への無料提供は見送り（2026-11-09決定）
- データは毎日 `opendata.json` で更新を検知し、自動ビルド → 検証ゲート → R2に保存 → アプリ起動時に差分取得（R2 の内容を `web/` の Worker がそのまま配る）
- 配信URL：アプリが読むデータは `https://limes.osprey74.com/data/`。URL は2026-11-15に決め、Android版・iOS版とも2026-11-16に切り替え済み（アプリは配信URLを設定値で持つ）。配信元は、2026-12 に osprey74.com をお名前.comから Cloudflare へ移したのに合わせて、お名前.comのレンタルサーバーから Cloudflare Workers（`web/`）に変えた。Worker が R2（`limes-map-data`）から返すので、写す処理（`mirror`）はなくした（2026-12-22）。URL は変わっていないので、アプリの再リリースは要らない。無料期間の記録は `limes-trial.osprey74.workers.dev` のまま。理由・確かめたこと・残っている作業は `docs/data-hosting.md`
- 速度マップを搭載しないため、速度線タイル（PMTiles）は作らない。2026-11-09に一度作ったが同日に取り止め（コードはgit履歴 db24e79 にある）

## データの注意点（Phase 0で判明）

- JARTIC CSVはcp932、170項目。列番号は仕様書の項目NO（1始まり）で `limes_pipeline/jartic.py` の `Col` に定義
- JARTICの中央線(15)は全国的にほぼ空（22都道府県で0件）。路線名は全国0%、道路種別コードは6府県のみ。高速判別・道路名はOSMに頼る。詳細は `docs/phase0/findings.md`
- はみ出し禁止(17)の両側標示は中央線を兼ねる（警察庁「交通規制基準」第10 留意事項1）。片側・両側コード(136)が3または空欄の17は判定段5の証拠（high）とする。2・1は単独では使わない
- 対象車両が「その他」のみで規制条件(131)が空欄の規制（長野・岡山に多い）は全車両に適用する（`jartic.has_unclear_vehicle`）
- 「通年」「終日」「全車両」の書き方は都道府県ごとに異なる（0埋め、`0101`-`1231`、`0`-`0`、仕様外の曜日コード`9`）。判定は `jartic.py` の関数を使う
- 「K_2.1注」（29都道府県、CSVには記録されず一覧PDFのみに記載）はユニークキーに継続性がないため、差分ではなく毎月全件再生成
- 生データ（`data-pipeline/data/`、`*.csv`、`*.zip`）はコミットしない

## 出典表記（必須）

JARTIC由来のデータ・レポートには「出典：『交通規制情報』（公益財団法人日本道路交通情報センター）（<https://www.jartic.or.jp/service/opendata/>）を加工して作成」を入れる。OSMはODbL帰属表示、国土地理院は出典明記。

## コマンド

```sh
cd core
cargo test
cargo run -p limes-cli -- golden
```

```sh
cd data-pipeline
uv sync
uv run pytest
uv run python scripts/fetch_jartic.py hokkaido --out-dir data/raw
uv run python scripts/inspect_jartic.py data/raw/typeD_hokkaido.csv --meta data/raw/typeD_hokkaido.meta.json --out ../docs/phase0/jartic-hokkaido-202609.md
```

```sh
cd ios
scripts/build-core.sh   # Rustコアのxcframeworkと Swift バインディング。Xcodeで開く前と core/ を変えたあとに実行
open Limes.xcodeproj
```

## 規約

- これから対応することは `docs/tasks.md` に書く。作業を始める前に読む
- リポジトリ直下の `Limes — 法定速度推定アプリ Claude Code向けハンドオフ.md` は非公開の計画書（収益モデル・費用試算を含む）。gitignore 済みで、コミットしない。参照はしてよいが、その内容を公開ファイルへ転記しない
- ドキュメントは英日2言語（`README.md` / `README.ja.md`）。片方を更新したらもう片方も更新する
- コミットメッセージは英語、Conventional Commits 形式
