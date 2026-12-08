# GenLayer Portal submission: ReleaseLens V2

**Category:** Builder → Projects → Project

**Role:** Evidence-backed editorial approval for software releases

ReleaseLens turns a versioned announcement draft into multiple verifiable claims. GenLayer validators independently retrieve official, commit-pinned CPython documentation, check the document fingerprint, and review each claim against a cited excerpt. Unsupported wording blocks approval. The assigned reviewer can approve only the current, supported revision; new revisions require fresh reviews.

- [Live workspace](https://ritesh543.github.io/ReleaseLens/)
- [Project source](https://github.com/ritesh543/ReleaseLens)
- [Studionet contract](https://explorer-studio.genlayer.com/address/0xF5c0DB561De0b60C2DaAfD60Ccd7F7fEb45F77E3)
- [Reviewer walkthrough](./RELEASE-GATE.md)
- [Finalized approval](https://explorer-studio.genlayer.com/tx/0xbcb538e925866940249ecbe3bb189a281413e92c9f4a9de23f13e2f1e8415b71)
- [Machine-readable proof](../verification/studionet-v2.json)

## What changed from the first submission

The original narrow classifier is retained as an archive. V2 no longer uses paraphrased hard-coded facts as its evidence. It adds authenticated source bytes tied to official upstream commits, two supported upstream versions, a per-claim review, revision history, explicit reviewer authorization and a version-bound approval record. The live proof shows an overclaim blocked, a revised draft with two supported claims, and approval of that revision.
