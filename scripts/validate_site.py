#!/usr/bin/env python3
"""Validate relationships that recurring updates must preserve across all tabs."""
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / 'site-data.json').read_text())
updates = json.loads((ROOT / 'site-updates.json').read_text())
errors = []


def require(condition, message):
    if not condition:
        errors.append(message)


def unique(records, label):
    ids = [item['id'] for item in records]
    require(len(ids) == len(set(ids)), label + ': duplicate IDs')
    return set(ids)


def timestamp(value, label):
    try:
        parsed = datetime.fromisoformat(value.replace('Z', '+00:00'))
        require(parsed.utcoffset() is not None, label + ': timezone required')
        require(parsed <= datetime.now(timezone.utc), label + ': future check time')
    except (ValueError, TypeError, AttributeError):
        errors.append(label + ': invalid timestamp')


post_ids = unique(data['posts'], 'posts')
for post in data['posts']:
    match = re.fullmatch(r'https://x\.com/([^/]+)/status/(\d+)', post['url'])
    require(bool(match) and match.group(2) == post['id'], 'Invalid X URL: ' + post['id'])
    require(bool(match) and match.group(1).lower() == post['handle'].lower(), 'Wrong author: ' + post['id'])
    for field in ('title', 'detail', 'role', 'metrics_checked'):
        require(bool(post.get(field)), post['id'] + ': missing ' + field)
    if post.get('views_snapshot') is not None:
        require(type(post['views_snapshot']) is int and post['views_snapshot'] >= 0, 'Invalid views: ' + post['id'])

supporters = data['thanks']['supporters']
supporter_ids = unique(supporters, 'supporters')
community = {s['post_id'] for s in supporters if s.get('post_id')}
require(community <= post_ids, 'Community references missing posts')
require(len(community) == sum(bool(s.get('post_id')) for s in supporters), 'Duplicate community post')
ranked = data['thanks']['recommended_supporter_ids']
require(set(ranked) == supporter_ids and len(ranked) == len(supporter_ids), 'Community ranking incomplete')
grouped = set()
for group in data['thanks']['groups']:
    require(set(group['supporter_ids']) <= supporter_ids, 'Unknown supporter in ' + group['id'])
    grouped.update(group['supporter_ids'])
require(grouped == supporter_ids, 'Ungrouped supporter')
sharing = post_ids - community
ranked = data['recommended_post_ids']
require(set(ranked) == sharing and len(ranked) == len(sharing), 'Sharing ranking missing/duplicate/community posts')
classified = set()
for category in data['post_categories']:
    ids = category['post_ids']
    require(set(ids) <= sharing and len(ids) == len(set(ids)), 'Invalid category: ' + category['id'])
    classified.update(ids)
require(classified == sharing, 'Sharing posts without a demand category')
require(data['meta']['post_count'] == len(post_ids), 'Wrong total post count')
require(data['meta']['share_post_count'] == len(sharing), 'Wrong sharing count')
require(data['meta']['community_post_count'] == len(community), 'Wrong community count')
events = [event for group in data['timeline']['groups'] for event in group['events']]
unique(events, 'timeline')
for event in events:
    try:
        datetime.strptime(event['sort_date'], '%Y-%m-%d')
    except (KeyError, ValueError, TypeError):
        errors.append('Timeline needs ISO sort_date: ' + event['id'])
articles = [article for group in data['media_coverage']['groups'] for article in group['articles']]
unique(articles, 'media')
require(len({a['url'] for a in articles}) == len(articles), 'Duplicate media article URL')
require(data['meta']['timeline_event_count'] == len(events), 'Wrong timeline count')
require(data['meta']['milestone_count'] == len(data['milestones']), 'Wrong milestone count')
petitions = data['petitions']['items']
unique(petitions, 'petitions')
require(len({p['url'] for p in petitions}) == len(petitions), 'Duplicate petition URL')
require(data['meta']['petition_count'] == len(petitions), 'Wrong petition count')
petition_categories = unique(data['petitions']['categories'], 'petition categories')
for petition in petitions:
    pid = petition['id']
    for field in ('title', 'original_title', 'organizer', 'recipient', 'summary', 'platform', 'signature_as_of'):
        require(bool(petition.get(field)), pid + ': missing ' + field)
    link = urlparse(petition['url'])
    require(link.scheme == 'https' and bool(link.netloc) and bool(link.path) and not link.fragment, pid + ': invalid petition URL')
    if link.netloc in ('change.org', 'www.change.org'):
        require(link.netloc == 'www.change.org' and link.path.startswith('/p/') and not link.query, pid + ': noncanonical Change.org URL')
    require(bool(petition['category_ids']) and set(petition['category_ids']) <= petition_categories, pid + ': invalid categories')
    count = petition.get('signature_count')
    require(count is None or (type(count) is int and count >= 0), pid + ': invalid signature count')
    timestamp(petition['signatures_checked_at'], pid)
    require(petition['status'] in ('open', 'closed'), pid + ': invalid petition status')

pages = {item['id'] for item in data['navigation']}
require(pages == {'share', 'thanks', 'petitions', 'timeline', 'literacy', 'media'}, 'Wrong tab set')
require(data['navigation'][-1]['id'] == 'media', 'Media must be last tab')
require(data['meta']['layout']['page_count'] == len(pages), 'Wrong page count')
versions = set()
for page in data['navigation']:
    text = (ROOT / page['href']).read_text()
    require('href="monitor.html"' not in text, 'Retired tab linked from ' + page['href'])
    versions.update(re.findall(r'(?:app\.js|styles\.css)\?v=([^"\s]+)', text))
require(len(versions) == 1, 'Page release tokens disagree')
require(set(updates['tab_checks']) == pages, 'Missing tab check record')
for tab, check in updates['tab_checks'].items():
    require(check['status'] in ('checked', 'partial', 'unavailable'), 'Invalid check status: ' + tab)
    timestamp(check['checked_at'], tab)
    require(bool(check['note']), 'Missing coverage note: ' + tab)
    require(bool(check['checked_urls']), 'Missing evidence scope: ' + tab)
require(len(updates['runs']) <= 20, 'Too many run logs')
for run in updates['runs']:
    require(set(run['tabs']) == set(run.get('scope_tabs', pages)), 'Run lacks a tab from its recorded scope')
    timestamp(run['completed_at'], 'run')

if errors:
    raise SystemExit('\n'.join(errors))
print('Site data valid: %d sharing posts, %d community posts, %d timeline events, %d petitions, %d tab checks.' %
      (len(sharing), len(community), len(events), len(petitions), len(pages)))
