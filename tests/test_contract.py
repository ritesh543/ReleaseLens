import json
from pathlib import Path

import pytest
from gltest.direct import VMContext, create_address, deploy_contract


SOURCE = Path(__file__).resolve().parents[1] / "contracts/release_lens.py"
CLAIM = "CPython 3.13 offers an optional, experimental free-threaded build."


@pytest.fixture
def env():
    vm = VMContext()
    vm.check_pickling = True
    vm.sender = create_address("release editor")
    with vm.activate():
        yield vm, deploy_contract(SOURCE, vm, sdk_version="v0.2.16")


def mock(vm, text):
    vm.clear_mocks()
    vm.mock_llm("ReleaseLens rubric", json.dumps(text))


def test_consensus_duplicate_retry_and_public_record(env):
    vm, app = env
    mock(vm, '{"verdict":"SUPPORTED"}')
    key = app.review_claim("free-threading", CLAIM)
    assert vm.run_validator()
    record = json.loads(app.get_review(key))
    assert record["verdict"] == "SUPPORTED"
    assert record["evidence"]["source"].endswith("#free-threaded-cpython")
    assert len(record["evidence_sha256"]) == 64
    mock(vm, '{"verdict":"CONTRADICTED"}')
    assert not vm.run_validator()
    vm.clear_mocks()
    assert app.review_claim("free-threading", " " + CLAIM) == key
    assert json.loads(app.list_reviews(1)) == [record]


def test_malformed_verdict_and_inputs_leave_no_review(env):
    vm, app = env
    mock(vm, '{"verdict":"SUPPORTED","verdict":"CONTRADICTED"}')
    with vm.expect_revert("editorial verdict"):
        app.review_claim("free-threading", CLAIM)
    with vm.expect_revert("supported release topic"):
        app.review_claim("unknown", CLAIM)
    with vm.expect_revert("single-line"):
        app.review_claim("jit", "One line\nA second line")
    assert json.loads(app.get_info())["review_count"] == 0
    assert app.get_review("missing") == "null"


def test_separate_authors_receive_separate_records(env):
    vm, app = env
    mock(vm, '{"verdict":"UNDOCUMENTED"}')
    draft = "This release improves performance on all laptops."
    first = app.review_claim("jit", draft)
    with vm.prank(create_address("other editor")):
        second = app.review_claim("jit", draft)
    assert first != second
    assert [item["id"] for item in json.loads(app.list_reviews(2))] == [second, first]
    with vm.expect_revert("page size"):
        app.list_reviews(0)
