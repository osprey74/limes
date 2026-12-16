# タスク

これから対応すること。済んだものは消し、経緯を残したいものは該当の文書（`ios/README.md` など）へ移す。

## 配信サーバーの移転（2026-12-16 記録）

アプリが読むデータとサイト（`https://limes.osprey74.com/`）を置くサーバーを、お名前.com のレンタルサーバーから XServer へ移す。時期と手順は未定。いまの構成は `docs/data-hosting.md`。

### 移転の前（いまのサーバーに接続できるようになったら）

- `data-release` を `mirror_only` で手動実行し、R2 の内容をサーバーへ写す
- `https://limes.osprey74.com/data/manifest.json` が R2 のものと一致することを確かめ、Issue #4 を閉じる

### 移転

- 配信URLは `https://limes.osprey74.com/data/` のまま変えない（変えなければアプリの再リリースは要らない）
- XServer に `limes.osprey74.com` を作り、SSL を設定し、Limes 専用の FTP アカウントを作る。`osprey74.com` のネームサーバーと DNS をどうするかを先に決める（お名前.com の無料 SSL が指定ネームサーバーを条件にしていたため移していない。`docs/data-hosting.md`）
- `.github/workflows/data-release.yml` と `site.yml` の `FTP_HOST`、シークレット `MIRROR_FTP_USER`・`MIRROR_FTP_PASSWORD`、変数 `MIRROR_FTP_DIR` を新しいサーバーに合わせる。FTPS の接続先の名前は、新しいサーバーの証明書の名義に合わせる
- `publish/htaccess` が XServer でそのまま働くかを確かめる（`Content-Type` など）
- `mirror_only` と `site` を実行し、`manifest.json`・県別データ・`/privacy/` が公開されていることを確かめる。`certificate` ジョブが新しい証明書を読めることも確かめる
- `docs/data-hosting.md`、`CLAUDE.md` の「配信URL」の項と構成表、`README.md`・`README.ja.md` の該当箇所を直す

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

## Android：Google Play への登録（2026-11-18 着手）

入れる文面・申告の回答・手順は `docs/play-store-listing.md`。バージョン 1.0.0（versionCode 2）への変更、アプリ内のプライバシーポリシーへのリンク、ストア用のアイコンとフィーチャー グラフィック（`screenshots/android/`）は用意した。

- 有料プラン画面のスクリーンショット（`screenshots/android/05-subscribe.png`、2026-11-19 に実機で撮影）を、Play Console の「ストアの掲載情報」で4枚目に足す
- 製品版の前にクローズド テストが要る（2026-11-18、ダッシュボードで確認。12人以上が14日以上オプトインし続けたあと「本番環境へのアクセスを申請」）。テスターはこれまでのアプリと同じく Testers Community（<https://www.testerscommunity.com/>）で集める。クローズド テストのトラックはテスターが世界中にいるため国を「すべて」にし（製品版は日本のみのまま）、テスター欄にサービスの Google グループを入れ、内部テストの App Bundle（1.0.0、versionCode 2）を出す。審査を通ったらオプトインのリンクをサービスに提出する（テスト期間は16日）。2026-11-18 にクローズド テストを公開し、審査を通った
- 2026-11-19 に Testers Community へ提出した（Starter、15人。オプトインのリンクは `https://play.google.com/apps/testing/com.osprey74.limes`）。16日後の 2026-12-05 ごろから「本番環境へのアクセスを申請」できる見込み。申請の前に、Play Console のダッシュボードで「12人以上が14日以上」の条件を満たしているかを確かめる
- 内部テストに 1.0.0 をアップロードした（2026-11-18）。Play ストアから入れたアプリで確かめる（エミュレーターは Google アカウントのログインが切れていて、まだ入れていない）
- ストアの掲載情報とアプリのコンテンツの申告は入れた（2026-11-18）。製品版へのアクセスが承認されたら、国 / 地域（日本のみ）を選んで製品版を審査へ出す
- 登録が済んだら、手順どおりにいかなかった点を `docs/play-store-listing.md` に残し、`site/index.html` の「Google Play 準備中」を直す
