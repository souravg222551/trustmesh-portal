# TrustMesh Sentinel

A web portal and Chrome extension that flag AI-generated images and check whether an image has been registered before.

**Live demo:** https://trustmesh-portal.vercel.app

## Features

- **Free check:** anyone can check an image without an account. An account is needed only to register one.
- **AI check:** our own model, a fine-tuned DINOv2, checks the image first. Sightengine is asked when the model is not sure, and always before a certificate is issued.
- **Near-duplicate matching:** compares 64-bit difference hashes by Hamming distance, so it can match resized, recompressed, rotated and mirrored copies.
- **Certificates:** a signed-in user gets a certificate with a unique ID for a new image that passes the AI check. If the check is unavailable, no certificate is issued.
- **Chrome extension:** press a button to label up to 10 images on screen as Verified, Unverified or AI Generated.

## Tech stack

Next.js, TypeScript, Tailwind CSS, PostgreSQL, Prisma, Clerk, Sharp, ONNX Runtime, Sightengine API, Chrome Extension (Manifest V3)

## How verification works

1. Our own AI model checks the image, and Sightengine gives a second opinion when it is needed.
2. Sharp shrinks it to 9x8 greyscale, and each pixel is compared with the one to its right to make a 64-bit hash.
3. The same is done for the image turned by 90, 180 and 270 degrees, and for the mirrored version of each.
4. All 8 hashes are compared with every registered image. A distance of 12 bits or less counts as a match, or 10 for turned and mirrored versions.
5. If there is no match, the AI check passed and the user is signed in, the hash and certificate are saved.

## Run locally

You need Node.js 20.9 or later, a PostgreSQL database, and Clerk and Sightengine accounts.

```bash
git clone https://github.com/souravg222551/trustmesh-portal.git
cd trustmesh-portal
npm install
```

Create a `.env` file:

```env
DATABASE_URL=
DIRECT_URL=
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
SIGHTENGINE_USER=
SIGHTENGINE_SECRET=
```

Then create the tables and start the app:

```bash
npx prisma generate
npx prisma db push
npm run dev
```

Open http://localhost:3000.

To limit checks on an existing database, run `prisma/sql/001_daily_usage.sql` once.

### Chrome extension

1. Open `chrome://extensions` and turn on Developer mode.
2. Select "Load unpacked" and choose the `extension` folder.
3. Open a page, click the TrustMesh icon and select "Check images on this page".

The images are sent to TrustMesh, and sometimes to Sightengine, only when you press the button. To use a local server, change `PORTAL_URL` in `extension/config.js`.

## API

| Route | Method | Sign-in | Purpose |
|---|---|---|---|
| `/api/verify` | POST | Needed only to register an image | AI check, duplicate match and certificate |
| `/api/hash` | POST | Required | Returns the image's difference hash |

## Accuracy

Measured on the 500 photos of [BSDS500](https://github.com/BIDS/BSDS500): 250 registered, 4,500 edited copies checked.

| Edit | Found |
|---|---|
| Strong compression | 100% |
| Resized to 25% | 100% |
| Blurred | 100% |
| 30% brighter | 100% |
| Black and white | 100% |
| Small caption | 100% |
| White border, 5% a side | 10.4% |
| Turned 90 degrees | 100% |
| Turned 180 degrees | 100% |
| Mirrored | 100% |
| Mirrored, then compressed | 100% |
| Tilted 2 degrees | 87.6% |
| Tilted 5 degrees | 32% |
| Tilted 10 degrees | 2.8% |
| Cropped by 5% | 99.6% |
| Cropped by 10% | 80% |
| Cropped by 20% | 9.6% |
| Cropped by 30% | 1.2% |

Of 250 photos that were never registered, 8 (3.2%) matched by mistake.

Run it with `npm run benchmark -- path/to/photos`.

## Known limits

- The extension skips images over 4 MB.
- Copies that are cropped by about 20% or more, or tilted by a few degrees, are usually not matched.
- Each check compares the image with every registered hash, which will be slow for a large registry.
- Each visitor gets 10 checks a day, each user 20, and the whole site 50. This protects the free AI check.
- AI detection can be wrong. A certificate is not proof that an image is real.

## Author

Sourav Gupta

## Example images

The coffee photo is by Rachel Michetti (CC0), and the rocket photo is by SpaceX (public domain).
