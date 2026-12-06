# Civic Communications Lab

Research on media, political communication, civic capacity, and cross-community action.

This repository brings source-based research into readable, shareable public resources. It can grow to include new cases, comparative research, communication analysis, and civic action guides.

## Current project

**The march is over. The work is not.** — 游行结束了，问责还没有

A Chinese-language guide to the Jacky Liang case, organized by public demands, government and media accountability, and cross-community support.

- 37 selected X posts, with poster identities, specific demands, and recorded view counts. Each has an expandable native X preview, with the summary and source link retained if embedding fails.
- Chinese-first interface, with 37 pairs of Chinese and English sharing templates. Each post card has a language switch and a copy button that includes the original post URL. These are reader templates, not quotes from the authors.
- Four independent pages: one continuous post feed with optional demand pills on `index.html`, cross-community thanks on `thanks.html`, the case timeline on `timeline.html`, and a 15-entry guide to institutions and people on `literacy.html`. The nine follow-up milestones remain an appendix to the literacy page.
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

Open `http://localhost:4173`. The sharing page shows all 37 unique posts by default, including cross-community voices. Seven optional demand filters use pills; cards may carry more than one category. Filtering hides cards without rebuilding them, preserving loaded previews and language choices. New links such as `#filter-media` select a filter; old `#government`, `#media`, and `#awareness` links still work. Legacy `#thanks`, `#timeline`, and `#milestones` links redirect to the corresponding page.

## Edit content

| File | Purpose |
| --- | --- |
| `index.html`, `thanks.html`, `timeline.html`, `literacy.html` | Four static page shells with shared visual design and navigation |
| `site-data.json` | Posts, sources, timeline, supporters, literacy guide and milestones |
| `app.js` | Page rendering, bilingual copy controls, lazy X widgets and legacy redirects |
| `styles.css` | Responsive desktop and mobile layout |
| `assets/` | Source-attributed photographs and downloadable PDF |

Keep claim attribution, source URLs, and verification dates with updates. Do not label historical counts as current. Photographs and linked posts remain subject to their original owners' rights.

When publishing content or UI changes, update the `v=` release token on the stylesheet and app script in all four HTML files. The app uses that same token for its content request so existing readers receive the new JSON with the new interface.

## Analytics

**Current status: not active.** The owner chose to publish first and add a new GA4 Measurement ID later. No analytics data is currently sent and no live traffic count is claimed.

To enable: create a **separate GA4 property and web data stream** for this site, then place its public `G-…` Measurement ID in `analytics-config.js`. Do not put OAuth tokens, service-account keys, or other secrets in this repository. Do not reuse the David Tsang site's property.

The integration is ready to record:

| Event | Meaning | Parameters |
| --- | --- | --- |
| `page_view` | One page load | Page title and clean site URL |
| `nav_click` | Navigation between the four pages | `page_id`, `destination` |
| `section_click` | Jumps to a responsible institution | `page_id`, `item_id` |
| `filter_click` | Filters the sharing feed by demand | `page_id`, `filter_id`, `visible_count`, `total_count` |
| `post_preview` | Opens a native X preview | `page_id`, `post_id` |
| `post_click` | Opens an X post | `post_id`, `page_id`, `link_url` |
| `profile_click` | Opens an author's profile | `post_id`, `page_id`, `link_url` |
| `source_click` | Opens a supporting source | `item_id`, `page_id`, `link_url` |
| `pdf_download` | Clicks the PDF link | `page_id`, `link_url` |
| `template_copy` | Successfully copies sharing text and its source URL | `post_id`, `page_id`, `language` |

Each page load records one page view when analytics is enabled. Section jumps and preview expansion do not add page views. Legacy redirects skip analytics on the intermediate page. In GA4, use these specific event names for totals; the automatically collected outbound `click` event is separate. To break down reports, register event-scoped custom dimensions for `page_id`, `post_id`, `item_id`, and `filter_id` before gathering data. Use Realtime/DebugView after activation to verify one page load and each interaction type. Browser blockers can prevent collection.

Local preview disables analytics. Google advertising signals and ad personalization are disabled in the tag configuration. Once enabled, a brief analytics notice appears in the footer. Template text and clipboard contents are not sent to analytics.

## Hosting

GitHub Pages publishes from the root of the `main` branch. `.nojekyll` keeps the files unchanged. All asset paths are relative so the site works at its repository URL. Only public research materials and website assets belong here.

## X previews

Native embeds load only when a reader expands “预览 X 原帖”. One official `https://platform.x.com/widgets.js` loader is shared per page; `createTweet` uses `conversation: 'none'`, `lang: 'zh-cn'`, and `dnt: true`. DNT limits personalization; loading a preview still contacts X. The interface language does not translate the original post.

A failed or blocked embed retains the author's identity, Chinese explanation, view-count snapshot, source link, and bilingual sharing text; it shows a retry control instead of an indefinite spinner. The page does not automatically repost, like, or follow.

New screenshot references verified on 2026-12-05: Mario Nawfal's march video is in awareness; George / @BehizyTweets' response is in cross-community thanks. The underlying video journalist is separately linked.

Screenshot additions verified directly on X at **2026-12-05 20:38 PT**: John M. Chell, Qian Chen, Michael Novakhov, Grace Chong, and Chris McCreight. George’s existing post has an updated snapshot. New posts lead the feed; the thanks page now has 11 supporters. Chell’s reported arrest-history and political claims remain attributed to him. A10124 is a proposal about youthful-offender eligibility, not a law requiring all minors to face adult trial.
