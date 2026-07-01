"""Molvix AI - Backend regression smoke tests

Scope (iteration 3): confirm codebase deploy-readiness after platform-side Mongo
user rotation failure. No app-code changes expected; this is a lightweight
regression run against the preview backend.

Endpoints covered:
  GET  /api/catalog
  GET  /api/search
  POST /api/notebook  (CRUD)
  POST /api/chat/stream (SSE)
  POST /api/reagent/prepare
  POST /api/report/pdf
"""
from __future__ import annotations

import json
import os

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or "https://ai-lab-workspace.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Catalog ----------
class TestCatalog:
    def test_catalog_shape(self, api_client):
        r = api_client.get(f"{API}/catalog", timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "calculators" in data and "protocols" in data
        assert len(data["calculators"]) == 5, f"expected 5 calculators, got {len(data['calculators'])}"
        assert len(data["protocols"]) == 4, f"expected 4 protocols, got {len(data['protocols'])}"
        # sanity: slugs unique + fields present
        slugs = {c["slug"] for c in data["calculators"]}
        assert "molarity" in slugs and "reagent-prep" in slugs
        for c in data["calculators"]:
            assert {"slug", "name", "purpose", "category", "tags"} <= set(c.keys())


# ---------- Search ----------
class TestSearch:
    def test_search_molar_returns_results(self, api_client):
        r = api_client.get(f"{API}/search", params={"q": "molar"}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "results" in data
        assert len(data["results"]) >= 1
        # molarity calculator should match on 'molar'
        assert any("molar" in (item.get("name", "") + " " + " ".join(item.get("tags", []))).lower()
                   for item in data["results"])

    def test_search_empty_query_returns_empty(self, api_client):
        r = api_client.get(f"{API}/search", params={"q": ""}, timeout=30)
        assert r.status_code == 200, r.text
        assert r.json() == {"results": []}


# ---------- Notebook CRUD (touches Mongo) ----------
class TestNotebookCRUD:
    created_id: str = ""

    def test_notebook_create(self, api_client):
        payload = {
            "type": "note",
            "title": "TEST_regression_entry",
            "content": {"body": "iteration 3 smoke test"},
        }
        r = api_client.post(f"{API}/notebook", json=payload, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["title"] == payload["title"]
        assert data["type"] == "note"
        assert data["content"] == payload["content"]
        assert isinstance(data.get("id"), str) and len(data["id"]) > 0
        assert "created_at" in data
        TestNotebookCRUD.created_id = data["id"]

    def test_notebook_list_contains_created(self, api_client):
        assert TestNotebookCRUD.created_id, "prior create must succeed"
        r = api_client.get(f"{API}/notebook", timeout=30)
        assert r.status_code == 200, r.text
        entries = r.json().get("entries", [])
        assert any(e.get("id") == TestNotebookCRUD.created_id for e in entries), \
            "created entry not found in list"
        # ensure no leaking _id
        assert all("_id" not in e for e in entries)

    def test_notebook_get_by_id(self, api_client):
        assert TestNotebookCRUD.created_id
        r = api_client.get(f"{API}/notebook/{TestNotebookCRUD.created_id}", timeout=30)
        assert r.status_code == 200, r.text
        doc = r.json()
        assert doc["id"] == TestNotebookCRUD.created_id
        assert doc["title"] == "TEST_regression_entry"

    def test_notebook_delete_and_verify(self, api_client):
        assert TestNotebookCRUD.created_id
        r = api_client.delete(f"{API}/notebook/{TestNotebookCRUD.created_id}", timeout=30)
        assert r.status_code == 200, r.text
        assert r.json().get("deleted") == 1
        # verify removed
        r2 = api_client.get(f"{API}/notebook/{TestNotebookCRUD.created_id}", timeout=30)
        assert r2.status_code == 404


# ---------- Chat stream (SSE) ----------
class TestChatStream:
    def test_chat_stream_sse_events(self, api_client):
        payload = {"message": "Say hello in 3 words."}
        with requests.post(
            f"{API}/chat/stream", json=payload,
            stream=True, timeout=90,
            headers={"Content-Type": "application/json"},
        ) as r:
            assert r.status_code == 200, r.text
            ct = r.headers.get("content-type", "")
            assert "text/event-stream" in ct, f"unexpected content-type: {ct}"

            saw_session = False
            saw_delta = False
            saw_done = False
            session_id = None
            # read up to ~60 seconds of stream lines
            for raw in r.iter_lines(decode_unicode=True):
                if raw is None:
                    continue
                line = raw.strip()
                if not line:
                    continue
                if line.startswith("event: session"):
                    saw_session = True
                elif line.startswith("event: done"):
                    saw_done = True
                elif line.startswith("data:"):
                    payload_str = line[len("data:"):].strip()
                    try:
                        obj = json.loads(payload_str)
                    except Exception:
                        continue
                    if "session_id" in obj:
                        session_id = obj["session_id"]
                    if "delta" in obj:
                        saw_delta = True
                if saw_session and saw_delta and saw_done:
                    break

            assert saw_session, "missing session event"
            assert saw_delta, "missing delta data"
            assert saw_done, "missing done event"
            assert session_id and isinstance(session_id, str)


# ---------- Reagent Prep ----------
class TestReagentPrepare:
    def test_reagent_pbs(self, api_client):
        r = api_client.post(
            f"{API}/reagent/prepare",
            json={"prompt": "Prepare 100 mL of 1x PBS from 10x stock"},
            timeout=120,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert "reagent" in data
        assert "components" in data and isinstance(data["components"], list)
        assert "procedure" in data and isinstance(data["procedure"], list)
        assert len(data["procedure"]) >= 1


# ---------- PDF ----------
class TestReportPDF:
    def test_report_pdf_binary(self, api_client):
        payload = {
            "title": "TEST Regression Report",
            "author": "Molvix Tester",
            "objective": "Smoke test PDF generation",
            "procedure": "Step 1\nStep 2",
            "results": "OK",
        }
        r = api_client.post(f"{API}/report/pdf", json=payload, timeout=60)
        assert r.status_code == 200, r.text
        assert r.headers.get("content-type", "").startswith("application/pdf")
        assert r.content[:4] == b"%PDF", f"not a PDF, starts with {r.content[:8]!r}"
        assert len(r.content) > 500


# ---------- Mongo init inspection (code-level check) ----------
class TestMongoInit:
    def test_mongo_client_uses_no_explicit_authmechanism(self):
        with open("/app/backend/server.py", "r") as f:
            src = f.read()
        assert "AsyncIOMotorClient(MONGO_URL)" in src, \
            "expected AsyncIOMotorClient(MONGO_URL) with no explicit authMechanism"
        # ensure no SCRAM-SHA-1 hardcoded
        assert "SCRAM-SHA-1" not in src
        assert "authMechanism" not in src
