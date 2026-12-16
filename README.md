# Forza

[Español](README.es.md)

![Forza home screen with three routines and a sample weekly summary](docs/forza.png)

Forza is an offline strength training journal for Linux, macOS, Android, iPhone, iPad and the web. Log dumbbell and bodyweight exercises, build routines, track personal records and see how your workouts feel over time.

With the [Apple Watch companion app](#apple-watch-and-health), you can log sets on your wrist, follow your heart rate and active calories, and save strength workouts to Apple Health.

Forza opens in English. Choose **Settings → Language → Español** to switch to Spanish. Search for any of the 60 exercises in either language.

## Install on Omarchy

Download `forza-linux-x86_64.tar.gz` and its checksum from the [latest release](https://github.com/kradih/forza/releases/latest). In your download directory, run the following commands.

```bash
sha256sum -c forza-linux-x86_64.tar.gz.sha256
tar -xzf forza-linux-x86_64.tar.gz
bash forza/scripts/install-omarchy.sh
```

Press **Super + Space** and search for **Forza**. The installer copies the executable to `~/.local/bin` and registers the launcher and icons for your user. Run it again to update. The Linux build uses GTK 3 and WebKitGTK 4.1. You can also launch `forza/dist/forza-linux` directly.

## Log a workout

1. Choose **Start workout** or press play on a routine. Tap a suggested exercise or **Add exercise**. Tap the image for a description.
2. Enter the weight of **one dumbbell** and the reps. Enter reps per side for unilateral movements. For bodyweight exercises, enter only the added weight. Optionally enter how many reps you had left in reserve (RIR).
3. Select **Log set**. Forza records the time and starts the rest timer. Tap a set to edit or delete it. Forza fills in your previous values for the next set.
4. Choose **Finish** to rate your effort from 1 to 10 and write a note. Both are optional. Press **Finish and save**. Open a workout in **History** to edit your feedback or repeat its exercises.

On your phone or Apple Watch, tap **+** to add 0.5 kg or one rep. Hold **+** to increase the value faster, up to 10 steps per second. Release to stop.

On your phone, check your records while training, reviewing a workout or viewing an exercise. In this [bench press example](docs/exercise-records-en.png), your most reps were 15 with 12.5 kg per dumbbell, and your heaviest set was 20 kg for 8 reps. For ties, Forza picks the set with the higher value on the other measure.

Open **Exercises → Core** for 14 exercises. For planks, boat pose and the hollow body hold, enter the **seconds** you held the position. Log the side plank in seconds per side. Enter reps for crunches, leg raises, Russian twists, mountain climbers and bird dogs.

To time a hold, press play on the stopwatch. Pause and resume as needed or tap the circular arrow to reset. **Log set** saves whole seconds even if the stopwatch is running. You can still enter the time manually. The watch also has stopwatch controls next to the set button.

Rest defaults to 90 seconds. Under **Settings → Rest between sets**, choose a preset, **Off**, or **Custom**. Enter minutes and seconds and press **Save time**. Changes apply from the next set. You can also add 15 seconds or skip a running rest.

| Stopwatch running | Rest between sets |
| :---: | :---: |
| <img src="docs/stopwatch-en.png" width="310" alt="Side plank stopwatch at 42 seconds with controls to pause, reset or log the set"> | <img src="docs/rest-en.png" width="310" alt="Saved 42-second hold per side and a rest countdown with options to add 15 seconds or skip"> |

## Apple Watch and Health

Install Forza on your iPhone and paired Apple Watch running watchOS 10 or later. You can start on either device and log sets on both.

| Start a workout | Log a set | Live metrics |
| :---: | :---: | :---: |
| ![Forza strength workout start screen](docs/watch/start-en.png) | ![Hammer curl, 12 kg per dumbbell and 10 reps for set 3](docs/watch/sets-en.png) | ![Workout time, heart rate, active calories and volume](docs/watch/metrics-en.png) |

*Apple Watch simulator screenshots with sample data.*

1. Start a workout on your iPhone to launch Forza on the watch, or tap **Start** on your watch. Allow Forza to save workouts and read heart rate and active energy.
2. Choose an exercise by muscle group. Tap the weight, reps or seconds and adjust with the Digital Crown or buttons. Enter the weight of one dumbbell.
3. Tap **+ Set 1** to log the set. Tap the pencil to correct a previous set or **New exercise** to switch exercises.
4. Swipe left to see elapsed time, heart rate, active calories, volume and the remaining rest time between sets. Return to the first page, scroll to **Finish** and save or discard.

During a rest, tap **+15 s** or **Skip** on either device. On the watch, the buttons appear above heart rate and active calories. The countdown syncs between devices. The next set still uses the duration you chose in **Settings** on the iPhone. Offline, the watch uses the last setting it received or 90 seconds before the first sync.

If the watch takes a moment to connect, Forza retries automatically. If it still doesn’t respond, open Forza on your watch and tap **Connect Apple Watch** in your active iPhone workout. Tap **Resume** on the home screen to get back to it. Your start time and sets stay intact.

**If calories appear with a dash for heart rate**, check that Forza can read **Heart Rate**. On the watch, open **Settings → Health → Apps → Forza**. You can also check [Health permissions](https://support.apple.com/en-us/104997) on your iPhone under **Health → Summary → profile → Apps → Forza**. Return to your active workout and wait for the next reading.

The watch saves the shared session to Health as [traditional strength training](https://developer.apple.com/documentation/healthkit/hkworkoutactivitytype/traditionalstrengthtraining). The iPhone handles phone-only sessions. Sets merge by ID once the link returns. Starting separately on both devices while offline creates separate sessions. Watch readings stay out of JSON exports and folder sync. Deleting a past workout from Forza leaves the Health entry in place.

Without watch energy data, ≈ marks an estimate from duration and the latest body weight on or before the workout date. Forza uses [3.5 MET for general strength work or 6 MET for vigorous effort](https://pacompendium.com/conditioning-exercise/), treating effort ratings of 8–10 as vigorous. It subtracts 1 resting MET before [converting to active calories](https://pacompendium.com/unite-conversions/). Stats includes active calories and the mean of session heart rate averages when available.

## Nutrition and body weight

Choose a day in **Nutrition** to see calories, protein, carbs and fat.

- Select **Scan** and hold the barcode horizontally or enter the digits. **Add food** also accepts a name, brand or barcode and shows recent foods. Check the values per 100 g or 100 ml against the package. Select a serving or enter the actual amount, then choose **Add to diary**. If a code is missing, enter the label manually. Future scans reuse the latest matching entry still in your diary.
- Choose **Estimate** to enter a dish, its values per serving and the number of servings. Leave unknown values blank. An asterisk indicates a partial total. Tap any meal to change or delete it.
- Log one body weight per day in kg. You can mark an entry as estimated. The chart compares up to 30 recent measurements. The history icon opens the full list for editing and deletion.

The scanner and [Spanish food catalogue](docs/foods.md) work offline. Camera frames stay on the device and are never saved. Native apps ship with the data. The PWA needs one initial load over HTTPS or localhost to cache it. The catalogue is a snapshot of [Open Food Facts](https://world.openfoodfacts.org/) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Community data can be incomplete or out of date.

## Pain and progress

Use **Pain** in the top bar at any time, including between workouts. You can also add entries when finishing a workout. Select the body area, an optional side and a pain level from 0 to 10. Add notes or flag a possible injury. Each entry is saved separately and stays in the journal if you discard its workout.

Open **Stats** to compare 7 days, 8 weeks or 6 months. Use the arrows to move through past periods. Select a bar to see values for the same interval across the charts.

- Session and volume totals include completed workouts. Effort averages include only rated workouts.
- The pain chart averages the recorded scores, including zero. Filter by body area to narrow the chart and the list. Tap an entry to edit or delete it.
- **Records** shows your heaviest weight, best reps at each weight, highest training volume and estimated one-rep max. Tap a record to open the original workout. A trophy marks a personal best when you log a set.

For timed holds, Forza tracks the longest duration at each load, including holds with no added weight. Timed sets have no RIR and do not add to lifting volume.

Ten reps with two 12 kg dumbbells count as 240 kg of volume. For exercises logged per side, the calculation includes both sides. Forza estimates one-rep max per dumbbell using the Epley formula for 2–10 reps and the actual weight for one rep. It skips the estimate for longer sets and bodyweight movements.

### Progress by exercise

In **Stats**, open **All exercises** and choose one. You can also tap **View progress** on an exercise’s details page. Compare peak weight, estimated 1RM, reps and volume where applicable. Timed exercises show the longest hold and total duration.

In this bench press example, the heaviest weight per dumbbell increased from 12 to 18 kg over eight weeks. Selecting the last bar shows the four sets from that week below the charts.

![Flat dumbbell bench press progress with the last week selected and all four sets listed](docs/progress-en.png)

<details>
<summary>See stats for all exercises over the same eight weeks</summary>

![Overview of 24 workouts with charts for volume, average effort and average pain](docs/stats.png)

</details>

## Data and backups

Forza stores your journal on your device. Each browser, website origin and native app has its own storage. Language and rest settings stay out of backups. The iPhone shares the rest duration with its paired watch.

- **Sync → Export** creates a JSON backup. **Import** validates and merges it with your journal. Export a copy before clearing app data or uninstalling.
- To sync devices, choose the same private cloud folder on each one. The native apps and supported desktop browsers can sync folders. Other browsers support manual backups. Wait for your cloud provider to transfer files before switching devices.
- Each device writes its own `forza-<UUID>.json` file. Forza merges distinct sets and pain entries by ID. The latest edit wins if you change the same record on two devices. Deletion markers keep older copies from restoring deleted entries.
- **Keep backups private.** They contain readable workout data, notes, pain and possible injury entries, meals, body weight and deletion markers. Unlinking a folder leaves the files and your local journal intact.

## Build from source

Use Node.js 26 and npm. The desktop builds also need stable Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
npm ci
npm run install:omarchy
```

| Target | Command | Result |
| --- | --- | --- |
| Web development | `npm start` | Development server on port 4200 |
| Offline web app | `npm run build` | Serve `dist/forza/browser/` at the root of an HTTPS site |
| Local preview | `npm run preview` | Production build on port 4182 with Python 3 |
| Desktop development | `npm run desktop:dev` | Tauri window with live reload |
| Linux | `npm run linux` | `dist/forza-linux` |
| Linux archive | `npm run linux:archive` | Executable, launcher, icons and installer in a tarball, plus a separate checksum |
| Arch Linux | `npm run linux:arch` | Local pacman package in `dist/` using `makepkg` |
| macOS 14+ | `npm run macos` | Universal `dist/Forza.app` |
| Android 8+ | `npm run android:apk` | Capacitor 9 debug APK at `dist/Forza-Android.apk` |
| iOS and iPadOS 16+ | `npm run ios` | Synced Capacitor project for Xcode |
| watchOS 10+ | `npm run ios` | Regenerated catalogue and embedded ForzaWatch target |

For Android, use JDK 21 and Android SDK Platform 37 with Build Tools. Set `ANDROID_HOME`, add `platform-tools` to your path and run `adb install -r dist/Forza-Android.apk` with an emulator running or a USB debugging device connected. To use Android Studio, run `npm run android` followed by `npx cap open android`. Repeat the sync after web or catalogue changes.

The Android app runs in airplane mode from first launch. It requests camera access when you select **Scan** and accepts typed codes if access is denied. Use Android’s folder picker to choose a local subfolder in **Documents** for offline backups. The app requests neither Internet nor broad storage permissions. Export your journal before uninstalling or switching phones.

On a Mac with Xcode, run `rustup target add aarch64-apple-darwin x86_64-apple-darwin` before building the universal macOS app. For iOS, run `npx cap open ios` after syncing, install the watchOS platform and select the same signing team with HealthKit for App and ForzaWatch. Set the project’s `FORZA_BUNDLE_ID` and run App on your device. See the [Spanish guide](README.es.md) for additional build and signing options.

## Tests

With Swift installed, run `npm run test:watch` to parse both Apple targets and exercise the shared workout model, volume calculations and delivery logic. Use Xcode and a paired iPhone and Apple Watch for the native build, live readings and Health saves.

Run `npm run test:android` with a dedicated Android emulator in airplane mode. Gradle installs and removes the app during the test. Use `ANDROID_SERIAL=emulator-5554 npm run test:android` to target a specific emulator from `adb devices`. This checks offline startup, the bundled food catalogue, the folder plugin and the Android Back button.

```bash
npm test
npm run build
npm run test:desktop
npx playwright install chromium webkit
npm run test:e2e
```

Playwright serves the production build on port 4183. It uses system Chromium when available on Linux. Set `WEBKIT_PATH` to override the WebKit executable. The folder access test uses Chromium’s private file system.

The [exercise catalogue](src/catalog.ts) contains both languages. The [illustration prompts](docs/imagenes.md) and [Spanish references](README.es.md#catálogo) document the exercise library. The generated images are visual identifiers and may contain posture or grip inaccuracies.
