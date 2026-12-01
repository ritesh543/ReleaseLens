export const name = 'ReleaseLens'
export const sourceFile = 'release_lens.py'

export async function runDemo({ write, read, author, remember, hash }) {
  const vectors = [
    ['overstated', 'Python 3.13 disables the GIL by default in the standard CPython build.', 'CONTRADICTED'],
    ['corrected', 'CPython 3.13 offers a separate, experimental free-threaded build. The standard build still uses the GIL.', 'SUPPORTED'],
  ]
  for (const [label, claim, expected] of vectors) {
    const topic = 'free-threading'
    await write(label, 'review_claim', [topic, claim])
    const review = await read('get_review', hash([author, topic, claim]))
    if (review?.verdict !== expected) throw new Error(`Expected ${expected} for ${label}, got ${review?.verdict}.`)
    remember('reviews', review, label)
  }
}
