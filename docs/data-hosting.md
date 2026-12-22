# データ配信の構成

アプリが読むデータをどこから配るか。決めたこと、確かめたこと、進み具合、残っている作業をまとめる。

作成：2026-11-15。2026-12-22 に配信元をお名前.com のレンタルサーバーから Cloudflare Workers へ移した（1・2 と 4 の表は移したあとの構成。3 の後半と 5 の前半は移す前の記録）

## 1. 決めたこと

いまの構成（2026-12-22）：

- アプリが読む `manifest.json` と県別データは、Cloudflare Workers の `limes-site`（リポジトリの `web/`）が R2 の `limes-map-data` から返す。URL は `https://limes.osprey74.com/data/` のまま
- 同じ Worker が、`site/` のページ（公式サイト、プライバシーポリシー）も返す
- R2 は自動処理の保存場所を兼ねる（前回の状態 `state.json`、検証の基準値 `stats/`、JARTIC の元 ZIP `archive/jartic/`、県別データ）。Worker が返すのは `manifest.json` と `<名前>.sqlite.zst` だけで、ほかは外から取れない
- 無料期間の記録（Workers＋D1）は `limes-trial.osprey74.workers.dev` のまま使う

経緯：

- 2026-11-15：お名前.com のレンタルサーバー（RS プラン）から配ると決めた。R2 の `r2.dev` は「レート制限があり、開発目的でのみ使う」とされ、R2 に独自ドメインを付けるには `osprey74.com` を Cloudflare のゾーンにする必要があった。ネームサーバーを Cloudflare に移すと、お名前.com レンタルサーバーの無料 SSL の条件（指定ネームサーバー）から外れるため、移さなかった。`osprey74.app` は、Cloudflare 管理ではメールの送信ができないため取らなかった
- 2026-12-16：レンタルサーバーの契約をお名前.com から移すことになり、XServer へ移す計画を立てた
- 2026-12：`osprey74.com` を Cloudflare に移し、各サイトを Cloudflare Workers に載せた。上の制約がなくなったので、データも Worker から R2 を直接返す形にし、XServer へは移さなかった。R2 の内容を写す `mirror` ジョブと `data-pipeline/publish/htaccess` はなくした（2026-12-22）

## 2. データの流れ

毎日の自動処理（`.github/workflows/data-release.yml`）：

1. GitHub Actions が JARTIC と OpenStreetMap のデータを取得し、ビルドと検証を行う
2. 結果を R2 に保存する（県別データが先、`manifest.json` と `state.json` が後）。古い世代を消す
3. R2 に置いた時点で、`https://limes.osprey74.com/data/` から取れる（Worker が R2 を読んで返す。`manifest.json` は `Cache-Control: no-cache`）

アプリ：

- 起動時などに `manifest.json` を取りに行き、変わっていれば県別データを取得する（HTTPS）
- 最初のデータダウンロードのときに、端末 ID のハッシュを Workers へ送り、無料期間の終了日を受け取る

## 3. 確かめたこと

Cloudflare Workers（2026-12-22）：

- `manifest.json` は `application/json`・`no-cache`、県別データは `application/zstd`・`Accept-Ranges: bytes` で返る。途中からの取得（Range）は 206 で返る
- `manifest.json` と `<名前>.sqlite.zst` 以外の `/data/` は 404

お名前.com のサーバー（2026-11-15、移す前の記録）：

