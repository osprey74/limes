# Limes（リメス）

[English](README.md)

公式サイト：<https://limes.osprey74.com/>（[English](https://limes.osprey74.com/en/)）

Limes は、走行中の道路の最高速度を公開データから推定し、GPS の走行速度と並べて表示する日本国内向けのドライブサポートアプリ（iOS／Android）です。規制速度があればその速度を、なければ法定速度（2026年9月1日改正後の 60km/h または 30km/h）を表示します。

推定値には必ず信頼度を添えます。実際の最高速度は現地の道路標識・道路標示に従ってください。

> 状況：開発初期（Phase 0：データ検証）

## リポジトリ構成

| パス | 内容 |
| --- | --- |
| `core/` | Rust ワークスペース：`limes-core`（速度判定・マップマッチ・データ更新）、UniFFI バインディング、`limes-cli` |
| `ios/` | iOS アプリ（Swift／SwiftUI） |
| `android/` | Android アプリ（Kotlin／Jetpack Compose） |
| `data-pipeline/` | Python パイプライン：JARTIC・OSM・国土地理院データの取り込み |
| `server/` | 無料期間の記録と、データ更新の定期実行の見張り（Cloudflare Workers＋D1） |
| `site/` | <https://limes.osprey74.com/> で公開するページ（公式サイトの日本語版・英語版、プライバシーポリシー） |
| `web/` | <https://limes.osprey74.com/> の Cloudflare Worker。`site/` と、アプリが読むデータ（`/data/`、R2 から）を返す |
| `docs/` | 設計メモ、データ検証レポート |

## データ出典

- 「交通規制情報」（公益財団法人日本道路交通情報センター）（<https://www.jartic.or.jp/service/opendata/>）を加工して作成
- © OpenStreetMap contributors（ODbL）
- 国土地理院

## ライセンス

ソースコードは [MIT](LICENSE) です。上記の出典に由来するデータは、それぞれの利用条件に従います。
