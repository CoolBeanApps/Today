# Today

Today is a private, self-hosted task app for Android and the browser. It is intentionally limited to tasks: write a task, optionally give it a due date or repeat schedule, and keep it synced through your own Zima OS server.

## What it does

- First connection creates the first account on a new server.
- Task titles support long, multiline text and checklist-style lines. Every task can also have an optional description plus separate sub-tasks with their own checkboxes. Descriptions and sub-tasks can each be hidden from the task list in Settings.
- Due dates are optional. Saving a task with a due date also places it in **Today** for the current day, so it is immediately part of the working list without changing the deadline itself.
- Repeating tasks are separate from due dates. A recurring task can run on its own schedule without a deadline; its next occurrence appears in Today when its scheduled day arrives. Daily rules support intervals, weekly rules support chosen weekdays, monthly rules support either a numbered day or patterns such as the first Monday, and yearly rules support a chosen month and day.
- Completion asks for confirmation, then plays a client-side confetti animation.
- Changes are stored locally first and automatically sync when the server can be reached. Choose the behavior for conflicting versions in Settings: newest change wins, ask one task at a time, or keep every version as a labeled recovered copy.
- A saved server session survives an ordinary VPN, Wi-Fi, or network interruption. The app stays usable offline and automatically retries instead of making you enter your credentials again. Only a genuinely invalid session sends you back to sign-in.
- You can start in local-only mode with no account or server, then connect a server later. Your local tasks are merged into the account instead of being overwritten.
- Categories can have their own color plus a preset icon, a full-canvas drawing with an eraser, or a small uploaded image. Finance and Politics presets are included, category choices are sorted by icon type, and clustered category headings include a shortcut to add a task directly into that category.
- Categories can be archived to keep them off the new-task picker while preserving existing tasks, or deleted to unassign their tasks. The category picker has search.
- Appearance settings include a checkmark-green default accent, light/dark/system theme, clearly distinct pill/card/list task shape, adjustable card corners, a true 0 to 100% task opacity control, very compact rows, description and sub-task visibility, Due Today/In Today visibility, and category-tag visibility. Category tags stay independently configurable when tasks are clustered; repeated category icons and category task counts can also be hidden. Category-header add buttons are plain plus icons.
- Deleted tasks go to a restore list instead of disappearing permanently.
- A task can open a new Google Calendar event draft. It defaults to one hour from now (or its future due date at that time), uses the task estimate for the event duration, and includes the task details. With no estimate, the calendar draft uses one hour. The app never silently writes to, overwrites, or deletes calendar events.
- CSV backups can be created manually or daily, weekly, or monthly. They stay on the phone in local mode and are also copied to your server when connected. Backups can be exported and compatible CSV task lists, including sub-tasks from Today backups, can be imported.
- Optional Time Management adds an estimate picker with No estimate plus 15 minutes through 12 hours plus, a slim Today progress bar, a configurable daily work target, and a choice of where each faded estimate appears: under the completion circle, task title, category icon, or nowhere.
- The same browser client becomes a desktop workspace on a wide screen: categories and a clickable schedule calendar sit on the left, the familiar phone-style task list stays in the center, and sync, Settings, Backups, Recently deleted, and the day plan sit on the right. It uses the exact same account and data as Android.
- Settings can check an optional HTTPS GitHub release manifest. When an update is available, Android opens the system browser to download the APK and server package. Android still requires its normal user-approved install confirmation, and Zima OS updates remain a deliberate Portainer redeploy so a remote release cannot silently alter your server.

The Android app bundles its interface and saves its local copy on the phone. The server is optional until you want sign-in and syncing between devices.

## Run it on Zima OS

For the ready-to-install Portainer bundle, use `release/Today-v0.8.1-zimaos-package.zip` and follow its included `README.md`. It includes the image build context and a ready-to-deploy Portainer stack, so there is no database or extra service to set up.

The app is available at `http://YOUR_SERVER_IP:8094`. Open it in a browser and create the first account, then use that same address and account in Android. For remote private use, enter your Tailscale IP with `:8094`. Keep the port private to your LAN or Tailnet and do not expose it with router port forwarding.

Tasks, accounts, and server-side CSV backups are retained in Docker's `today-data` volume. Rebuilding or updating the container keeps that volume intact as long as it is not deleted.

## Android APK

`release/Today-v0.8.1.apk` is an installable APK for direct installation on an Android phone. Android will require permission to install from the app you use to open the file, because it is not coming from Google Play.

The app supports Android 8.0 and newer, including the Samsung S22 Ultra.

## Build the APK yourself

Open `android/` in Android Studio and build the debug APK. The project uses Java 17, Android SDK 36, and Android Gradle Plugin 9.2.0.

```bash
./gradlew :app:assembleDebug
```

The output is `android/app/build/outputs/apk/debug/app-debug.apk`.

## GitHub update feed

After uploading a release, attach a small `today-update.json` file to that GitHub release and paste its `releases/latest/download/today-update.json` URL into **Settings → GitHub updates**. The app only accepts HTTPS URLs.

```json
{
  "versionCode": 12,
  "versionName": "0.8.1",
  "apkUrl": "https://github.com/OWNER/REPOSITORY/releases/download/v0.8.1/Today-v0.8.1.apk",
  "zimaosPackageUrl": "https://github.com/OWNER/REPOSITORY/releases/download/v0.8.1/Today-v0.8.1-zimaos-package.zip"
}
```

The phone updater is intentionally one tap plus Android's installer confirmation. It cannot and should not silently install an APK. Use the linked ZimaOS package to rebuild the image and redeploy the included Portainer stack; the `today-data` volume is retained.

The included GitHub Actions workflow builds a tagged release and writes this manifest automatically. Before the first release, run one of the one-time setup scripts below from a computer signed in to the repository owner account. It creates a new signing key locally, saves it directly as the encrypted `TODAY_RELEASE_KEY_BASE64` GitHub Actions secret, and deletes the temporary local key. No private signing password needs to be stored or entered by a person.

```bash
# Linux
bash scripts/setup-today-signing-linux.sh
```

```powershell
# Windows PowerShell
powershell -ExecutionPolicy Bypass -File scripts/setup-today-signing-windows.ps1
```

Both scripts require GitHub CLI (`gh`) and Java's `keytool`; they open browser sign-in only if GitHub CLI is not already authenticated. They refuse to replace an existing signing identity. Do not commit a keystore to the repository. GitHub's release manifest and APK download URL must be publicly reachable by the phone; a private GitHub release needs a separate authenticated or public HTTPS update host.

## Moving from v0.8.0

v0.8.1 begins a new Android signing identity. Export any phone-only task data first, then uninstall v0.8.0 before installing v0.8.1. Your Today server and its Docker `today-data` volume are not changed or deleted by this APK replacement. Once v0.8.1 is installed, later GitHub releases install as normal updates.

## Security note

Passwords are salted and hashed with scrypt. Keep this app on your private network or Tailscale. It is intentionally not configured as a public, internet-facing service.
