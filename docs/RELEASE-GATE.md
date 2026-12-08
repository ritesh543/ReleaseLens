# ReleaseLens V2 proof on GenLayer Studionet

- Network: **Studionet**, chain ID **61999**
- Contract: [Explorer](https://explorer-studio.genlayer.com/address/0xF5c0DB561De0b60C2DaAfD60Ccd7F7fEb45F77E3) · [Open in GenLayer Studio](https://studio.genlayer.com/contracts?import-contract=0xF5c0DB561De0b60C2DaAfD60Ccd7F7fEb45F77E3)
- Deployment used Studio's built-in faucet-funded test account in **Normal (Full Consensus)** mode.
- Release ID: `4c6bcb6db0553b4afa3521f9` · CPython 3.14.0 · `cpython-314-launch`
- [Complete proof records](../verification/studionet-v2.json) · [Contract source](../contracts/release_lens_v2.py)

## Two revisions, two different outcomes

[Open the live release workspace](https://ritesh543.github.io/ReleaseLens/?release=4c6bcb6db0553b4afa3521f9). Use the revision selector to compare both finalized records without a wallet.

1. [Revision 1](https://explorer-studio.genlayer.com/tx/0x079d00c92fc86335e88640fa7abb689f80d9e581f4f61a9fe9f79b07f30e7dd8) says t-strings return plain strings. The contract independently fetched the pinned CPython documentation, checked its exact SHA-256, and recorded [Contradicted](https://explorer-studio.genlayer.com/tx/0xef121d9c6da3bede6559886781a6cf59abfc4b5dd4aa211827e6346f250c0ae2). Revision 1 remains **Changes requested**.
2. [Revision 2](https://explorer-studio.genlayer.com/tx/0xe67ce5ec7b023e77d12fe4a137d85df8b8778d668a9e6a4e0312a18f47714001) corrects the t-string wording and keeps a second statement about multiple interpreters. The two reviews succeeded against [template string documentation](https://explorer-studio.genlayer.com/tx/0x6d89a1bed77283cfeeff37874f26be64e8e2a64e2ee58e0c941bc34cef9a6f03) and [multiple-interpreter documentation](https://explorer-studio.genlayer.com/tx/0x013cd3673badd264b4010171a7afead4f5f6494b2324cb44e355d4935a871abb). The [first attempt on the second claim](https://explorer-studio.genlayer.com/tx/0x9bc67224a13792d770f9fbbe45bba0eae8bf0b63a3d89a2d6852ca63917029af) rolled back because the model output did not validate; it granted no approval. A new full-consensus review succeeded without changing the claim.
3. The assigned reviewer [approved revision 2](https://explorer-studio.genlayer.com/tx/0xbcb538e925866940249ecbe3bb189a281413e92c9f4a9de23f13e2f1e8415b71), bound to revision SHA-256 `fc1fd38ed21678743fb31b3c5d8fcd2155145dea2b97dc0330a53c607f8cdca9` and both finding fingerprints. Revision 1 did not inherit approval.

Run `npm run verify:live` to match the current deployed source, fetch and hash the official documents again, check the cited line ranges and fingerprints, and verify the finalized transaction results.

## What “verified source” means here

Each source points to a full commit in the official CPython repository, a fixed document path and an expected SHA-256 of the exact bytes. The contract independently re-fetches and checks the source inside the validator review. The content pin does not make the model infallible; review results can be unavailable, and the app does not publish announcements. Source excerpts should be interpreted in their pinned versions rather than applied to future releases.
