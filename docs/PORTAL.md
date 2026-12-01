# GenLayer Portal submission

**Contribution type**  
Builder → Projects → Project

**Project name**  
ReleaseLens

**Suggested primary tag and topics**  
Other → Developer Tools, Release Documentation

**Logo**  
ReleaseLens lens mark in the app. Standalone PNG pending.

**One-liner**  
ReleaseLens checks launch claims against official CPython 3.13 release notes and saves a verifiable GenLayer review.

**Description**  
ReleaseLens helps software maintainers catch launch claims that overstate feature availability or confuse optional builds with defaults. A GenLayer Intelligent Contract gives independent validators the same draft and selected release evidence. The contract records a normalized verdict, the cited documentation and its evidence fingerprint. Readers can inspect finalized examples, verify records and export a review as JSON.

**How-to**

1. Open **Overstated draft** and compare the default-GIL claim with the source notes.
2. Open **Corrected draft** to inspect wording that distinguishes the standard and free-threaded builds.
3. Select **Verify on Studionet** or **Export review**.
4. Use **New review** with a funded Studionet wallet to check another claim.

**Expected verification outcome**  
The default-GIL claim is **Contradicted**. The corrected wording is **Supported**. Both bundled examples match their finalized Studionet records and evidence fingerprints.

**Contract link**  
[Studionet Explorer](https://explorer-studio.genlayer.com/address/0x54cB749F8637f359F4eC35aD136829238A11B486) · [GenLayer Studio](https://studio.genlayer.com/contracts?import-contract=0x54cB749F8637f359F4eC35aD136829238A11B486)

**Website and GitHub**  
Add the actual public demo and repository URLs after publishing. The ZIP includes the source and static build.

**Supporting evidence**  
Source and proof are in `contracts/release_lens.py` and `verification/studionet.json`.

- [Contract deployment](https://explorer-studio.genlayer.com/tx/0x14e5ea04593c5cfc0fe0eff8e733e691aebb7667755eb5d541afc1337a38a3c8)
- [Overstated draft review](https://explorer-studio.genlayer.com/tx/0x93b2658a779a79695de0558a515a18e971eacd2a63d575f2cf6689a5f207abfb)
- [Corrected draft review](https://explorer-studio.genlayer.com/tx/0xc032fd3339ec3fc5dbf72a5cabc8b6d3c1ea372705bc7e401d42a49cb5982a83)

**Demo video**  
Optional.
