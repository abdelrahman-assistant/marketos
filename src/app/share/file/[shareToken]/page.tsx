import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getMediaFileByShareToken } from '@/lib/actions/mediaFile'

interface Props {
  params: Promise<{ shareToken: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shareToken } = await params
  const file = await getMediaFileByShareToken(shareToken)
  if (!file) return { title: 'ملف غير موجود' }
  return {
    title: file.filename,
    description: 'ملف مشترك عبر PortfolioHub',
  }
}

export default async function FileSharePage({ params }: Props) {
  const { shareToken } = await params
  const file = await getMediaFileByShareToken(shareToken)
  if (!file) return notFound()

  const isImage = file.mimeType.startsWith('image/')
  const isPdf = file.mimeType === 'application/pdf'
  const isDocx = file.mimeType.includes('wordprocessingml') || file.mimeType === 'application/msword'
  const isSheet = file.mimeType.includes('spreadsheetml')

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0f172a',
      color: '#e2e8f0',
      fontFamily: 'system-ui, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
    }}>
      {/* PortfolioHub branding header */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0,
        background: 'rgba(15,23,42,0.95)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid #1e293b',
        padding: '1rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <Link href="/" style={{
          color: '#6366f1',
          fontWeight: 700,
          fontSize: '1.2rem',
          textDecoration: 'none',
        }}>
          PortfolioHub
        </Link>
        <span style={{ color: '#64748b', fontSize: '0.85rem' }}>
          ملف مشترك
        </span>
      </div>

      {/* File display */}
      <div style={{
        marginTop: '80px',
        width: '100%',
        maxWidth: '800px',
        background: '#1e293b',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
      }}>
        {/* File preview area */}
        <div style={{
          background: '#0f172a',
          minHeight: '300px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
        }}>
          {isImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={file.publicUrl}
              alt={file.filename}
              style={{
                maxWidth: '100%',
                maxHeight: '500px',
                borderRadius: '8px',
                objectFit: 'contain',
              }}
            />
          )}
          {isPdf && (
            <iframe
              src={file.publicUrl}
              style={{ width: '100%', height: '500px', border: 'none', borderRadius: '8px' }}
              title={file.filename}
            />
          )}
          {(isDocx || isSheet) && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>
                {isDocx ? '📄' : '📊'}
              </div>
              <p style={{ color: '#94a3b8', marginBottom: '1.5rem' }}>
                {isDocx ? 'مستند Word' : 'جدول بيانات'}
              </p>
            </div>
          )}
        </div>

        {/* File info + download */}
        <div style={{ padding: '1.5rem' }}>
          <h1 style={{
            fontSize: '1.2rem',
            fontWeight: 600,
            marginBottom: '0.5rem',
            wordBreak: 'break-all',
          }}>
            {file.filename}
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            {(file.size / 1024).toFixed(1)} KB
            {' · '}
            {new Date(file.createdAt).toLocaleDateString('ar-EG')}
          </p>

          <a
            href={file.publicUrl}
            download={file.filename}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              background: '#6366f1',
              color: 'white',
              borderRadius: '10px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              transition: 'background 0.2s',
            }}
          >
            ⬇️ تحميل الملف
          </a>
        </div>
      </div>

      {/* Footer branding */}
      <div style={{
        marginTop: '2rem',
        color: '#475569',
        fontSize: '0.8rem',
        textAlign: 'center',
      }}>
        <a href="/register" style={{ color: '#6366f1', textDecoration: 'none' }}>
          أنشئ بروفايلك المجاني على PortfolioHub
        </a>
      </div>
    </div>
  )
}