# CatchCast – web prototype

-'https://inesxsd.github.io/CatchCast/'

Price radar for Mediterranean fish buyers: weekly price ranges and spike alerts for 12 species,
built on EUMOFA weekly first-sale (auction) data, Spanish Mediterranean ports.

**Prototype.** All forecasts and prices come from the CatchCast back-test (target weeks 2025-W1 to 2026-W41,
weeks never used to build the model). Nothing here is live.

- `index.html`, `styles.css`, `app.js` – the website (no server code, no tracking)
- `data/catchcast_data.json` – exported by `script7_export_app_data.py` from `script3_model.py`'s `predictions_coast.csv`

Data: EUMOFA – European Commission (DG MARE), weekly first sales, downloaded 3 November 2026.
Team Omega · IUM innovActIon Challenge – AI for Financial Data Analysis (Part 3).
