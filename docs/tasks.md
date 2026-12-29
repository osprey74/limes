# タスク

これから対応すること。済んだものは消し、経緯を残したいものは該当の文書（`ios/README.md` など）へ移す。

## iOS：iPhone Duo の表示の調整（2026-11-17 記録、対応は 2026-11-18 以降）

2026-11-17 に縦帯（時計・電池の表示がある帯）まで表示を広げた（`ios/Limes/UI/SideBand.swift`、コミット `db711c4`・`d2169dc`）。そのあと画面を見て出た指摘3つ（内側・縦向きの分割線の位置、外側・縦向きの分割線、外側・横向きの縦帯）は 2026-11-18 に直した（`ios/README.md` の「iPhone Duo」）。残っているのは確認と撮り直し。

### 直したあと

- 外側の修正（2026-11-18）で残っている確認：
  - 横向きで縦帯が左に来る向きのカメラの位置（上の角としている）。スクリーンショットにカメラは写らず、Device Hub の端末の絵は左右どちらの向きでも同じなので、Device Hub で端末を回すか実機で見る
  - 内側の画面（横）と通常の iPhone で表示が変わっていないこと。内側・縦向きは走行画面だけ確かめた（分割線は 2853 px のうち 1427〜1429 px）
  - 半開きの姿勢。折り目の位置は `GeometryProxy.reservedRegions(kind: .division, …)` で取れる（iOS 27.1 以降。`Rindo-iOS` の `FoldLayout.swift` に例がある）
- 内側（横・縦）、通常の iPhone で各画面を撮って確かめる。開閉はコマンドからはできないので、シミュレーター（Device Hub）での操作が要る。回転はデバッグビルドの起動引数 `-debug_orientation left`（`right`・`portrait`）でできる
- 表示が変わった画面は `screenshots/ios/duo/` を撮り直す（有料プランは Xcode から実行して価格を出す）
- `ios/README.md` の「iPhone Duo」を合わせて直す

## ストアでの名前を「Limes - 最高速度メーター」に改める（2026-11-19決定）

「Limes」という名前のアプリがストアに多く、検索で見つけにくいため。値は `docs/app-store-listing.md` と `docs/play-store-listing.md` の 1。ホーム画面の表示名は両方とも「Limes」のまま。

- iOS：次のバージョンを審査に出すとき、App Store Connect で名前を「Limes - 最高速度メーター」、サブタイトルを「規制速度・法定速度をGPS速度と並べて」に変える（名前は新しいバージョンの提出時にしか変えられない）

## Android：Google Play の審査と公開後の作業（2026-12-29 更新）

2026-12-29 に製品版 1.0.0（versionCode 2、日本のみ）を審査に送った。「管理対象の公開」はオフなので、審査を通ると自動で公開される。経緯と入れた内容は `docs/play-store-listing.md`。

- 審査の結果を確かめる。差し戻されたら、理由を `docs/play-store-listing.md` に残して対応する
- 有料プラン画面のスクリーンショット（`screenshots/android/05-subscribe.png`）が「ストアの掲載情報」の4枚目に入っているかを確かめ、なければ足す
- 公開されたら、`site/index.html` の「Android 準備中」「Google Play 準備中」と、英語版 `site/en/index.html` の同じ箇所を直し、手順どおりにいかなかった点があれば `docs/play-store-listing.md` に残す
