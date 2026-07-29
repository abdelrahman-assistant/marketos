import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const alt = 'MarketOS — Marketing Workspace for Content Creators'
export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'

export default async function Image() {
  const geist = await readFile(
    join(process.cwd(), 'node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf'),
  )

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a2e 50%, #16213e 100%)',
          padding: '60px 80px',
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '14px',
              background: '#B88A5E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px',
              fontWeight: 700,
              color: '#fff',
              fontFamily: 'Geist',
            }}
          >
            M
          </div>
          <span
            style={{
              fontSize: '48px',
              fontWeight: 600,
              color: '#fff',
              fontFamily: 'Geist',
            }}
          >
            MarketOS
          </span>
        </div>
        <div
          style={{
            fontSize: '28px',
            color: '#a0a0b0',
            textAlign: 'center',
            maxWidth: '800px',
            lineHeight: 1.4,
            fontFamily: 'Geist',
          }}
        >
          The operating system for marketing teams
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: '40px',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            fontSize: '16px',
            color: '#606070',
            fontFamily: 'Geist',
          }}
        >
          Plan, Write, Schedule, Publish
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: 'Geist',
          data: geist.buffer,
          weight: 400,
          style: 'normal',
        },
      ],
    },
  )
}
