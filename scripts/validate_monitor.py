#!/usr/bin/env python3
"""Validate the public monitor's data before publishing. Python stdlib only."""

import argparse
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit


KINDS = {"official", "agency", "media"}
ACTIONS = {"support", "criticism", "commitment", "action", "report"}
RUN_STATUSES = {"ok", "partial", "error"}
TOLERANCE = timedelta(minutes=10)
POST_PATH = re.compile(r"^/([A-Za-z0-9_]{1,15})/status/([1-9][0-9]{0,19})/?$")


class Validator:
    def __init__(self):
        self.errors = []
        self.now = datetime.now(timezone.utc)

    def error(self, path, message):
        self.errors.append(f"{path}: {message}")

    def obj(self, value, path):
        if not isinstance(value, dict):
            self.error(path, "must be an object")
            return {}
        return value

    def array(self, value, path, nonempty=False):
        if not isinstance(value, list):
            self.error(path, "must be an array")
            return []
        if nonempty and not value:
            self.error(path, "must not be empty")
        return value

    def text(self, value, path):
        if not isinstance(value, str) or not value.strip():
            self.error(path, "must be nonempty text")
            return ""
        return value

    def enum(self, value, choices, path):
        if not isinstance(value, str) or value not in choices:
            self.error(path, f"must be one of {', '.join(sorted(choices))}")

    def date(self, value, path, nullable=False):
        if value is None and nullable:
            return None
        if not isinstance(value, str):
            self.error(path, "must be an ISO 8601 UTC timestamp" + (" or null" if nullable else ""))
            return None
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            parsed = None
        if parsed is None or "T" not in value or parsed.tzinfo is None or parsed.utcoffset() != timedelta(0):
            self.error(path, "must be an ISO 8601 UTC timestamp (Z or +00:00)")
            return None
        if parsed > self.now + TOLERANCE:
            self.error(path, "is more than 10 minutes in the future")
        return parsed

    def unique_strings(self, value, path, nonempty=False):
        result = self.array(value, path, nonempty)
        seen = set()
        for i, item in enumerate(result):
            text = self.text(item, f"{path}[{i}]")
            if text in seen:
                self.error(path, f"duplicate value {text!r}")
            seen.add(text)
        return seen - {""}

    def references(self, value, valid, path, nonempty=False):
        refs = self.unique_strings(value, path, nonempty)
        for ref in refs - valid:
            self.error(path, f"unknown reference {ref!r}")
        return refs

    def records(self, value, path, nonempty=False):
        rows = self.array(value, path, nonempty)
        records, ids = [], set()
        for i, value in enumerate(rows):
            row_path = f"{path}[{i}]"
            row = self.obj(value, row_path)
            identifier = self.text(row.get("id"), row_path + ".id")
            if identifier in ids:
                self.error(row_path + ".id", "duplicate ID")
            if identifier:
                ids.add(identifier)
            records.append((row, row_path))
        return records, ids

    def validate(self, data):
        data = self.obj(data, "root")
        if type(data.get("schema_version")) is not int or data["schema_version"] != 1:
            self.error("schema_version", "must be integer 1")
        meta = self.obj(data.get("meta"), "meta")
        for key in ("title", "subtitle", "check_note"):
            self.text(meta.get(key), "meta." + key)
        if type(meta.get("interval_hours")) is not int or meta["interval_hours"] != 3:
            self.error("meta.interval_hours", "must be integer 3")
        if type(meta.get("schedule_active")) is not bool:
            self.error("meta.schedule_active", "must be a boolean")
        self.enum(meta.get("status"), RUN_STATUSES, "meta.status")
        self.date(meta.get("last_attempt_at"), "meta.last_attempt_at")
        self.date(meta.get("last_checked_at"), "meta.last_checked_at")

        sources, source_ids = self.records(data.get("sources"), "sources", nonempty=True)
        for source, path in sources:
            self.text(source.get("name"), path + ".name")
            self.text(source.get("note"), path + ".note")
            self.enum(source.get("kind"), KINDS, path + ".kind")
            handles = self.unique_strings(source.get("handles"), path + ".handles")
            for handle in handles:
                if not re.fullmatch(r"@?[A-Za-z0-9_]{1,15}", handle):
                    self.error(path + ".handles", f"invalid X handle {handle!r}")
            queries = self.unique_strings(source.get("queries"), path + ".queries")
            if not handles and not queries:
                self.error(path, "must supply at least one handle or search query")
            status = source.get("status")
            self.enum(status, {"checked", "pending", "unavailable"}, path + ".status")
            self.date(source.get("last_checked_at"), path + ".last_checked_at", nullable=status != "checked")
            if "last_checked_at" not in source:
                self.error(path + ".last_checked_at", "is required; use null if never checked")
        if meta.get("status") == "ok" and any(row.get("status") != "checked" for row, _ in sources):
            self.error("meta.status", "cannot be ok while any monitored source is pending or unavailable")

        entries, entry_ids = self.records(data.get("entries"), "entries")
        for entry, path in entries:
            for key in ("name", "handle", "role", "title", "summary", "target", "follow_up"):
                self.text(entry.get(key), path + "." + key)
            identifier = entry.get("id")
            if not isinstance(identifier, str) or not re.fullmatch(r"[1-9][0-9]{0,19}", identifier):
                self.error(path + ".id", "must be the X status ID as a numeric string")
            url = self.text(entry.get("url"), path + ".url")
            try:
                parts = urlsplit(url)
                match = POST_PATH.fullmatch(parts.path)
                valid_url = parts.scheme == "https" and parts.netloc.lower() in {"x.com", "www.x.com", "twitter.com", "www.twitter.com"}
            except ValueError:
                match, valid_url = None, False
            if not valid_url or not match:
                self.error(path + ".url", "must be a direct HTTPS X status URL")
            else:
                if match.group(2) != identifier:
                    self.error(path + ".url", "status ID does not match entry ID")
                handle = entry.get("handle")
                if not isinstance(handle, str) or match.group(1).lower() != handle.lstrip("@").lower():
                    self.error(path + ".handle", "does not match the status URL's author handle")
            self.enum(entry.get("kind"), KINDS, path + ".kind")
            self.enum(entry.get("action_type"), ACTIONS, path + ".action_type")
            published = self.date(entry.get("published_at"), path + ".published_at")
            verified = self.date(entry.get("verified_at"), path + ".verified_at")
            if published and verified and published > verified + TOLERANCE:
                self.error(path + ".verified_at", "cannot precede publication")
            views = entry.get("views")
            if "views" not in entry or (views is not None and (type(views) is not int or views < 0)):
                self.error(path + ".views", "must be a nonnegative integer, or null when unavailable")
            metrics = self.date(entry.get("metrics_checked_at"), path + ".metrics_checked_at", nullable=True)
            if "metrics_checked_at" not in entry:
                self.error(path + ".metrics_checked_at", "is required; use null when unavailable")
            if views is not None and metrics is None:
                self.error(path + ".metrics_checked_at", "a measured view count requires its observation timestamp")
            if metrics and published and metrics < published - TOLERANCE:
                self.error(path + ".metrics_checked_at", "cannot precede publication")
            self.references(entry.get("source_ids"), source_ids, path + ".source_ids", nonempty=True)
            if "related_post_ids" in entry:
                related = self.references(entry["related_post_ids"], entry_ids, path + ".related_post_ids")
                if isinstance(identifier, str) and identifier in related:
                    self.error(path + ".related_post_ids", "cannot reference itself")
            if "evidence_urls" in entry:
                for evidence in self.unique_strings(entry["evidence_urls"], path + ".evidence_urls"):
                    try:
                        parsed = urlsplit(evidence)
                        valid = parsed.scheme == "https" and bool(parsed.netloc) and parsed.username is None and parsed.password is None
                    except ValueError:
                        valid = False
                    if not valid:
                        self.error(path + ".evidence_urls", "all evidence URLs must use HTTPS")

        runs = self.array(data.get("runs"), "runs")
        if len(runs) > 20:
            self.error("runs", "keep only the latest 20 runs")
        for i, value in enumerate(runs):
            path = f"runs[{i}]"
            run = self.obj(value, path)
            started = self.date(run.get("attempted_at"), path + ".attempted_at")
            completed = self.date(run.get("completed_at"), path + ".completed_at", nullable=True)
            if "completed_at" not in run:
                self.error(path + ".completed_at", "is required; use null for an incomplete run")
            if started and completed and completed < started:
                self.error(path + ".completed_at", "cannot precede attempted_at")
            self.enum(run.get("status"), RUN_STATUSES, path + ".status")
            checked_ids = self.references(run.get("checked_source_ids"), source_ids, path + ".checked_source_ids")
            self.references(run.get("new_entry_ids"), entry_ids, path + ".new_entry_ids")
            self.text(run.get("note"), path + ".note")
            if run.get("status") == "ok" and (not checked_ids or not completed):
                self.error(path + ".status", "an ok run needs checked sources and a completion timestamp")
        return self.errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", type=Path, default=Path(__file__).resolve().parents[1] / "monitoring.json")
    args = parser.parse_args()
    try:
        data = json.loads(args.path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        print(f"Unable to read {args.path}: {exc}", file=sys.stderr)
        return 1
    errors = Validator().validate(data)
    if errors:
        print("Monitoring validation failed:\n" + "\n".join(f"- {error}" for error in errors), file=sys.stderr)
        return 1
    print(f"Monitoring data valid: {len(data['sources'])} sources, {len(data['entries'])} posts, {len(data['runs'])} runs.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
