# X Follow to List — Enhanced Edition

English · [简体中文](README.zh-CN.md)

An enhanced fork of [DrErwin’s X-Follow-to-List](https://github.com/DrErwin/X-Follow-to-List). Filter accounts from your X Following or import your own account list—without following them first—and add selected accounts to an X List in bulk.

## What’s new

- **Import custom lists.** Paste usernames, `@handles`, or X profile links, or load a TXT/CSV file. Filter your custom list and Following separately, then import selections from both in one run (duplicates count once).
- **Fill in missing stats.** Missing follower, following, or post counts show as “Unknown,” with an option to refresh only accounts missing data.
- **Instant English & Chinese UI.** Follows your browser language by default. Click the globe icon in the top right of the panel to switch anytime without reloading.

## Demo

Paste usernames or profile links under **Custom list** to parse accounts directly without following them first:

<p align="center">
  <img src="assets/demo/import-custom-list.gif" width="360" alt="Pasting a custom list of usernames and profile links and parsing account profiles in the extension panel">
</p>

<details>
<summary>More demos: add to an X List and filter Following (recorded on an earlier Chinese UI)</summary>

Select accounts and paste the destination List link to add them in bulk:

<p align="center">
  <img src="assets/demo/add-to-list.gif" width="680" alt="Adding selected accounts to an X List and tracking progress">
</p>

Scroll down your Following page so the extension collects accounts as they load:

<p align="center">
  <img src="assets/demo/capture-following.gif" width="680" alt="The account count increases as the Following page scrolls">
</p>

Filter by keyword, counts, or mutual follows, then select the accounts to add:

<p align="center">
  <img src="assets/demo/filter-accounts.gif" width="360" alt="Filtering and selecting accounts in the extension panel">
</p>

</details>

## Install

1. Click **Code → Download ZIP** and extract it to a permanent folder.
2. Open `chrome://extensions/` or `edge://extensions/` and turn on **Developer mode**.
3. Click **Load unpacked** and select [`extension-dist`](extension-dist). Keep this folder in place.

## Usage

Sign in to X, open any X page, and click the extension icon:

- **Custom list:** Paste entries like `@alice, bob, https://x.com/carol` or import a TXT/CSV file, then click **Parse list**. If profile data doesn’t load, click any account’s avatar in the same tab and try again once the profile loads.
- **Following:** Open your **Following** page and scroll until the accounts you want appear, then filter them under **Following**.

Select the accounts, paste the destination X List link at the bottom of the panel, tick the confirmation box, and start the import.

## Notes

The extension runs locally using your signed-in X session. Try a few accounts first; if X rate-limits requests, wait for the countdown before continuing. Account data and task history stay in your browser—see [PRIVACY.md](PRIVACY.md). Independent, unofficial tool, not affiliated with X Corp.