- `.sqlite.zst` は `application/zstd` として、変換されずに返る。取得したファイルの SHA-256 が `manifest.json` の値と一致した（北海道・東京・沖縄）
- 途中からの取得（Range）に対応している
- Android（`Dalvik/…`）と iOS（`CFNetwork/…`）の既定の User-Agent で取得できる
- 手前の nginx が応答を一時的に保存する。何も指定しないと、`manifest.json` を差し替えた直後は古い内容が返る（差し替えの13秒後に古い内容を確認。約80秒以内に新しい内容へ変わった。正確な保持時間は未計測）
- `data-pipeline/publish/htaccess` で `manifest.json` に `Cache-Control: no-cache` を付けると、差し替えた直後から新しい内容が返る
- その代わり、`no-cache` を付けた状態では、ETag が同じでも 304 ではなく 200 で全文が返る。1回あたり約3.5 KB（gzip 時）。アプリは 200 でも 304 でも同じように動く（`android/…/data/DataServer.kt`）
- `.htaccess` は外から読めない（404）。フォルダの一覧も見えない（403）
- サブドメインの作成から約3分で DNS に登録され、無料 SSL は申し込みから数分で有効になった。証明書は AlphaSSL、有効期間は199日（2027-06-02 まで）。期限の30日前から自動更新される

Workers（`workers.dev`）：

- ブラウザ整合性チェックは働いている（`Python-urllib` の User-Agent は 403、エラー 1010）
- Android と iOS の既定の User-Agent、User-Agent なしは、Workers まで届いた

アプリ（Android のコードで確認。iOS は未確認）：

- データの取得に失敗したら、あとで再試行する（`UpdateWorker.kt`）
- 無料期間の記録に失敗したら、その時点から数え、あとで照合する（`Access.kt`）
- 取得したデータは、大きさと SHA-256 を検証してから切り替える

## 4. 設定

| 場所 | 項目 | 内容 |
| --- | --- | --- |
| Cloudflare | Worker `limes-site` | `web/wrangler.jsonc`。独自ドメイン `limes.osprey74.com`、R2 の binding `DATA`（`limes-map-data`）、ページは `site/` |
| GitHub | シークレット `CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID` | `site.yml` が Worker をデプロイするのに使う |
| GitHub | シークレット `R2_ACCOUNT_ID`・`R2_ACCESS_KEY_ID`・`R2_SECRET_ACCESS_KEY`、変数 `R2_BUCKET` | `data-release` が R2 に書くのに使う |

移す前は、お名前.com のサブドメインと Limes 専用の FTP アカウント、シークレット `MIRROR_FTP_USER`・`MIRROR_FTP_PASSWORD`、変数 `MIRROR_FTP_DIR` を使っていた（2026-12-22 に使うのをやめた）。

## 5. 進み具合

- [x] `limes.osprey74.com` の作成、SSL の設定、専用 FTP アカウントの作成（2026-11-15）
- [x] `mirror` の追加（コミット `fa8696a`。2026-12-22 になくした）
- [x] 最初の全県コピー（2026-11-15 21:10〜21:17、約7分）。`data` フォルダに県別データ94件（47県 × 2世代、約1.39 GB）、`manifest.json`、`.htaccess`
- [x] 公開 URL の `manifest.json` が R2 と一致することを確認

- [x] Android 版の配信 URL を `https://limes.osprey74.com/data/` に変更（2026-11-16。`android/app/build.gradle.kts` の `DATA_BASE_URL`）
- [x] データの取得先の名前の書き換え（2026-11-16）。`docs/release-prep.md`（1 の表、2、3）と `site/privacy/index.html`（5. 外部サービスとの通信）を、お名前.com のレンタルサーバー（運営：GMOインターネット株式会社）に直した。事実に合わせるだけの修正で、ストアの申告の内容は変えていない（2026-11-15決定。県名入りのファイル名の取得要求は、申告を変えるほどの情報ではないと判断。サーバーのアクセス記録の有無も調べない）
- [x] データの取得先の名前の書き換え（2026-12-22）。`docs/release-prep.md` と `site/privacy/index.html` を Cloudflare（Cloudflare, Inc.）に直した。2026-11-16 と同じく、事実に合わせるだけの修正で、ストアの申告の内容は変えていない
- [x] 配信元を Cloudflare Workers（`web/`）へ移し、`mirror` をなくした（2026-12-22）。ページと `/data/` の応答（状態・`Content-Type`・`Cache-Control`・Range）が移す前と同じであることを確かめた
- [x] iOS 版の配信 URL を `https://limes.osprey74.com/data/` に変更（2026-11-16。`ios/Limes/Config.swift` の `dataBaseURL`）。シミュレーターで起動し、アプリが取得した `manifest.json` が公開 URL のものと一致することを確かめた。関東7県（茨城・栃木・群馬・埼玉・千葉・東京・神奈川）をアプリからダウンロードし、展開後の大きさが `manifest.json` の値と一致することも確かめた

