# Capture release qualification — 22 December 2026

Candidate: isolated `release/capture-0.6.1`, base `ff88760`. Includes the shared
shell/Guide migration required by this consumer. Unrelated dirty spacecraft,
catalog, observer and playback-speed features are excluded; scientific algorithms,
ephemeris and saved-state schema are unchanged.

- `npm run check`: zero errors/warnings. `npm test`: 180/180 pass.
- `npm run build`: production build passed. Existing bundle/Zod annotation
  warnings remain. All 42 installed shell files match the qualified archive.
- [Consumer report](consumer-report.json): 9/9 GD/Solar checks pass, zero browser
  errors, including real Solar PNG/live MP4, previews, scene identity across rename
  and distinct same-name configurations, manual-seek rejection and complete
  scientific/display-state preservation.
- [Final camera report](camera-report.json): selected-view orbit/pan/zoom/resume
  decoded deltas 8.250/4.288/3.242/8.090; moving the other view gives zero delta.
  Output is 640×360, state preserved and source-removal cleanup passed.
- Independent source/evidence review: no remaining blockers. An initial camera
  fixture falsely reported zero pan change; retained movies contained movement.
  Decoder now waits for `requestVideoFrameCallback` after seeking. Gestures and
  thresholds are unchanged. Two diagnostic reruns and the final combined run pass.
  Corrected portable fixtures are retained in the GD capture release under
  `validation/recording/`; original reports/media remain in
  `C:/dev/artifacts/capture-rollout-20261222/build/`.
- Shell archive SHA-256:
  `2dbd979f31cd0e2577b1639f328bbd4e74ca9e363223f90a4bac6511880f2685`.

The existing managed local service returned ECONNREFUSED, so no managed activation
was claimed. This is separate production qualification. Vercel's saved login is
expired; authenticated deployment remains pending. Live MCP pairing was not
repeated; shared adapter authorization and bounded-response qualification is reused.
