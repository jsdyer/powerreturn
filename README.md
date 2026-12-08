# Power Return

By Jeffrey Dyer · [Open Power Return](https://coolcode.ca/powerreturn/)

Follow sampled Hydro-Québec estimates as they change. Enter a confirmed return time to see how early or late each forecast was.

<!-- coolcode:guide -->
Pick an outage and compare each saved estimate with a return time you know. A missing marker is inconclusive. The separate calculator handles any utility and explicit time-zone offsets.
<!-- /coolcode:guide -->

## Coverage and privacy

Hourly checks sample Hydro-Québec outage estimates. You supply the actual return time locally. The page links to original publishers and explains the limitations beside the results. Data entered in the controls is handled in the browser. Only non-sensitive, shareable selections use URL fragments. Following an external link contacts its publisher. The standard CoolCode aggregate counter receives the tool ID.

## Expand or customize

Edit web/config.json for retention, list size and the feed location. Keep the matching rule and source licence with any exports. Rebuild the reviewed nearby-place file with python3 scripts/places.py from the GeoNames Canada dump, and revise the credit date. The history stores only forecast transitions. If the upstream format changes, update the parser and fixtures before restarting collection. The CC BY-NC restriction applies to outage observations wherever reused.

## Check and publish

Use Python 3.12 and Node 24. From the repository root, run the following commands.

```sh
python3 -m pip install -r scripts/requirements.txt
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Preview at http://localhost:8000/. The build uses the checked-in edition offline. Push tested changes to main using the CoolCode noreply identity. GitHub Pages uses Actions. Pull requests test without publishing. Run the Pages workflow manually to republish. A failed check leaves the previous deployment available.

The Pages workflow refreshes on main pushes, manual runs and UTC cron `43 * * * *`. Run `python3 scripts/collect.py` before building to refresh locally. The separate schedule guard and CoolCode watchdog cover pages.yml. Update their registrations and the hub documentation if the schedule or paths change. Inspect data/status.json for the actual check time.
The workflow commits validated history with the GitHub Actions bot identity before deploying. Pull main before editing.

When at least two timed estimates are usable, bars show predicted duration from the reported start. The first and last timed forecasts give the net shift. Use Data Drawer for sampled totals.
