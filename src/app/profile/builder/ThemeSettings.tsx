/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { uploadToCloudinary } from '@/lib/cloudinary'

export function ThemeSettings({ profile, updateProfile }: { profile: any, updateProfile: any }) {
  const appearance = profile.appearance || {}
  const localized = profile.localized || {}
  const contactLinks = profile.contactLinks || []
  const [uploadingLogo, setUploadingLogo] = useState(false)

  const handleAppearanceChange = (key: string, value: string) => {
    updateProfile((p: any) => ({
      ...p,
      appearance: { ...p.appearance, [key]: value }
    }))
  }

  const handleLocalizedChange = (field: string, lang: 'en'|'ar', value: string) => {
    updateProfile((p: any) => ({
      ...p,
      localized: {
        ...p.localized,
        [field]: { ...p.localized[field], [lang]: value }
      }
    }))
  }

  const handleSocialChange = (index: number, key: string, value: string) => {
    const newLinks = [...contactLinks]
    newLinks[index] = { ...newLinks[index], [key]: value }
    updateProfile((p: any) => ({ ...p, contactLinks: newLinks }))
  }

  const handleAddSocial = () => {
    updateProfile((p: any) => ({ ...p, contactLinks: [...contactLinks, { label: 'Twitter', url: '' }] }))
  }

  const handleRemoveSocial = (index: number) => {
    const newLinks = [...contactLinks]
    newLinks.splice(index, 1)
    updateProfile((p: any) => ({ ...p, contactLinks: newLinks }))
  }

  const handleResetDefaults = () => {
    updateProfile((p: any) => ({
      ...p,
      appearance: {
        ...p.appearance,
        primaryColor: '#60a5fa',
        bgColorLight: '#f9fafb',
        bgColorDark: '#111827',
        font: 'Inter'
      }
    }))
  }

  const handleActionButtonChange = (key: string, value: any) => {
    updateProfile((p: any) => ({
      ...p,
      appearance: {
        ...p.appearance,
        actionButtons: { ...(p.appearance?.actionButtons || {}), [key]: value }
      }
    }))
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Portfolio Settings</h3>
          <Button variant="ghost" size="sm" onClick={handleResetDefaults} className="h-7 text-xs px-2 text-[var(--color-primary)]">
            Reset to defaults
          </Button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Username (URL)</label>
            <Input 
              value={profile.username} 
              onChange={e => updateProfile((p:any) => ({...p, username: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '')}))} 
              className="mt-1" 
              placeholder="e.g. john" 
            />
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">portfoliohub.com/u/{profile.username}</p>
          </div>

          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Default Color Mode</label>
            <select 
              value={appearance.colorMode || 'light'} 
              onChange={e => handleAppearanceChange('colorMode', e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Primary Color</label>
            <div className="flex gap-2 mt-1 items-center">
              <div 
                className="h-9 w-9 shrink-0 rounded-md border border-[var(--color-border)] shadow-sm relative overflow-hidden"
                style={{ backgroundColor: appearance.primaryColor || '#60a5fa' }}
              >
                <input 
                  type="color" 
                  value={appearance.primaryColor || '#60a5fa'} 
                  onChange={e => handleAppearanceChange('primaryColor', e.target.value)}
                  className="absolute inset-[-10px] w-[50px] h-[50px] cursor-pointer opacity-0"
                />
              </div>
              <Input 
                value={appearance.primaryColor || '#60a5fa'} 
                onChange={e => handleAppearanceChange('primaryColor', e.target.value)}
                className="flex-1 uppercase"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Background Color (Light Mode)</label>
            <div className="flex gap-2 mt-1 items-center">
              <div 
                className="h-9 w-9 shrink-0 rounded-md border border-[var(--color-border)] shadow-sm relative overflow-hidden"
                style={{ backgroundColor: appearance.bgColorLight || '#f9fafb' }}
              >
                <input 
                  type="color" 
                  value={appearance.bgColorLight || '#f9fafb'} 
                  onChange={e => handleAppearanceChange('bgColorLight', e.target.value)}
                  className="absolute inset-[-10px] w-[50px] h-[50px] cursor-pointer opacity-0"
                />
              </div>
              <Input 
                value={appearance.bgColorLight || '#f9fafb'} 
                onChange={e => handleAppearanceChange('bgColorLight', e.target.value)}
                className="flex-1 uppercase"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Background Color (Dark Mode)</label>
            <div className="flex gap-2 mt-1 items-center">
              <div 
                className="h-9 w-9 shrink-0 rounded-md border border-[var(--color-border)] shadow-sm relative overflow-hidden"
                style={{ backgroundColor: appearance.bgColorDark || '#111827' }}
              >
                <input 
                  type="color" 
                  value={appearance.bgColorDark || '#111827'} 
                  onChange={e => handleAppearanceChange('bgColorDark', e.target.value)}
                  className="absolute inset-[-10px] w-[50px] h-[50px] cursor-pointer opacity-0"
                />
              </div>
              <Input 
                value={appearance.bgColorDark || '#111827'} 
                onChange={e => handleAppearanceChange('bgColorDark', e.target.value)}
                className="flex-1 uppercase"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Font Family</label>
            <select 
              value={appearance.font || 'Inter'} 
              onChange={e => handleAppearanceChange('font', e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              <option value="Inter">Inter</option>
              <option value="Poppins">Poppins</option>
              <option value="Raleway">Raleway</option>
              <option value="Nunito">Nunito</option>
              <option value="Lato">Lato</option>
              <option value="Montserrat">Montserrat</option>
              <option value="Playfair Display">Playfair Display</option>
              <option value="Merriweather">Merriweather</option>
              <option value="Cairo">Cairo (Arabic)</option>
              <option value="Tajawal">Tajawal (Arabic)</option>
              <option value="Almarai">Almarai (Arabic)</option>
              <option value="Rubik">Rubik</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Language Options</label>
            <select 
              value={appearance.defaultLanguage || 'en'} 
              onChange={e => handleAppearanceChange('defaultLanguage', e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              <option value="en">English Only</option>
              <option value="ar">Arabic Only</option>
              <option value="both">Both (AR + EN)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--color-border)] pt-6">
        <h3 className="text-sm font-semibold mb-3">Branding</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Logo Image</label>
            <div className="flex gap-2 mt-1">
              <Input
                value={appearance.logoUrl || ''}
                onChange={e => handleAppearanceChange('logoUrl', e.target.value)}
                placeholder="Image URL"
                className="flex-1"
              />
              <div className="relative overflow-hidden shrink-0">
                <Button variant="secondary" className="h-9 px-3" disabled={uploadingLogo}>
                  {uploadingLogo ? '...' : 'Upload'}
                </Button>
                <input
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setUploadingLogo(true)
                    try {
                      const result = await uploadToCloudinary(file)
                      handleAppearanceChange('logoUrl', result.url)
                    } catch (err) {
                      console.error(err)
                    } finally {
                      setUploadingLogo(false)
                    }
                  }}
                />
              </div>
            </div>
            {appearance.logoUrl && (
              <img src={appearance.logoUrl} alt="Logo Preview" className="mt-2 h-9 w-auto object-contain border border-[var(--color-border)] rounded" />
            )}
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">Shown in the navbar. Leave empty to show initials.</p>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--color-border)] pt-6">
        <h3 className="text-sm font-semibold mb-3">Action Buttons</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs text-[var(--color-text-secondary)]">Show Scroll to Top</label>
            <button
              type="button"
              onClick={() => handleActionButtonChange('showScrollToTop', !((appearance.actionButtons || {}).showScrollToTop !== false))}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                (appearance.actionButtons || {}).showScrollToTop !== false ? 'bg-[var(--color-primary)]' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  (appearance.actionButtons || {}).showScrollToTop !== false ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">WhatsApp Number</label>
            <Input
              value={(appearance.actionButtons || {}).whatsappNumber || ''}
              onChange={e => handleActionButtonChange('whatsappNumber', e.target.value)}
              placeholder="+201234567890"
              className="mt-1"
            />
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">Include country code. Leave empty to hide the button.</p>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--color-border)] pt-6">
        <h3 className="text-sm font-semibold mb-3">Bio (English)</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Display Name</label>
            <Input value={localized.displayName?.en || ''} onChange={e => handleLocalizedChange('displayName', 'en', e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Professional Title</label>
            <Input value={localized.professionalTitle?.en || ''} onChange={e => handleLocalizedChange('professionalTitle', 'en', e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[var(--color-text-secondary)] mb-2 block">Bio Text</label>
            <textarea 
              value={localized.bio?.en || ''} 
              onChange={e => handleLocalizedChange('bio', 'en', e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm min-h-[120px] resize-y focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              rows={4}
            />
          </div>
        </div>
      </div>

      {appearance.defaultLanguage === 'both' || appearance.defaultLanguage === 'ar' ? (
        <div className="border-t border-[var(--color-border)] pt-6">
          <h3 className="text-sm font-semibold mb-3">Bio (Arabic)</h3>
          <div className="space-y-3" dir="rtl">
            <div>
              <label className="text-xs text-[var(--color-text-secondary)]">الاسم</label>
              <Input value={localized.displayName?.ar || ''} onChange={e => handleLocalizedChange('displayName', 'ar', e.target.value)} className="mt-1 text-right" />
            </div>
            <div>
              <label className="text-xs text-[var(--color-text-secondary)]">المسمى الوظيفي</label>
              <Input value={localized.professionalTitle?.ar || ''} onChange={e => handleLocalizedChange('professionalTitle', 'ar', e.target.value)} className="mt-1 text-right" />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] mb-2 block">نبذة شخصية</label>
              <textarea 
                value={localized.bio?.ar || ''} 
                onChange={e => handleLocalizedChange('bio', 'ar', e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-right min-h-[120px] resize-y focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                rows={4}
              />
            </div>
          </div>
        </div>
      ) : null}

      <div className="border-t border-[var(--color-border)] pt-6">
        <h3 className="text-sm font-semibold mb-3">Footer</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Footer Background</label>
            <div className="flex gap-2 mt-1 items-center">
              <div
                className="h-9 w-9 shrink-0 rounded-md border border-[var(--color-border)] shadow-sm relative overflow-hidden"
                style={{ backgroundColor: appearance.footerBg || '#0f172a' }}
              >
                <input
                  type="color"
                  value={appearance.footerBg || '#0f172a'}
                  onChange={e => handleAppearanceChange('footerBg', e.target.value)}
                  className="absolute inset-[-10px] w-[50px] h-[50px] cursor-pointer opacity-0"
                />
              </div>
              <Input
                value={appearance.footerBg || ''}
                onChange={e => handleAppearanceChange('footerBg', e.target.value)}
                placeholder="#0f172a"
                className="flex-1 uppercase"
              />
            </div>
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">Leave empty to blend with page background.</p>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Footer Text Color</label>
            <div className="flex gap-2 mt-1 items-center">
              <div
                className="h-9 w-9 shrink-0 rounded-md border border-[var(--color-border)] shadow-sm relative overflow-hidden"
                style={{ backgroundColor: appearance.footerText || '#94a3b8' }}
              >
                <input
                  type="color"
                  value={appearance.footerText || '#94a3b8'}
                  onChange={e => handleAppearanceChange('footerText', e.target.value)}
                  className="absolute inset-[-10px] w-[50px] h-[50px] cursor-pointer opacity-0"
                />
              </div>
              <Input
                value={appearance.footerText || ''}
                onChange={e => handleAppearanceChange('footerText', e.target.value)}
                placeholder="#94a3b8"
                className="flex-1 uppercase"
              />
            </div>
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">Leave empty for default text color.</p>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--color-border)] pt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Contact Links</h3>
          <Button variant="secondary" size="sm" onClick={handleAddSocial} className="h-7 px-2 text-xs">Add</Button>
        </div>
        <div className="space-y-3">
          {contactLinks.map((link: any, idx: number) => (
            <div key={idx} className="flex items-center gap-2">
              <select
                value={link.label}
                onChange={e => handleSocialChange(idx, 'label', e.target.value)}
                className="w-32 rounded-lg border border-[var(--color-border)] bg-transparent px-3 h-[44px] min-h-[44px] text-[15px] font-medium focus:outline-none"
              >
                <option value="Twitter">Twitter/X</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Instagram">Instagram</option>
                <option value="Email">Email</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Website">Website</option>
              </select>
              <Input 
                value={link.url}
                onChange={e => handleSocialChange(idx, 'url', e.target.value)}
                placeholder="URL"
                className="flex-1 min-h-[44px] h-[44px] text-[15px] px-[12px] py-[10px]"
              />
              <button onClick={() => handleRemoveSocial(idx)} className="text-[var(--color-danger)] hover:opacity-80 p-1">
                &times;
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
