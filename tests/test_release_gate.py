import hashlib
import json
from pathlib import Path

import pytest
from gltest.direct import VMContext, create_address, deploy_contract

ORIGINAL = Path(__file__).resolve().parents[1] / "contracts/release_lens_v2.py"
PINS = ("e434670a7f36d8c3f28a8b69551bdded96f330bd66c6d43f90ecfb2887c26f8a",
        "743c46e7b9b7232635932dfd91fad79f1262fcc253da43732735e5668bc20bc3")
FREE_QUOTE = "Free-threading requires a special build and is not enabled by default."
JIT_QUOTE = "The yes-off option builds the JIT but disables it by default."
DOC = ("\n" * 6 + FREE_QUOTE + "\n" * 47 + JIT_QUOTE + "\n").encode()
BAD = "CPython 3.13 disables the GIL by default."
GOOD = "CPython 3.13 offers an optional free-threaded build."
JIT = "The CPython 3.13 yes-off option builds the JIT but disables it by default."
URL = r"^https://raw\.githubusercontent\.com/python/cpython/60403a5409ff2c3f3b07dd2ca91a7a3e096839c7/Doc/howto/free-threading-python\.rst$"


@pytest.fixture
def environment(tmp_path):
    # Only the upstream byte fingerprint is substituted; all workflow and web verification code is real.
    source = tmp_path / "release_gate.py"
    text = ORIGINAL.read_text()
    for pin in PINS:
        text = text.replace(pin, hashlib.sha256(DOC).hexdigest())
    source.write_text(text)
    vm = VMContext()
    vm.check_pickling = True
    vm.sender = create_address("maintainer")
    with vm.activate():
        yield vm, deploy_contract(source, vm, sdk_version="v0.2.16")


def claims(first=BAD):
    return json.dumps([{"section": "free-threading", "text": first}, {"section": "jit", "text": JIT}])


def mock(vm, verdict=None, quote=FREE_QUOTE, data=DOC, status=200):
    vm.clear_mocks()
    vm.mock_web(URL, {"status": status, "body": data})
    vm.mock_web(r"/Tools/jit/README\.md$", {"status": status, "body": data})
    if verdict:
        obj = json.dumps({"verdict": verdict, "quote": quote})
        vm.mock_llm("ReleaseLens rubric v2", json.dumps(obj))


def test_revision_approval_chain_and_role_controls(environment):
    vm, app = environment
    reviewer = create_address("release reviewer")
    release = app.create_release("launch-proof", "3.13.0", str(reviewer))
    app.submit_revision(release, 0, claims())
    rev = lambda n: json.loads(app.get_revision(release, n))
    with vm.prank(reviewer), vm.expect_revert("Every claim"):
        app.approve_release(release, 1, rev(1)["digest"])
    mock(vm, "CONTRADICTED")
    assert app.review_claim(release, 1, 0) == "CONTRADICTED"
    assert vm.run_validator()
    assert rev(1)["status"] == "CHANGES_REQUESTED"
    mock(vm, "SUPPORTED")
    assert not vm.run_validator()
    with vm.prank(reviewer), vm.expect_revert("Every claim"):
        app.approve_release(release, 1, rev(1)["digest"])
    app.submit_revision(release, 1, claims(GOOD))
    assert rev(2)["findings"] == [None, None]
    with vm.expect_revert("Stale revision"):
        app.review_claim(release, 1, 1)
    assert app.review_claim(release, 2, 0) == "SUPPORTED"
    mock(vm, "SUPPORTED", JIT_QUOTE)
    assert app.review_claim(release, 2, 1) == "SUPPORTED"
    assert vm.run_validator()
    ready = rev(2)
    assert ready["status"] == "READY_FOR_APPROVAL"
    with vm.expect_revert("assigned reviewer"):
        app.approve_release(release, 2, ready["digest"])
    with vm.prank(reviewer), vm.expect_revert("fingerprint mismatch"):
        app.approve_release(release, 2, "not-the-reviewed-digest")
    with vm.prank(reviewer):
        assert app.approve_release(release, 2, ready["digest"]) == rev(2)["approval"]["digest"]
    assert rev(2)["status"] == "APPROVED"
    assert rev(2)["approval"]["finding_digests"] == [f["digest"] for f in ready["findings"]]
    app.submit_revision(release, 2, claims())
    assert rev(2)["status"] == "APPROVED"
    assert rev(3)["status"] == "IN_REVIEW"


@pytest.mark.parametrize("status,data,verdict,quote,error", [
    (503, b"", None, "", "SOURCE_UNAVAILABLE"),
    (200, b"altered", None, "", "SOURCE_HASH_MISMATCH"),
    (200, DOC, "SUPPORTED", "This fabricated citation is not in the source.", "INVALID_MODEL_RESULT"),
])
def test_evidence_failure_never_makes_claim_supported(environment, status, data, verdict, quote, error):
    vm, app = environment
    release = app.create_release("source-gate", "3.13.0", "")
    app.submit_revision(release, 0, claims())
    mock(vm, verdict, quote, data, status)
    with vm.expect_revert(error):
        app.review_claim(release, 1, 0)
    record = json.loads(app.get_revision(release, 1))
    assert record["findings"] == [None, None]
    assert record["status"] == "IN_REVIEW"


def test_other_version_and_unauthorized_revision(environment):
    vm, app = environment
    release = app.create_release("new-release", "3.14.0", "")
    with vm.expect_revert("does not match"):
        app.submit_revision(release, 0, claims())
    with vm.prank(create_address("stranger")), vm.expect_revert("maintainer"):
        app.submit_revision(release, 0, claims())
    assert len(json.loads(app.get_sources())["3.14.0"]) == 3
