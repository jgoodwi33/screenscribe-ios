# ScreenScribe
On-device screen recording OCR and intelligent data extraction for iPhone.

## Palmon / Apex stats (0.3.0)
Import a portrait screen recording or screenshots, choose **Palmon / Apex stats**, optionally add a capture label, and keep the app open while processing. The default interval is one second; pause on each screen for about two seconds when recording. Each retained screen has its original OCR, source filename and video timestamp, candidate numeric fields, elemental counts when readable, and unassigned numeric lines. Matching OCR is deduplicated only when the downsampled visual frame is also similar; different-looking screens are retained. No automatic inference of missing values or Palmon identities is attempted. All values are reviewable candidates pending layout-specific calibration. For evidence, download sheets of up to four frames before starting another session; frame images stay in memory, capped at approximately 20 MB of encoded data, and are not saved in session history. JSON includes structured fields; Copy for ChatGPT includes raw OCR and readable candidate values. Market Festival and Player statistics profiles remain available.

Run parser checks: `node palmon.test.cjs`.
