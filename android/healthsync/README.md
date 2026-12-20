# NutriSync Health Sync (Android)

The Google Fit REST API is being shut down in 2026, so the backend can no longer pull
steps from Google. This small app runs on your phone, reads your data from
**Health Connect** (where the Google Fit app shares it), and sends it to the backend's
`POST /api/fitness/ingest`. The web app then shows it as before.

## What it sends
For each day: steps, total calories burned, distance, running minutes, exercise
minutes, heart rate (avg/max/min), last night's sleep and weight. A data type you
don't allow is skipped; the rest still syncs.

It syncs the last 3 days every hour in the background (if you allow background
reading), and whenever you tap **Sync today now**. **Send last 14 days** fills in history.

## Build and install
1. Install [Android Studio](https://developer.android.com/studio).
2. Open the folder `android/healthsync` in Android Studio and let it finish syncing.
3. On the phone: Settings → About phone → tap **Build number** 7 times, then
   Settings → Developer options → turn on **USB debugging**.
4. Plug the phone in by USB, pick it in the device list at the top, and press **Run ▶**.

## Set up on the phone
1. Make sure the Google Fit app shares with Health Connect
   (Google Fit → Profile → Settings → Sync Fit with Health Connect).
2. Open **NutriSync Health Sync**.
3. **Backend URL:** the address of your backend (the same one the web app calls),
   without `/api` on the end.
4. **Access key:** the `ACCESS_KEY` set on your server. Leave it empty if there is none.
5. Tap **Save**, then **Allow Health Connect access** and allow everything,
   including *Access data in the background*.
6. Tap **Sync today now**. The screen shows `Synced 3 days at …` when it worked.
7. Tap **Send last 14 days** once to fill in history.

## How the backend uses it
Days sent by the phone are saved with `source = 'health_connect'`. For those days the
backend no longer calls the Google Fit API; `/api/fitness/today` and
`/api/fitness/history` serve the phone's numbers.
