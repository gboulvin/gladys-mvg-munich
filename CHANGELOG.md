# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-10

### Added

- First version of the MVG (Munich) integration: one device per configured station (minutes to the next departure, its delay, next line and destination), read from the public MVG API.
- Scene triggers `departure_delayed` and `departure_cancelled`, scene action `get_next_departure`, and the `next_departures` dashboard widget.
- Configuration test action, `de` and `es` texts, user documentation in four languages and a dedicated cover.

### Removed

- The demo devices, scene entries, widget and weather provider of the template.

[Unreleased]: https://github.com/gboulvin/gladys-mvg-munich/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-mvg-munich/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-mvg-munich/releases/tag/v1.1.0
