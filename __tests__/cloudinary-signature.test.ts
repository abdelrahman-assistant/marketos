import { describe, expect, it } from 'vitest'
import { buildCloudinaryDestroySignature } from '@/lib/cloudinary'

describe('buildCloudinaryDestroySignature', () => {
  it('produces the SHA-1 signature Cloudinary expects', async () => {
    const signature = await buildCloudinaryDestroySignature(
      'my-workspace/my-image',
      '1626888000',
      'secret',
    )
    const expected = '66f9cdb6985f552d4f4e19f22ac156993df6df55'
    expect(signature).toBe(expected)
    expect(signature).toMatch(/^[0-9a-f]{40}$/)
  })

  it('changes when the public id or timestamp changes', async () => {
    const base = await buildCloudinaryDestroySignature('asset-1', '100', 's')
    const otherId = await buildCloudinaryDestroySignature('asset-2', '100', 's')
    const otherTime = await buildCloudinaryDestroySignature('asset-1', '101', 's')
    expect(base).not.toBe(otherId)
    expect(base).not.toBe(otherTime)
  })
})