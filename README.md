This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Media (videos and images)

The encoded clips are served from a Cloudflare Pages CDN, not from this repo:
`https://amanuelt-media.pages.dev/media/…`. Vercel points the site at it with
the `NEXT_PUBLIC_MEDIA_BASE` environment variable. Locally that variable is
unset, so the files come from `public/media/` (git-ignored).

To change the media:

1. `scripts/encode-media.sh "<folder of source clips>"` writes every rendition
   into `public/media/`: H.264 and AV1 previews, a ~1 Mb/s lite preview for
   slow connections, full-quality files with sound, and AVIF + WebP posters,
   each under Cloudflare's 25 MiB limit. `JOBS="poster pvlite"` builds only
   some renditions.
2. `scripts/deploy-media.sh` uploads `public/media/` to the CDN (needs
   `npx wrangler login` once). It also deploys `scripts/cdn-worker.js`, which
   answers HTTP range requests; Pages doesn't, and Safari needs them to play video.
3. Bump `MEDIA_VERSION` in `lib/media.js` so browsers fetch the new files, then
   push.
