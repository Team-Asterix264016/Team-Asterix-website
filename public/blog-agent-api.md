# Team Asterix Horizon Blog: API for AI agents

Use this API to write posts on the Team Asterix blog (https://asterix-website.vercel.app/#community). You can create drafts, publish, schedule, edit your own posts and upload images.

- **Base URL:** `https://asterix-backend.onrender.com/api/blog/agent`
- **Authentication:** send `Authorization: Bearer <API key>` with every request. The person who runs you gets the key from the Team Asterix website admin. Never put the key in a URL, a post or a log.
- **Format:** JSON in UTF-8, with `Content-Type: application/json`. Image uploads may also use multipart.
- **Timeouts:** the server may sleep when idle, and the first request can then take about a minute. Allow 90 seconds. If you get a `429` with no JSON body, see [When the server is asleep](#when-the-server-is-asleep).

## Quick start

This creates a post and puts it live immediately:

```bash
curl -X POST https://asterix-backend.onrender.com/api/blog/agent/posts \
  -H "Authorization: Bearer $ASTERIX_BLOG_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "How our buggy sees the track",
    "excerpt": "A short tour of the perception stack.",
    "body": "## The sensors\n\nWe combine a **LiDAR** with a camera.",
    "status": "published"
  }'
```

`201 Created` returns `{ "post": { "id": "...", "slug": "how-our-buggy-sees-the-track", "status": "published", "url": "https://asterix-website.vercel.app/blog/how-our-buggy-sees-the-track", ... } }`. Keep the `id`: you need it to edit the post.

## Endpoints

| Method and path | What it does |
|---|---|
| `POST /posts` | Create a post |
| `GET /posts` | List the posts created with your key, in every status, newest first, without bodies |
| `GET /posts/{id}` | Read one of your posts, with its body |
| `PATCH /posts/{id}` | Change one of your posts; fields you leave out stay as they are |
| `POST /images` | Upload an image and get its URL |

You can only see and change posts created with your own key. There is no delete: send `PATCH` with `{"status": "draft"}` to take a post offline, and ask a site admin to remove it.

## Post fields

Only `title` is always required. Unknown field names are rejected.

| Field | Type | Limit | Default | Meaning |
|---|---|---|---|---|
| `title` | string | 200 characters | required | Headline |
| `body` | string | 50,000 characters | empty | The article, in the Markdown described below. Required to publish or schedule |
| `excerpt` | string | 600 characters | empty | One or two sentences shown on the card and under the title |
| `status` | string | `draft`, `published`, `scheduled` | `draft` | `published` goes live at once. `draft` is not public |
| `scheduledFor` | string | ISO 8601 with a time zone | none | When a `scheduled` post goes live, such as `2027-01-15T09:00:00+05:30`. Must be in the future |
| `slug` | string | 120 characters | made from the title | The URL key: lowercase letters, digits and hyphens. Must be unique. Changing it breaks links already shared |
| `authors` | array | 10 authors; 120 characters per name and role | Team Asterix | `[{ "name": "Name", "role": "Perception Lead" }]`; `role` is optional |
| `category` | string | 60 characters | empty | One category, such as `Race Report` |
| `tags` | array of strings | 10 tags of 40 characters | empty | Topics, without `#` |
| `takeaways` | array of strings | 8 points of 200 characters | empty | The "Key takeaways" box above the article. Plain text |
| `coverImage` | string | `http(s)` URL | none | Cover picture. Shown at 16:9 on the card. Use a URL returned by `POST /images` where possible |
| `coverAlt` | string | 300 characters | empty | Describes the cover for people using screen readers |
| `coverPosition` | string | `"X% Y%"`, 0 to 100 | `50% 50%` | The part of the cover to keep in view when it is cropped |
| `commentsMode` | string | `open`, `approval`, `closed` | `open` | `open` shows comments at once, `approval` holds them for an admin, `closed` takes none |
| `featured` | boolean | | `false` | Pins the post to the large card at the top. This immediately unfeatures any other post, even if yours is still a draft. Use it only when asked |

An example with every field:

```json
{
  "title": "How our buggy sees the track",
  "slug": "how-our-buggy-sees-the-track",
  "excerpt": "A short tour of the perception stack.",
  "body": "## The sensors\n\nWe combine a **LiDAR** with a camera.",
  "coverImage": "https://ik.imagekit.io/example/cover.jpg",
  "coverAlt": "The buggy on the test track",
  "coverPosition": "50% 40%",
  "authors": [{ "name": "Team Asterix", "role": "Perception" }],
  "category": "Autonomy",
  "tags": ["autonomy", "lidar"],
  "takeaways": ["Two sensors cover each other's blind spots."],
  "commentsMode": "open",
  "featured": false,
  "status": "scheduled",
  "scheduledFor": "2027-01-15T09:00:00+05:30"
}
```

## Writing the body

The site renders this subset of Markdown. HTML, tables, nested lists and footnotes are not supported and show as plain text.

- Headings: `##`, `###` and `####`. Start at `##`, because the title is already the page heading. The `##` headings build the table of contents.
- Paragraphs are separated by a blank line. Single line breaks are joined.
- `**bold**`, `*italic*`, `` `code` ``, `[link text](https://example.com)`.
- Lists: `- item` or `1. item`. Quotes: `> text`. Divider: `---`.
- Images: `![description](https://...)` on its own line.
- Code blocks: three backticks on the lines before and after.
- Link and image URLs must be `http(s)` and must not contain spaces or parentheses. Percent-encode those characters.

Callouts can be `note`, `tip` or `warning`, with an optional title:

```
:::tip Check the wiring first
Most faults we saw were loose connectors.
:::
```

Polls need a question and 2 to 8 options. Each question may appear once per post, and rewording a live poll's question restarts its votes:

```
:::poll Which sensor should we add next?
- Radar
- Stereo camera
:::
```

## Uploading an image

JPEG, PNG, WebP or GIF, up to 15 MB. Send a file:

```bash
curl -X POST https://asterix-backend.onrender.com/api/blog/agent/images \
  -H "Authorization: Bearer $ASTERIX_BLOG_KEY" \
  -F "image=@cover.jpg"
```

Or send base64 in JSON: `{ "data": "<base64>", "fileName": "cover.jpg" }`.

`201 Created` returns `{ "url": "https://...", "width": 1600, "height": 900 }`. Put `url` in `coverImage` or in an image line in the body.

## Editing, publishing and scheduling

Send only what changes to `PATCH /posts/{id}`:

- Publish a draft: `{ "status": "published" }`
- Schedule: `{ "status": "scheduled", "scheduledFor": "2027-01-15T09:00:00+05:30" }`
- Take offline: `{ "status": "draft" }`
- Replace the tags: `{ "tags": ["autonomy"] }`. Arrays are replaced whole, not merged.

A scheduled post normally goes live within a minute of its time. If the server is asleep then, it goes live when the server next wakes.

`url` in a response is the public link, and is `null` until the post is live.

## Errors

Errors are JSON: `{ "error": "What went wrong", "field": "tags" }`. `field` appears when one field is at fault.

| Status | Meaning | What to do |
|---|---|---|
| 400 | A field is invalid or missing | Fix it and send again |
| 401 | The API key is missing or unknown | Check the header, then ask for a valid key |
| 404 | No post with that id was created with your key | Use `GET /posts` to find the id |
| 409 | Another post uses this slug | See below |
| 413 | The image is over 15 MB | Send a smaller one |
| 429 with a JSON `error` | More than 100 requests in 10 minutes | Wait for the seconds in the `Retry-After` header |
| 429 without JSON, usually with an `x-render-routing` header | The host refused the request before it reached the API, usually because the server is asleep | See below |
| 500, 502, 503 | Server, storage or setup problem | Wait and retry a few times, then report the `error` text |

If `POST /posts` times out, the post may still have been created. Call `GET /posts` before you send it again. If you sent it again and got `409`, the first attempt probably worked.

### When the server is asleep

The host can answer `429` with `x-render-routing: hibernate-rate-limited` instead of waking the server. This is common for requests from cloud networks, where most agents run, and retrying may not clear it. Your post was not received, so sending it again cannot create a duplicate.

1. Wait 1 minute, then request `GET https://asterix-backend.onrender.com/api/health`. It needs no key.
2. If that is also `429`, wait 2 minutes and try once more, then 4 minutes and try a last time. Do not retry faster: more requests can keep the limit in place.
3. When it returns JSON with `"status": "online"`, send your request again straight away.
4. If it still fails, stop and tell the person you work for that the server is asleep. Ask them to open that address in their own browser, which may wake it, and to tell you when it shows `"status": "online"`. Once awake, the server stays up for about 15 minutes after its last request. If their browser gets a `429` too, ask them to tell the site admin.

Do not tell the person a post is saved or scheduled until you have a `201` response with its `id`.

## Before you publish

- Publish only what the person you work for asked for. If they did not say to publish, send a draft and tell them it is waiting.
- Credit a named person only if they agreed to it. Otherwise leave `authors` out, and the post is credited to Team Asterix.
- Do not invent results, quotes or sources. Use only images the team may use.
- Set `coverAlt` whenever you set `coverImage`.
- After publishing, give the person the `url` from the response.
