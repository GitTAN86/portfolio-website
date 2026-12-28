# Security notes

## Firebase rules

`firestore.rules` and `storage.rules` are the database and file-storage rules.
`rules/` tests them in the Firebase emulators (`cd rules && npm ci && npm test`,
needs Java 25 or later); CI runs the same tests.

What they allow:

- **Everyone** can read the published page (`content/line`) and download files in `media/`.
- **Editors** (a signed-in Firebase Auth user whose `users/{uid}` document has
  `role: "super_admin"` or `"content_manager"`) can read and save `content/line`,
  `line_draft` and `line_previous`, and upload photos and PDFs under 20 MB to `media/`.
- **Nothing else** is open to the browser: `users`, the old site's `visits`,
  `feedback` and `changelog`, and the old `content/main`. The Firebase console
  still shows them all.

Roles are only set in the Firebase console: no browser can write `users`.

### Publishing

Rules in these files are not live until published: paste each into Firebase
console → Firestore → Rules and Storage → Rules, then Publish. With the
Firebase CLI signed in: `npx firebase deploy --only firestore:rules,storage --project portfolio-6c69f`.

### Still to do

- In Authentication → Settings → User actions, turn off **Enable create (sign-up)**.
- `database_dump.json` in this repository and its history holds old admin and
  visitor data; remove it and rewrite history, and consider the repository's visibility.

## Website headers

`public/.htaccess` sets a Content-Security-Policy that lists every outside
service the site and admin use. When adding a new service (script, font,
API), add its host to the right directive or the browser will block it. The
Playwright tests serve the site with this policy, so a missing host shows up
as a failing test.

## Reporting

Please report security problems privately to the site owner via the contact
links on https://bahmannoushabadi.me rather than opening a public issue.
