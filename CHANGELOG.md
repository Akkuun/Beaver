# Changelog

Every version released from `master` is listed here and has a matching `vX.Y.Z` git tag.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [semantic versioning](https://semver.org).

## [Unreleased]

## [1.5.0] - 2027-01-01

### Added

- The home screen widget now shows who owes what this month and what you spent together, with up to three of your usual expenses, depending on its width: one tap opens the form already filled in. It looks like the month screen, with the place of the month, the beaver on the water and logs for your usual expenses. It follows your colour theme and dark mode, night falls once the month is settled, and it adapts to its size, down to the simple button. Personal expenses never appear on it.
- "Amounts on the widget" in the account page hides every figure from the home screen. Signing out clears the widget.

### Fixed

- The widget and the icon shortcut now always open the expense form, even when Android had closed Beaver in the background.
- `npm test`, `npm run test:rules` and `npm run demo` now work on Windows. On Windows, `npm test` used to pass without running any test.

## [1.4.1] - 2026-12-29

### Fixed

- Personal expenses now show their date in the "Expenses" tab.

## [1.4.0] - 2026-12-27

### Added

- Estimated end of your savings projects in the forecast: for each one, the month you should reach the goal and how many months are left, at your current pace.

## [1.3.0] - 2026-12-25

### Added

- Personal expenses: add what you pay just for yourself from "My month". They have their own slice in the breakdown and their own list, so what is left at the end of the month is right. Only you can see them, and they never change the transfer. Those already noted move to your private space the first time you open this version.

### Changed

- "Spent together" and the Excel export no longer include personal expenses. You can still add or edit them once the month is settled.

## [1.2.1] - 2026-12-24

### Changed

- Lighter river, same look: the scenery and the stamps are now ready-made images instead of hundreds of shapes drawn on the phone.
- The river pauses while you scroll a page, then carries on from the same spot.

## [1.2.0] - 2026-12-24

### Added

- Your usual expenses: one tap in the expense form fills in the name, the source, the category and the split.
- Home screen widget: one tap opens the expense form.
- App icon shortcut: press and hold the Beaver icon, then "Expense", to go straight to the form.
- Export to Excel from the account page: every shared expense with each person's share, and a month-by-month summary. Personal savings are never included.

### Fixed

- Fewer dropped frames while the beaver swims along the river and when you switch months. Animations now skip the layout engine, and hidden scenery stays still.
- Switching tabs and going back are quicker: pages you have opened stay ready instead of being rebuilt each time.

### Changed

- Invitation links open their own page on the new website.

## [1.1.1] - 2026-12-24

### Fixed

- The update banner now shows up as soon as a new version is out: the app checks each time you open it or come back to it, instead of every 6 hours at most.

## [1.1.0] - 2026-12-24

### Added

- Twelve places along the river, one for each month, seen by day, at dusk and at night.
- Three horizons for each month: the view follows the beaver along the bank, then back home. It stays by the lodge once the month is settled.
- Projects for two stand on the bank: a sign with the percentage reached, and a pile of logs that grows with your savings. Tap it to open the project.
- Travel journal: each settled month earns the stamp of its place, and all twelve give a golden statue.
- Profile pictures: eight animals and six backgrounds, shown next to who paid. Two animals are sold in the shop.
- Outfits for the swimming beaver, and seasonal decorations sold and shown only in their own months.
- Points for months settled on time in a row (20 to 100), and for reaching 25, 50 and 75% of a project for two.
- Month-end reminder on the last day of the month and on the 4th, scheduled on the device. It can be turned off in the account page.

### Changed

- New logo: a beaver in the colours of the app.
- The lodge no longer grows with settled months. Larger lodges are now bought with points: 600, 1,400, then 2,800.
- Changing month is one continuous move along the river, and the landscape follows your finger when you swipe.

## [1.0.0] - 2026-12-24

### Added

- Accounts with Google or with email and password, and a code to link two people as a couple.
- Monthly view with the net transfer and every expense behind it, drawn as logs on an animated river. Settling the month brings the night and a lit lodge. Each colour palette has its own landscape, and animations follow the device's reduced motion setting.
- Fixed bills split by salary, copied automatically from the previous month and editable.
- Expenses with a source, an icon, a category and a split: 50/50, by salary or for one person.
- Expenses with no date, and repayments in instalments that can be changed or finished early.
- Monthly breakdown chart and private savings for each person.
- Savings projects with a goal, private or for two, and an estimated date at your current pace.
- Forecast of what is left each month, from fixed bills, planned instalments and recent averages.
- A sky that follows the time of day, and seasons that follow the month on screen.
- A lodge that grows with every settled month, and points to decorate it. Points come from settling and saving, never from spending.
- Dark mode, automatic by default.
- Offline mode with a visible list of changes waiting to be sent.
- Account page: language, colours, name, password and account deletion.
- Bug reports and ideas as GitHub issues, opened from the app.
- English by default, with French available.
- Invitations with the couple code and a link to install the app.
- Updates offered inside the app, with what is new in each version.
- Phone and tablet layouts, and four colour palettes.