## 6. 残っている作業

1. （済み。5 を参照）
2. （済み。5 を参照）
3. （済み。2026-11-16）R2 の `r2.dev` での公開を止めた。`r2.dev` の URL は `manifest.json`・`state.json`・県別データとも 401 を返し、`https://limes.osprey74.com/data/manifest.json` は 200 のままであることを確かめた。バケットの中身は外から取れなくなった
4. ストアにプライバシーポリシーの URL `https://limes.osprey74.com/privacy/` を登録する。ページは 2026-11-16 に公開した（リポジトリの `site/privacy/index.html` と一致、`text/html; charset=UTF-8`）。置き方は自動：`site/` か `web/` を変えたコミットが `main` に入ると、`.github/workflows/site.yml` が Worker をデプロイし、公開されたページがリポジトリの内容と一致することを確かめる（2026-11-16 は FTP でアップロードする形で始め、2026-12-22 に Cloudflare Workers へのデプロイに改めた）
5. 定期実行が止まることへの備え。公開リポジトリでは、60日間リポジトリに動きがないと、定期実行が自動で無効になる（GitHub の仕様）。止まらないようにする細工（空コミット、API での有効化）はしない。GitHub の外から見張って気づき、手で再開する（2026-11-16決定）：`server/` の Workers が1日1回（12:00 JST）、`data-release` の状態と最後の定期実行の日時を見て、有効でないか3日以上動いていなければ、リポジトリに Issue を立てる（`server/src/watch.ts`）。再開は Actions の画面の「Enable workflow」か `gh workflow enable data-release.yml`。2026-11-16 にトークン（`osprey74/limes` のみ、Issues の読み書きと Actions の読み取り、期限なし）を登録してデプロイした。Cloudflare 上で定期処理を一度手動で動かし、GitHub と配信先を読んで「問題なし」と判定することを確かめた。実際に Issue が立つところは試していない（`server/README.md`）
6. （済み。2026-11-16、手動実行で `certificate` ジョブが期限 2027-06-02 を読めることを確かめた。Issue が立つところは試していない）証明書の期限切れに気づく仕組み。切れる前に気づく仕組み（2026-11-16）：`data-release` の `certificate` ジョブが毎日（新しい規制情報がない日も）証明書の期限を読み、残りが21日を切ると Issue を立てる。2026-12-22 から証明書は Cloudflare が自動で更新する。21日を切っていれば更新が進んでいない（Issue の文面も Cloudflare の確認先に直した）。期限を読めなかった日はジョブが失敗する。切れたあとは、5 の見張りが `manifest.json` を HTTPS で取れないことでも気づける
7. （済み。2026-11-16）アプリから独自の User-Agent を送る。`workers.dev` のチェックの対象が将来変わることへの備え。値は `Limes/<アプリの版> (Android)`・`Limes/<アプリの版> (iOS)` で、端末の機種や OS の版は入れない（`android/…/UserAgent.kt`、`ios/Limes/Config.swift` の `userAgent`）。データの取得と無料期間の記録の両方に付ける。この値でお名前.com のサーバーから取得でき、Workers まで届くことを確かめた。iOS 版は Xcode でビルドでき、この値で `manifest.json` を取得できた（2026-11-16、シミュレーター）。無料期間の記録も、アプリが覚えている終了日を消して起動し直すと、Workers から同じ終了日を受け取り直した（同日、シミュレーター）。実機ではまだ確かめていない

## 7. 未確認のこと

- iOS 版の、取得に失敗したときの動き
- `ETag` が同じでも 200 が返る原因（nginx の仕組みによると見ているが、特定していない）
