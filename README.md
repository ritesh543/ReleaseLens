# ReleaseLens

ReleaseLens reviews CPython 3.13 announcement copy against selected facts from the official release notes. A GenLayer Intelligent Contract gives independent validators the same draft and evidence, records their normalized verdict, and links it to the exact inputs.

## Open the packaged app

```sh
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080). The bundled examples load without a wallet. Compare **Overstated draft** and **Corrected draft**. The first confuses experimental free threading with standard build behavior. The second preserves that distinction. **Verify on Studionet** checks the selected record and evidence fingerprint against finalized chain state. **Export review** saves the record as JSON.

Choose **New review**, select a release topic and enter a claim to check your own draft. A compatible EIP-1193 wallet and StudioNet test GEN are required for writes. The contract accepts 12 to 520 UTF-8 bytes on a single line. Expect **Supported**, **Contradicted**, or **Undocumented**.

## Scope

The two topics are CPython 3.13 free threading and the experimental JIT. Facts are paraphrased and pinned in [the contract](contracts/release_lens.py). The app uses those facts as its evidence for each verdict. Claims tied to later versions, other distributions, or quantitative benchmarks can require additional evidence. [Free-threading notes](https://docs.python.org/3.13/whatsnew/3.13.html#free-threaded-cpython) · [Experimental JIT notes](https://docs.python.org/3.13/whatsnew/3.13.html#an-experimental-just-in-time-jit-compiler)

An identical draft from the same wallet and topic returns its existing review ID. The contract rejects malformed model output and requires validators to match the normalized decision. Submitted claims and verdicts are public.

## Develop and verify

Use Node 22.12 or later. For the Python tests, use Python 3.12.

```sh
npm ci
npm test
npm run dev
npm run build
npm run verify:live

python3.12 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python -m pytest tests -q
genvm-lint check contracts/release_lens.py
```

For deployment, receipts and replay, see [Studionet](docs/STUDIONET.md). For contribution copy, see [PORTAL.md](docs/PORTAL.md). The static build uses relative asset paths so it can run under a GitHub Pages repository path.

The project code uses the MIT license. Inter and Space Grotesk use SIL OFL 1.1. Their font license files are in [public/licenses](public/licenses).
