# Deploy: Cloudflare Workers

caxitlan.org is built by Cloudflare Workers Builds and served as a Worker
with Static Assets (`wrangler.jsonc`: the `output/` folder, no Worker code,
`404.html` for unknown addresses). Every push to `main` builds and deploys;
nothing else deploys the site.

## Build settings

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | `npm ci && bin/bridgetown deploy` |
| Deploy command | `npx wrangler deploy` |
| Environment variable | `BRIDGETOWN_ENV=production` |
| Environment variable | `BUNDLE_WITHOUT=development` (skips ruby-vips; images are prebuilt) |

The Worker's name in the dashboard must match `name` in `wrangler.jsonc`
(`caxitlan`). Ruby comes from `.ruby-version` and Node from `.nvmrc`; the
build image installs both. The image sets no locale, so
`config/initializers.rb` makes Ruby read files as UTF-8; without it the
first template with an accent fails ("not valid US-ASCII").

## What the build writes

- `output/_redirects`: 301s from the old exploration pages and old image
  names, generated from `src/_data/fotografias.yml` and
  `src/_data/imagenes.json` (`plugins/builders/cloudflare_files.rb`).
- `output/_headers`: long caching for `/_bridgetown/static/*`,
  `/images/fotos/*`, `/images/tarjetas/*` and `/fonts/*`, plus `X-Frame-Options` and
  `Permissions-Policy`.

## Images

Photos are generated on a Mac and committed; the Cloudflare build never
resizes anything.

```sh
brew install vips                       # once
bin/bridgetown images:build SRC=~/Pictures/Caxitlan/masters
bin/bridgetown images:check             # missing alt text or images
bin/bridgetown images:clean SRC=~/Pictures/Caxitlan/masters
```

## Share cards

The Open Graph images are drawn from the generated photos and the text under
`tarjetas:` in `src/_locales/*.yml`, then committed. Run it after changing
that text, the exhibition data or the photo choices (`og: true`,
`compartir: texto`):

```sh
bin/bridgetown tarjetas:build           # writes src/images/tarjetas/ and src/_data/tarjetas.json
```

Fonts for the cards live in `lib/og/fonts` (not served); `script/card-fonts`
rebuilds them.

## Fonts

`script/subset-fonts` downloads Newsreader and IBM Plex Mono and writes the
subset woff2 files to `src/fonts/`. Needs `fonttools` and `brotli`.

## After switching DNS

- Test the old URLs: `curl -I https://caxitlan.org/exploracion-uno` (and with
  a trailing slash, and an old image) should answer `301` with the right
  `Location`.
- Retire the `caxitlan-public` repository.
- In Cloudflare: turn on "Always Use HTTPS", and add a redirect rule from
  `www.caxitlan.org/*` to `https://caxitlan.org/$1` (301), so only one host
  is indexed.
- In Google Search Console (domain property) and Bing Webmaster Tools:
  submit `https://caxitlan.org/sitemap.xml`, then check the home, the
  sequence and the exhibition with URL Inspection and the Rich Results Test
  (the exhibition should show as an Event).
- Check the home, one photo and the exhibition in Facebook's Sharing Debugger
  and LinkedIn's Post Inspector, and send a test link on WhatsApp.
