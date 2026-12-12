# Security notes

## Firestore access (action needed)

The live Firestore database currently lets anyone read the `users`,
`visits` and `feedback` collections without signing in. That exposes admin
account details and password hashes, old visitor IP addresses, and the names,
emails and messages people sent through the feedback form.

The cause is the content-manager login: it looks up the username and a
SHA-256 password hash in `users` from the browser **before** anyone is signed
in, so `users` must be publicly readable for that login to work. Unsalted
SHA-256 is also too fast to protect passwords if the hashes leak.

`firestore.rules` in this repository contains locked-down rules:
published content is public, visitors can only *add* visits and feedback,
and everything else needs a signed-in admin whose `users/{uid}` document has
an admin role.

### Steps

1. In Firebase console → **Authentication** → Users, create an email/password
   account for each content manager. In **Authentication → Settings → User
   actions**, turn off **Enable create (sign-up)** so strangers can't make
   accounts with the public API key.
2. In **Firestore**, give each admin a document in `users` whose ID is their
   Auth **UID**, with `role: "super_admin"` or `role: "content_manager"`.
   Delete the old username/password-hash documents, and any `password` field.
3. Paste `firestore.rules` into **Firestore → Rules** and publish. Test with
   the Rules Playground: an unauthenticated read of `users` must be denied.
4. Change the admin portal so content managers sign in with Firebase Auth
   (email and password) like the super admin. Until then, use the super
   admin login only.
5. Delete old `visits` documents that still contain an `ip` field.
6. `database_dump.json` in this repository and its history contains the same
   data; remove it and rewrite history, and consider the repository's
   visibility.

## Website headers

`public/.htaccess` sets a Content-Security-Policy that lists every outside
service the site and admin use. When adding a new service (script, font,
API), add its host to the right directive or the browser will block it. The
Playwright tests serve the site with this policy, so a missing host shows up
as a failing test.

## Reporting

Please report security problems privately to the site owner via the contact
links on https://bahmannoushabadi.me rather than opening a public issue.
