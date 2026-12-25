# OpenPing Documentation

The guides at [docs.openping.in](https://docs.openping.in), built with [Mintlify](https://mintlify.com). The website is in [OpenPing-Website](https://github.com/openping-in/OpenPing-Website).

```sh
npx mint dev                            # http://localhost:3000
npx mint validate                       # strict build
npx mint broken-links --check-anchors
```

Vercel deploys `main`. It runs `build.sh`, which exports the Mintlify site as static files into `dist/`. The Mintlify version is fixed there, so an update cannot break a deploy.

## Add or change a page

Each page is one `.mdx` file. To add one, create the file and add its name to `navigation` in `docs.json`.

Keep the file names. The app and the SDKs link to `openping.in/docs/<name>`, which redirects here. If you rename a page, add a redirect in `docs.json`.

Screenshots are WebP files in `images/`, cut close to the part that matters, with the rings and numbers drawn on the picture. Use made-up people and numbers in them. A page about something only the Enterprise Edition has gets `tag: "Enterprise"`.

The form on `/api` that writes a request is `snippets/request-builder.jsx`. Change it when `/send` or the file types and sizes of `/broadcasts/media` change.
