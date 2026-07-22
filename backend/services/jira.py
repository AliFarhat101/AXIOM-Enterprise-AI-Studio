"""
Jira Cloud integration service.

All credentials are read from environment variables — nothing is hardcoded.
This module is the single place for Jira operations; add new helpers here
(add_comment, transition_issue, attach_file, update_fields, etc.) as needed.

Required environment variables:
    JIRA_BASE_URL      e.g. https://your-org.atlassian.net
    JIRA_EMAIL         the Atlassian account email used for Basic Auth
    JIRA_API_KEY       the Atlassian API token (generated at id.atlassian.com)
    JIRA_PROJECT_KEY   e.g. MFT
"""
from __future__ import annotations

import logging
import os
from base64 import b64encode
from typing import Any

import httpx

logger = logging.getLogger(__name__)

# ── Sentinel — raised for any Jira-specific failure ───────────────────────────

class JiraError(Exception):
    """Raised when the Jira API returns an error or credentials are missing."""


# ── Helpers ───────────────────────────────────────────────────────────────────

def _base_url() -> str:
    url = os.environ.get("JIRA_BASE_URL", "").rstrip("/")
    if not url:
        raise JiraError("JIRA_BASE_URL is not set.")
    return url


def _auth_header() -> str:
    email = os.environ.get("JIRA_EMAIL", "")
    token = os.environ.get("JIRA_API_KEY", "")
    if not email or not token:
        raise JiraError("JIRA_EMAIL and/or JIRA_API_KEY are not set.")
    raw = f"{email}:{token}".encode()
    return f"Basic {b64encode(raw).decode()}"


def _project_key() -> str:
    key = os.environ.get("JIRA_PROJECT_KEY", "")
    if not key:
        raise JiraError("JIRA_PROJECT_KEY is not set.")
    return key


def _default_headers() -> dict[str, str]:
    return {
        "Authorization": _auth_header(),
        "Accept": "application/json",
        "Content-Type": "application/json",
    }


# ── Priority mapping ──────────────────────────────────────────────────────────

# Axiom priority names → Jira priority names
_PRIORITY_MAP: dict[str, str] = {
    "low":      "Low",
    "medium":   "Medium",
    "high":     "High",
    "critical": "Highest",
}


# ── Public API ────────────────────────────────────────────────────────────────

def create_issue(
    summary: str,
    description: str,
    issue_type: str = "Task",
    priority: str | None = None,
    labels: list[str] | None = None,
) -> dict[str, str]:
    """
    Create a Jira issue and return its key and browser URL.

    Args:
        summary:     Issue summary (title).
        description: Issue description (plain text; Jira stores as a text body).
        issue_type:  Jira issue type — defaults to "Task".
        priority:    Axiom priority string ("low" | "medium" | "high" | "critical").
                     Mapped to the closest Jira priority name. Omitted if None.
        labels:      Optional list of label strings. Labels must not contain spaces
                     (Jira requirement); spaces are replaced with hyphens automatically.

    Returns:
        {"key": "MFT-27", "url": "https://your-org.atlassian.net/browse/MFT-27"}

    Raises:
        JiraError: on missing credentials, HTTP errors, or unexpected responses.
    """
    base = _base_url()
    project = _project_key()

    # ── Build the issue fields payload ────────────────────────────────────────
    fields: dict[str, Any] = {
        "project":    {"key": project},
        "summary":    summary,
        "issuetype":  {"name": issue_type},
        "description": {
            "type":    "doc",
            "version": 1,
            "content": [
                {
                    "type":    "paragraph",
                    "content": [{"type": "text", "text": description}],
                }
            ],
        },
    }

    if priority:
        jira_priority = _PRIORITY_MAP.get(priority.lower())
        if jira_priority:
            fields["priority"] = {"name": jira_priority}

    if labels:
        # Jira labels must not contain spaces
        clean = [lbl.replace(" ", "-") for lbl in labels if lbl]
        if clean:
            fields["labels"] = clean

    payload: dict[str, Any] = {"fields": fields}

    # ── Call the REST API ─────────────────────────────────────────────────────
    url = f"{base}/rest/api/3/issue"
    try:
        resp = httpx.post(
            url,
            headers=_default_headers(),
            json=payload,
            timeout=15,
        )
    except httpx.RequestError as exc:
        raise JiraError(f"Network error contacting Jira: {exc}") from exc

    if resp.status_code == 401:
        raise JiraError(
            "Jira authentication failed. Check JIRA_EMAIL and JIRA_API_KEY."
        )
    if resp.status_code == 403:
        raise JiraError(
            "Jira returned 403 Forbidden. The API token may lack create-issue permission."
        )
    if not resp.is_success:
        # Surface Jira's own error messages when available
        try:
            detail = resp.json()
            msgs = detail.get("errorMessages", [])
            errs = detail.get("errors", {})
            hint = "; ".join(msgs + [f"{k}: {v}" for k, v in errs.items()])
        except Exception:
            hint = resp.text[:300]
        raise JiraError(
            f"Jira API error {resp.status_code}: {hint or 'unknown error'}"
        )

    data = resp.json()
    key = data.get("key", "")
    if not key:
        raise JiraError("Jira response missing 'key' field.")

    issue_url = f"{base}/browse/{key}"
    logger.info("Jira issue created: %s (%s)", key, issue_url)
    return {"key": key, "url": issue_url}


# ── Future operations (stubs — uncomment and implement as needed) ─────────────

# def add_comment(issue_key: str, body: str) -> dict:
#     """Add a comment to an existing issue."""
#     ...

# def transition_issue(issue_key: str, transition_name: str) -> None:
#     """Move an issue to a new status (e.g. 'In Progress', 'Done')."""
#     ...

# def update_fields(issue_key: str, fields: dict) -> None:
#     """Update arbitrary fields on an existing issue."""
#     ...

# def attach_file(issue_key: str, filename: str, content: bytes, mime: str) -> None:
#     """Attach a file to an existing issue."""
#     ...
