# Limes

[日本語](README.ja.md)

Official site: <https://limes.osprey74.com/en/> ([日本語](https://limes.osprey74.com/))

Limes is a driving companion app for Japan (iOS / Android) that estimates the maximum speed of the road you are driving on — the posted limit where one exists, otherwise the statutory limit (60 or 30 km/h after the 2026-09-01 amendment) — from public data, and shows it next to your GPS speed.

Estimates always come with a confidence level. Actual road signs and markings take precedence.

> Status: early development (Phase 0 — data validation).

## Repository layout

| Path | Contents |
| --- | --- |
| `core/` | Rust workspace: `limes-core` (speed decision, map matching, data updates), UniFFI bindings, `limes-cli` |
| `ios/` | iOS app (Swift / SwiftUI) |
| `android/` | Android app (Kotlin / Jetpack Compose) |
| `data-pipeline/` | Python pipeline: JARTIC / OSM / GSI data ingestion |
| `server/` | Free-trial ledger and a daily watch on the data release (Cloudflare Workers + D1) |
| `site/` | Pages published at <https://limes.osprey74.com/> (official site in Japanese and English, privacy policy) |
| `web/` | Cloudflare Worker for <https://limes.osprey74.com/>: serves `site/` and the data the apps read (`/data/`, from R2) |
| `docs/` | Design notes and data validation reports |

## Data sources

- Traffic regulation data: 「交通規制情報」（公益財団法人日本道路交通情報センター）（<https://www.jartic.or.jp/service/opendata/>）, processed by this project
- © OpenStreetMap contributors (ODbL)
- Geospatial Information Authority of Japan (国土地理院)

## License

Source code: [MIT](LICENSE). Data derived from the sources above is subject to their own terms.
