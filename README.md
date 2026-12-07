# Civic Communications Lab

> **网站已迁移**：本站已迁移至 [middlewalk94 新站](https://middlewalk94.github.io/civic-communications-lab/)。此仓库仅为旧网址提供兼容跳转；后续内容更新在新组织仓库进行。现有研究数据、来源存档、图片、PDF 和 Git 历史继续保留，以下说明保留为原站记录。

Research on media, political communication, civic capacity, and cross-community action.

This repository brings source-based research into readable, shareable public resources. It can grow to include new cases, comparative research, communication analysis, and civic action guides.

## Current project

**The march is over. The work is not.** — 游行结束了，真正的工作还没有结束

A Chinese-language guide to the Jacky Liang case, organized by public demands, government and media accountability, and cross-community support.

- 106 selected X posts across two separate feeds (61 demand-focused posts and 45 cross-community posts), with poster identities, specific demands, and recorded view counts. Each has an expandable native X preview, with the summary and source link retained if embedding fails.
- A local Codex scheduled task checks all six tabs every three hours while the computer and app are running, until **2026-12-15 at 22:32 PT** (**2026-12-16 at 06:32 UTC**). New media and official statements go into the relevant existing page; `site-updates.json` records actual per-tab checks and partial failures. See `MONITORING.md`.
- Six independent pages: one continuous post feed with optional demand pills on `index.html`, a cross-community sharing feed on `thanks.html`, seven verified public petitions with signature counts and demand filters on `petitions.html`, 52 media reports and commentaries on `media.html`, the case timeline on `timeline.html`, and a 10-entry guide to your rights, public services and the duties of public institutions and elected officials (了解你的权利，认识政府职责) on `literacy.html`. The seven government follow-up milestones remain an appendix to the literacy page. The former statements-and-actions tab has been removed; `monitor.html` only redirects old links to the home page.
- The community page includes one general thank-you example in Chinese and English, each with its own copy button and accessible success/failure feedback. Preserve this user-requested example; other removed response templates stay removed.
- A date-ordered timeline with 46 events and category labels, preserved research sources and a six-page PDF archive, and seven government follow-up milestones.
- All six pages use the same compact header with the family-sourced hospital photograph. Concrete demands, accountability and action are emphasized beneath the title; a small GoFundMe text link sits below the photograph. The sharing introduction and three demands appear below the navigation, inside the first tab; the header does not repeat tab-entry buttons. Cards separate the issue, target, summary, author and actions; post previews expand on demand. Supporter summaries and the 10-entry responsibility guide use concise reader-facing copy.
- Research and X view counts were checked on **2026-12-05 at 19:14 PT**. Counts are snapshots, not live updates.
- On **2026-12-05 at 20:08 PT**, added verified X posts for Jenifer Rajkumar and Passengers United, with new view-count snapshots. No verified case-specific X post is claimed for Foy and NC Asian American Coalition. Their summaries remain on the thanks page without outbound links; the FOX5 footage is on the media page.
- Original statements, reported facts, and suggested next steps are distinguished in the content. Inclusion of a post is not an endorsement of all of its author's views.

## Site

[Open the website](https://middlewalk94.github.io/civic-communications-lab/)

Buildless HTML, CSS, and JavaScript, hosted with GitHub Pages. The page does not require a server, database, package install, or build step.

```sh
python3 -m http.server 4173
```

Open `http://localhost:4173`. The sharing page shows 61 unique demand-focused posts by default. Cross-community posts are excluded from every sharing filter and live exclusively on `thanks.html`. Six optional demand filters use pills; cards may carry more than one category. All post feeds and their filters default to descending recorded views. Readers can switch to editorial recommendation on sharing/community pages. Missing counts sort last; equal counts retain the underlying stable order. Filtering and sorting reuse existing card nodes, preserving open details; browsers supporting `moveBefore` also preserve live embed state while moving cards. The cross-community page uses one continuous feed of 45 X posts, community pill filters and view-count/recommendation sorting. Two records without verified X posts remain in a collapsed additional-support section. Filters include Jewish, Indian, Black/African-descended supporters, rider/civil-rights organizations and public/elected supporters. Community categories use documented identity or explicit community representation; Grace Chong’s video entry identifies its speaker, not the reposting account. New links such as `#filter-media` select a filter; old `#government`, `#media`, and `#awareness` links still work. Legacy `#thanks`, `#timeline`, and `#milestones` links redirect to the corresponding page.

## Edit content

| File | Purpose |
| --- | --- |
| `index.html`, `thanks.html`, `media.html`, `timeline.html`, `literacy.html`, `petitions.html` | Six static page shells with shared visual design and navigation |
| `monitor.html` | Compatibility redirect to the home page; not a content page or navigation tab |
| `monitoring.json` | Historical research archive of statements, sources and past checks; read for discovery and verification, not a separately maintained feed |
| `scripts/validate_site.py` | Pre-publication validation for the six-page site and scheduled updates |
| `scripts/validate_monitor.py` | Validation of the historical research archive when that archive is deliberately changed |
| `site-updates.json` | All-site watchlist, six-tab coverage and recent update history |
| `site-data.json` | Posts, petitions, sources, timeline, supporters, literacy guide and milestones |
| `app.js` | Page rendering, post sorting, lazy X widgets and legacy redirects |
| `styles.css` | Responsive desktop and mobile layout |
| `assets/` | Source-attributed photographs and downloadable PDF |

`recommended_post_ids` defines the optional editorial order; each `post_categories[].post_ids` array is that category’s editorial order. `thanks.groups` defines community filters; `thanks.recommended_supporter_ids` defines the single-feed recommendation order. These are editorial judgments, not calculated quality scores. For measured reach, the app reads exact `views_snapshot` values when present, otherwise the recorded `x_views_display` (including K/M abbreviations); equal counts retain recommendation order.

Keep claim attribution, source URLs, and verification dates with updates. Do not label historical counts as current. Photographs and linked posts remain subject to their original owners' rights.

When publishing UI changes, update the `v=` release token on the stylesheet and app script in all six content HTML files. The app uses that same token for its content request so existing readers receive the new JSON with the new interface. Routine data requests bypass cache.

## Analytics

**Current status: not active.** The owner chose to publish first and add a new GA4 Measurement ID later. No analytics data is currently sent and no live traffic count is claimed.

To enable: create a **separate GA4 property and web data stream** for this site, then place its public `G-…` Measurement ID in `analytics-config.js`. Do not put OAuth tokens, service-account keys, or other secrets in this repository. Do not reuse the David Tsang site's property.

The integration is ready to record:

| Event | Meaning | Parameters |
| --- | --- | --- |
| `page_view` | One page load | Page title and clean site URL |
| `nav_click` | Navigation between the six pages | `page_id`, `destination` |
| `section_click` | Jumps to a responsible institution | `page_id`, `item_id` |
| `filter_click` | Filters the sharing feed by demand | `page_id`, `filter_id`, `visible_count`, `total_count` |
| `sort_change` | Changes between editorial recommendation and recorded views | `page_id`, `sort_mode`, `filter_id` |
| `post_preview` | Opens a native X preview | `page_id`, `post_id` |
| `post_click` | Opens an X post | `post_id`, `page_id`, `link_url` |
| `source_click` | Opens a supporting source | `item_id`, `page_id`, `link_url` |

Each page load records one page view when analytics is enabled. Section jumps and preview expansion do not add page views. Legacy redirects skip analytics on the intermediate page. In GA4, use these specific event names for totals; the automatically collected outbound `click` event is separate. To break down reports, register event-scoped custom dimensions for `page_id`, `post_id`, `item_id`, and `filter_id` before gathering data. Use Realtime/DebugView after activation to verify one page load and each interaction type. Browser blockers can prevent collection.

Local preview disables analytics. Google advertising signals and ad personalization are disabled in the tag configuration. Once enabled, a brief analytics notice appears in the footer.

## Hosting

GitHub Pages publishes from the root of the `main` branch. `.nojekyll` keeps the files unchanged. All asset paths are relative so the site works at its repository URL. Only public research materials and website assets belong here.

## X previews

Native embeds load only when a reader expands “预览 X 原帖”. One official `https://platform.x.com/widgets.js` loader is shared per page; `createTweet` uses `conversation: 'none'`, `lang: 'zh-cn'`, and `dnt: true`. DNT limits personalization; loading a preview still contacts X. The interface language does not translate the original post.

A failed or blocked embed retains the author's identity, Chinese explanation, view-count snapshot, and source link; it shows a retry control instead of an indefinite spinner. The page does not automatically repost, like, or follow.

New screenshot references verified on 2026-12-05: Mario Nawfal's march video is in awareness; George / @BehizyTweets' response is in cross-community thanks. The underlying video journalist is separately linked.

Screenshot additions verified directly on X at **2026-12-05 20:38 PT**: John M. Chell, Qian Chen, Michael Novakhov, Grace Chong, and Chris McCreight. George’s existing post received an updated snapshot in that revision, when the thanks page contained 11 supporters. Chell’s reported arrest-history and political claims remain attributed to him. A10124 is a proposal about youthful-offender eligibility, not a law requiring all minors to face adult trial.

## Link placement

News articles, reporting videos and the CNN correction context are collected on `media.html`. Other pages expose only X status URLs and GoFundMe as external links; profile links, government/organization website links and PDF download links are removed from the UI. Internal page navigation and section jumps remain. Original research URLs remain in `site-data.json` for traceability.

The rights and public responsibility tab is limited to public institutions and elected officials. Private counsel, advocacy organizations and media are excluded from that tab; their separate post/supporter coverage remains elsewhere. Its appendix contains seven government actions, with NYPD language services and OVS compensation tracked under their own responsibilities.

The sharing page keeps `#posts` at the filters and post feed, below its introduction. Demand-filter deep links skip the introduction and account for the sticky navigation once.

The former statements-and-actions tab must not be restored. Its `monitoring.json` research archive remains available for source discovery, but the public interface does not load or display it. Routine updates do not need to append separate archive records. Original reporting links remain in the media tab, which stays last in navigation.

Legacy `index.html#filter-thanks` links redirect to the separate community feed. Its `#community-…` links select the matching community pill. Posts are retained in the shared data for reuse, but the sharing page always excludes IDs belonging to community supporters.

## All-tab upkeep

The existing `jacky-liang` automation maintains all six tabs every three hours, ending **2026-12-15 at 22:32 PT**. Do not extend the schedule or restore the deleted statements-and-actions tab. Every run searches beyond the existing watchlist, preserves historical posts, deduplicates new material and records actual coverage of the six tabs in `site-updates.json`. Route official and media material by purpose: demand-focused X posts to sharing, cross-community solidarity to thanks, dated actions and developments to the timeline, public responsibilities and verifiable commitments to literacy, original reporting or commentary to media, and verified petitions to petitions. Petitions use actual signature counts and dated observations, with canonical URLs, organizer and recipient attribution; sort by signatures descending and preserve failed-count snapshots. The petitions page also lists verified official contact channels separately from petitions.

The first all-tab pass, before the standalone statements tab was removed, added four demand posts, four community posts, four official records, five media articles and five timeline events; refreshed the 61 previously stored unique X posts; and added two public oversight offices plus verified bill statuses. Historical statement records remain in `monitoring.json`. Newly collected records are not necessarily newly published. Incomplete source checks remain explicit.

All page data requests bypass cache. Timeline events require ISO `sort_date` values, so new months and years sort correctly. Before publication run `scripts/validate_site.py` and `git diff --check`; validate the historical archive separately only if deliberately changing it. Do not reset verification dates without checking the corresponding source.

The scheduled pass at **2026-12-06 01:30 PT** refreshed all 45 existing post metrics and added verified demand/support posts, three reports and four timeline events. Public-source access and incomplete coverage are recorded per source in `site-updates.json`; the official-law and responsibility guide had no verified substantive change.

The scheduled pass at **2026-12-06 04:31 PT** refreshed all 57 existing post metrics, added one cross-community card with its verified parent post, and added the Cantonese/English follow-up to Greenfield’s card. It linked the existing SF vigil event to KTVU’s original post and recorded CNN’s name correction separately from the unresolved procedure wording. No new judicial or policy milestone was verified; partial coverage remains explicit in `site-updates.json`.

The **2026-12-06 07:32 PT** pass refreshed 58 existing post snapshots, added five demand posts and one community reply, and attached follow-ups to existing authors. It added two independent local reports and the verified December 1 announcement of a December 9 public-safety meeting, with the future meeting clearly distinguished from a completed event. Official proposals and unresolved judicial milestones remain unchanged; actual source coverage is in `site-updates.json`.

The **2026-12-06 10:28 PT** pass refreshed 64 existing post snapshots, added two accountability posts and one community supporter, and attached follow-ups to existing cards. Two original reports were added and one report’s metadata updated. Two historical timeline events gained new source posts; the state-legislature entry now describes the pending A6553C proposal. Partial coverage and source access results remain recorded in `site-updates.json`.

The **2026-12-06 13:38 PT** pass refreshed all 67 existing post snapshots, added two demand posts and five community-support cards, and added two reports. Two historical timeline records gained confirmed participation or supporting posts. No new judicial milestone or enacted policy was verified. Full source-level coverage and access limits are recorded in `site-updates.json`.

The **2026-12-06 16:43 PT** pass refreshed all 74 existing X snapshots and added three demand posts, three community-support cards, two reports, and the first observed fundraising milestone above $4 million. Jason’s existing card gained a new solidarity post; amNewYork’s fundraiser report was updated. No newly completed judicial or legislative change was verified. Source-by-source coverage and access limits are in `site-updates.json`.

The **2026-12-06 19:38 PT** pass refreshed all 80 existing X snapshots, added specific judicial-review and Good Samaritan bill demands, and expanded cross-community support. The timeline records the mayor’s announcement that the president agreed to family visa requests; visa issuance and arrival remain unconfirmed. The rights guide distinguishes the pending A4968 proposal from current law. Source-level coverage and limitations are in `site-updates.json`.

The **2026-12-06 22:47 PT** pass checked all 86 existing X snapshots and updated 85 changed counts. It added verified family-support and community posts, expanded existing accountability cards, and recorded the ABC advertising-exclusion call, Monterey Park activity report and consulate response. Pending legislation, visa issuance and charge upgrades remain distinct from completed actions. Source coverage and access limits are recorded in `site-updates.json`.

The **2026-12-07 01:44 PT** pass checked all 89 existing X snapshots and updated 88 changed counts. It added verified media criticism and community-support posts, recorded the foreign ministry’s public statement that representations had been made, and distinguished CNN’s new procedural explainer from the still-inaccurate older article. Source coverage and pending items remain in `site-updates.json`.

The **2026-12-07 04:43 PT** pass refreshed all 92 existing X snapshots. It added one civic-commentary post and two community-support posts, two verified media reports, and primary-source evidence for the existing foreign-ministry timeline event. The new Family Court report describes an expected appearance, not a completed hearing. AAJA became accessible; remaining source limits are recorded in `site-updates.json`.

The **2026-12-07 07:46 PT** pass obtained 94 of 95 existing X metrics; 93 changed, one was unchanged, and the failed old GoFundMe post retained its prior snapshot. Six verified X posts and four media reports were added. Four existing articles and the family-visa event were revised; the old GoFundMe card now also links the platform’s latest post. Family Court coverage remains a preview, not a verified completed hearing. Per-source limits are in `site-updates.json`.

The **2026-12-07 10:43 PT** pass obtained 100 of 101 existing X snapshots; 99 changed, one was unchanged, and the failed old GoFundMe post retained its prior count and timestamp. Five verified X posts, three reports, and three timeline events were added. Follow-ups cover Family Court proceedings and attributed charge-update reports, Malliotakis’s federal-review letter, and the fundraiser exceeding $5 million. Historical judicial entries remain intact; hearing outcomes, formal updated charging records, federal action and actual visa issuance remain tracked separately. Per-source coverage and limitations are in `site-updates.json`.

The community page is titled **联合跨社群力量**. **联署支持** (`petitions.html`) groups public petitions by demand, with organizer, recipient, observed signatures and direct links. Signature totals are snapshots, not real-time counters; they are separate from X views. Other non-media pages retain the X/GoFundMe-only external-link policy.
