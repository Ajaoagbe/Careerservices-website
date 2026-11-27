# AUN Career Services website

The website for American University of Nigeria Career Services. It's a static site: `index.html` plus images and `orgs.json`. Data, sign-in and file uploads use Firebase.

## Pages

| URL hash | What it does |
|---|---|
| `#home` | Landing page |
| `#pathway` | On-campus internships (Voluntary Internship Pathway) and unit vacancies |
| `#voluntary`, `#mandatory` | Employer catalog (`orgs.json` plus organisations students add) |
| `#letter` | Internship placement letter generator (PDF) |
| `#jobs` | Job openings (`jobs` collection) |
| `#resume` | Resume builder, exports PDF and Word |
| `#volunteer/<event>` | Volunteer applications: orientation, commencement, founders-day |
| `#staff-volunteers`, `#staff-placements`, `#staff` | Staff screens (staff accounts only) |

## Files

- `index.html`: the whole app
- `backend.js`: connects the app to Firebase (Firestore, Google sign-in, Storage) and handles file downloads
- `firebase-config.js`: **your Firebase project settings (fill these in)**
- `firestore.rules`, `storage.rules`: who can read and write what
- `.github/workflows/pages.yml`: deploys to GitHub Pages on every push to `main`

If `firebase-config.js` is left empty, the site still works read-only: the catalog, letter preview and resume builder all run, but saving, sign-in and the staff pages are switched off.

## Setup

1. **Create a Firebase project** at https://console.firebase.google.com and add a **Web app**. Copy its config into `firebase-config.js`.
2. **Authentication → Sign-in method:** enable **Google**. Under **Settings → Authorized domains**, add the domain where the site will live (for example `<your-user>.github.io`).
3. **Firestore Database:** create it (production mode), then paste `firestore.rules` into the Rules tab and publish.
4. **Storage:** create the bucket, then paste `storage.rules` into its Rules tab and publish. (Storage requires the Blaze plan on new projects. Without it, volunteer CV uploads fail and the rest of the site still works.)
5. **Add staff:** in Firestore, create the collection `staff` and add one document per staff member. The document ID is their email in lowercase, for example `babalola.olajubu@aun.edu.ng`. The fields can be empty. Staff then see the **Staff** link after signing in.
6. **Publish:** in the GitHub repo go to **Settings → Pages → Source: GitHub Actions**, then merge to `main`. The site appears at `https://<owner>.github.io/<repo>/`.
   Firebase Hosting also works: `firebase deploy` (uses `firebase.json`).

Sign-in is limited to `@aun.edu.ng` Google accounts. Change `ALLOWED_EMAIL_DOMAIN` in `firebase-config.js` to allow others.

## Data model (Firestore)

| Collection | Contents | Access |
|---|---|---|
| `staff/<email>` | marks a staff account | managed in console |
| `jobs/<id>` | `{title, company, location, type, deadline, url, source, posted}` | read: all, write: staff |
| `vacancies/<unit-slug>` | `{open, at}` | read: all, write: staff |
| `events/<event-id>` | `{open, deadline}` | read: all, write: staff |
| `letters/<uid>` | `{items: {<ref>: {...letter fields}}}` | owner + staff |
| `volunteers/<uid>` | `{<eventId>: {...answers, cv: {id, name, url}}}` | owner + staff |
| `decisions/<uid>__<eventId>` | `{status, reasons[], note, emailedAt}` | staff |
| `orgsubs/<uid>` | `{orgs: {<slug>: {...}}}` organisations students added | read: all, write: owner + staff |

## Known limits

- Job listings are not filled in automatically. Add documents to `jobs` in the Firestore console, or set up a script or Cloud Function to do it.
- Decision emails open the staff member's mail app (mailto). Sending them automatically needs an email service.
- The PDF uses jsPDF's built-in Times font, so the naira sign prints as "NGN". The Word export keeps ₦.
