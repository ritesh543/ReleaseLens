# ReleaseLens

ReleaseLens is an editorial approval gate for software announcements. It checks the claims in a versioned release draft against official, content-pinned documentation and requires reviewer sign-off on the exact verified revision.

**Studionet:** [contract in Explorer](https://explorer-studio.genlayer.com/address/0xF5c0DB561De0b60C2DaAfD60Ccd7F7fEb45F77E3) · [GenLayer Studio](https://studio.genlayer.com/contracts?import-contract=0xF5c0DB561De0b60C2DaAfD60Ccd7F7fEb45F77E3) · [deployment proof and walkthrough](docs/RELEASE-GATE.md)

## Open the app

[Live ReleaseLens workspace](https://ritesh543.github.io/ReleaseLens/). To run the same build locally:

```sh
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080). The demo reads finalized records without a wallet. Compare revisions in the release workspace, inspect a cited excerpt and export the decision as an audit JSON file. To create a release or write a transaction through the app, connect an EIP-1193 wallet with Studionet test GEN. Studio can also test the contract with its built-in test account.

## Editorial workflow

1. **Create a release** against a supported upstream version; optionally assign a separate reviewer address.
2. **Submit a revision** with two to six material claims. Each references an official topic supported for that upstream version.
3. **Verify each claim.** The GenLayer leader and agreeing validators retrieve the version-pinned source independently, verify its SHA-256 and judge the claim against the selected excerpt. Contradicted or undocumented claims block approval. Fetch failures, hash mismatches, invalid citations and lack of consensus never grant approval.
4. **Approve the exact revision.** The assigned reviewer can approve only after every claim is supported. A new revision starts over and does not inherit findings or approval. Previous revisions remain publicly inspectable.

Supported inputs are CPython 3.13.0 and 3.14.0, with official docs for free threading, JIT, template strings and multiple interpreters, depending on the selected version. Pins are under the official `python/cpython` repository, not assertions embedded in the contract. This is an editorial sign-off record, not an automatic publisher, and does not check assertions outside the selected excerpts. Drafts are public; never submit confidential copy.

## Develop and verify

Use Node 22.12+ and Python 3.12.

```sh
npm ci
npm test
npm run build
npm run dev
npm run verify:live

python3.12 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python -m pytest tests -q
genvm-lint check contracts/release_lens_v2.py
```

[Original V1 deployment](docs/STUDIONET.md) is retained for review history. The app links to the V1 workspace at `legacy.html`. The project code is MIT-licensed; bundled Inter and Space Grotesk fonts are SIL OFL 1.1 (see `public/licenses`). Pinned CPython source documents and any excerpts are from the upstream project under its [license](https://docs.python.org/3/license.html).
