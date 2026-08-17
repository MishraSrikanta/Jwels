# Local media

Drop your own photography and video here, then reference the filename from
`shared/site.config.js`.

```
client/public/media/hero-gold.jpg   ->   'media/hero-gold.jpg'
client/public/media/showcase.mp4    ->   'media/showcase.mp4'
```

Every image and video field in the config accepts either form:

| Form | Example | When to use |
| --- | --- | --- |
| Local file | `'media/royal-heritage-1.jpg'` | Your own assets, served from this folder |
| Root-relative | `'/media/royal-heritage-1.jpg'` | Same thing, written explicitly |
| Remote URL | `'https://cdn.example.com/necklace.jpg'` | A CDN or stock library |
| Uploaded | `'/uploads/<businessId>/abc.jpg'` | Files uploaded through the owner console |
| Inline | `'data:image/png;base64,…'` | Tiny icons and placeholders |

Anything that already looks absolute (`http…`, `//…`, `data:`, `/uploads/…`) is
passed through untouched, so local and remote can be mixed freely.

To serve every local asset from a CDN instead, set `media.basePath` in
`shared/site.config.js` — e.g. `basePath: 'https://cdn.yourbrand.com'` — and the
paths above resolve against it without any further edits.

## Recommended sizes

| Asset | Size | Notes |
| --- | --- | --- |
| Hero poster | 2000 × 1200 | First paint; keep under ~350 KB |
| Showcase film | 1920 × 1080, ≤ 20 MB | H.264 MP4 or WebM, no audio track needed |
| Collection banner | 2000 × 1200 | Wide crop, subject off-centre |
| Collection card | 1200 × 1600 | Portrait 3:4 |
| Product photography | 1400 × 1750 | Portrait 4:5, consistent background |

The showcase film autoplays muted and loops. It is only fetched once the section
approaches the viewport, and it pauses when scrolled away — so a large file
costs nothing to visitors who never scroll that far.
