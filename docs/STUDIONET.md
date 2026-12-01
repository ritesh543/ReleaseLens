# GenLayer Studionet

Contract `0x54cB749F8637f359F4eC35aD136829238A11B486` on chain ID `61999`.
Deployed through GenLayer Studio's hosted RPC with a disposable, faucet-funded test account. The deployed source matches the SHA-256 fingerprint in the bundled report. [Open in Studio](https://studio.genlayer.com/contracts?import-contract=0x54cB749F8637f359F4eC35aD136829238A11B486) · [View in Explorer](https://explorer-studio.genlayer.com/address/0x54cB749F8637f359F4eC35aD136829238A11B486)

## Finalized demonstration

- [Contract deployment](https://explorer-studio.genlayer.com/tx/0x14e5ea04593c5cfc0fe0eff8e733e691aebb7667755eb5d541afc1337a38a3c8)
- [Overstated draft review](https://explorer-studio.genlayer.com/tx/0x93b2658a779a79695de0558a515a18e971eacd2a63d575f2cf6689a5f207abfb)
- [Corrected draft review](https://explorer-studio.genlayer.com/tx/0xc032fd3339ec3fc5dbf72a5cabc8b6d3c1ea372705bc7e401d42a49cb5982a83)

[Complete receipt and record data](../verification/studionet.json)

## Replay the deployment

Use Node 22.12 or later and run `npm ci`. The first command deploys a fresh copy and runs the bundled cases. The second reads the checked-in deployment and compares contract code, records, fingerprints and receipts.

```sh
node scripts/studionet-demo.mjs local-deployment
npm run verify:live
```

The demo script creates a disposable wallet and saves transaction progress in its output directory. Keep `wallet.private.json` local. Re-run with the same output directory to resume, or add `--deploy-only` after the directory argument for deployment alone. In an environment that requires an HTTPS proxy, Node 24 can use `node --use-env-proxy` for both scripts.

To deploy using the Studio editor, upload `contracts/release_lens.py`, open it and select Deploy. The constructor takes no arguments. Append `?contract=0x...` to your app URL to work with a different Studionet deployment. [Studio deployment guide](https://docs.genlayer.com/developers/intelligent-contracts/tools/genlayer-studio/deploying-contract)
