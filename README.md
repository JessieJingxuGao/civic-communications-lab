# Civic Communications Lab

Research on media, political communication, civic capacity, and cross-community action.

This repository brings source-based research into readable, shareable public resources. It can grow to include new cases, comparative research, communication analysis, and civic action guides.

## Current project

**The march is over. The work is not.** — 游行结束了，问责还没有

A Chinese-language guide to the Jacky Liang case, organized by public demands, government and media accountability, and cross-community support.

- 30 selected X posts, with poster identities, specific demands, and recorded view counts; additional source links include Passengers United's English post.
- Chinese-first interface, with 30 pairs of Chinese and English sharing templates. Each post card has a language switch and a copy button that includes the original post URL. These are reader templates, not quotes from the authors.
- Six tabs beneath one shared header: government and justice, awareness and safety, media, timeline, thanks, and an appendix.
- 24 timeline events, linked evidence, a six-page downloadable PDF, and nine follow-up milestones.
- Research and X view counts were checked on **2026-12-05 at 19:14 PT**. Counts are snapshots, not live updates.
- On **2026-12-05 at 20:08 PT**, added verified X posts for Jenifer Rajkumar and Passengers United, with new view-count snapshots. Foy and NC Asian American Coalition link to their X profiles and the original video/statement; no verified case-specific X post is claimed for them.
- Original statements, reported facts, and suggested next steps are distinguished in the content. Inclusion of a post is not an endorsement of all of its author's views.

## Site

[Open the website](https://JessieJingxuGao.github.io/civic-communications-lab/)

Buildless HTML, CSS, and JavaScript, hosted with GitHub Pages. The page does not require a server, database, package install, or build step.

```sh
python3 -m http.server 4173
```

Open `http://localhost:4173`. The six tabs also support direct links, for example `#media`, `#timeline`, and `#thanks`.

## Edit content

| File | Purpose |
| --- | --- |
| `index.html` | Shared title, header, navigation, and footer |
| `site-data.json` | Posts, sources, timeline, supporters, milestones |
| `app.js` | Tab behavior and content rendering |
| `styles.css` | Responsive desktop and mobile layout |
| `assets/` | Source-attributed photographs and downloadable PDF |

Keep claim attribution, source URLs, and verification dates with updates. Do not label historical counts as current. Photographs and linked posts remain subject to their original owners' rights.

When publishing content or UI changes, update the `v=` release token on the stylesheet and app script in `index.html`. The app uses that same token for its content request so existing readers receive the new JSON with the new interface.

## Analytics

**Current status: not active.** The owner chose to publish first and add a new GA4 Measurement ID later. No analytics data is currently sent and no live traffic count is claimed.

To enable: create a **separate GA4 property and web data stream** for this site, then place its public `G-…` Measurement ID in `analytics-config.js`. Do not put OAuth tokens, service-account keys, or other secrets in this repository. Do not reuse the David Tsang site's property.

The integration is ready to record:

| Event | Meaning | Parameters |
| --- | --- | --- |
| `page_view` | One page load | Page title and clean site URL |
| `tab_click` | Navigation or header action | `tab_id` |
| `post_click` | Opens an X post | `post_id`, `tab_id`, `link_url` |
| `profile_click` | Opens an author's profile | `post_id`, `tab_id`, `link_url` |
| `source_click` | Opens a supporting source | `item_id`, `tab_id`, `link_url` |
| `pdf_download` | Clicks the PDF link | `tab_id`, `link_url` |
| `template_copy` | Successfully copies sharing text and its source URL | `post_id`, `tab_id`, `language` |

Tab switching does not reload the page or update browser history, so it does not intentionally add page views. In GA4, use these specific event names for totals; the automatically collected outbound `click` event is separate. To break down reports, register event-scoped custom dimensions for `tab_id`, `post_id`, and `item_id` before gathering data. Use Realtime/DebugView after activation to verify one page load and each interaction type. Browser blockers can prevent collection.

Local preview disables analytics. Google advertising signals and ad personalization are disabled in the tag configuration. Once enabled, a brief analytics notice appears in the footer. Template text and clipboard contents are not sent to analytics.

## Hosting

GitHub Pages publishes from the root of the `main` branch. `.nojekyll` keeps the files unchanged. All asset paths are relative so the site works at its repository URL. Only public research materials and website assets belong here.
