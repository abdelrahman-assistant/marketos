/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useState } from 'react'
import { Plus, Trash2, Edit, Link as LinkIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { WorkspacePickerModal } from './WorkspacePickerModal'
import { uploadToCloudinary } from '@/lib/cloudinary'

export function ProjectManager({ profile, updateProfile }: { profile: any, updateProfile: any }) {
  const projects = profile.projectPages || []
  const [editingProject, setEditingProject] = useState<any>(null)
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [uploading, setUploading] = useState(false)

  const handleAddProject = () => {
    const newProject = {
      id: `new-${Date.now()}`,
      title: 'New Project',
      description: '',
      coverImage: '',
      tags: [],
      sortOrder: projects.length + 1,
      items: []
    }
    updateProfile((p: any) => ({
      ...p,
      projectPages: [...(p.projectPages || []), newProject]
    }))
    setEditingProject(newProject)
  }

  const handleDeleteProject = (id: string) => {
    updateProfile((p: any) => ({
      ...p,
      projectPages: p.projectPages.filter((proj: any) => proj.id !== id)
    }))
    if (editingProject?.id === id) setEditingProject(null)
  }

  const updateEditingProject = (field: string, value: any) => {
    setEditingProject((prev: any) => ({ ...prev, [field]: value }))
    updateProfile((p: any) => ({
      ...p,
      projectPages: p.projectPages.map((proj: any) => 
        proj.id === editingProject.id ? { ...proj, [field]: value } : proj
      )
    }))
  }

  const handleAddItem = (item: any) => {
    const newItems = [...(editingProject.items || []), item]
    setEditingProject((prev: any) => ({ ...prev, items: newItems }))
    updateProfile((p: any) => ({
      ...p,
      projectPages: p.projectPages.map((proj: any) => 
        proj.id === editingProject.id ? { ...proj, items: newItems } : proj
      )
    }))
  }

  const handleRemoveItem = (index: number) => {
    const newItems = [...editingProject.items]
    newItems.splice(index, 1)
    setEditingProject((prev: any) => ({ ...prev, items: newItems }))
    updateProfile((p: any) => ({
      ...p,
      projectPages: p.projectPages.map((proj: any) => 
        proj.id === editingProject.id ? { ...proj, items: newItems } : proj
      )
    }))
  }

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const result = await uploadToCloudinary(file)
      updateEditingProject('coverImage', result.url)
    } catch (err) {
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-6">
      {editingProject ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Edit Project</h3>
            <button onClick={() => setEditingProject(null)} className="text-xs text-[var(--color-primary)] hover:underline">Back</button>
          </div>
          
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Project Title</label>
            <Input 
              value={editingProject.title} 
              onChange={e => updateEditingProject('title', e.target.value)} 
              className="mt-1" 
            />
          </div>

          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Cover Image</label>
            <div className="flex gap-2 mt-1">
              <Input 
                value={editingProject.coverImage || ''} 
                onChange={e => updateEditingProject('coverImage', e.target.value)} 
                placeholder="Image URL" 
                className="flex-1"
              />
              <div className="relative overflow-hidden shrink-0">
                <Button variant="secondary" className="h-9 px-3" disabled={uploading}>
                  {uploading ? '...' : 'Upload'}
                </Button>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={handleCoverUpload} 
                />
              </div>
            </div>
            {editingProject.coverImage && (
              <img src={editingProject.coverImage} alt="Cover Preview" className="mt-2 w-full h-32 rounded-md object-cover border border-[var(--color-border)]" />
            )}
          </div>
          
          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Description</label>
            <textarea 
              value={editingProject.description || ''} 
              onChange={e => updateEditingProject('description', e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              rows={3}
            />
          </div>

          <div>
            <label className="text-xs text-[var(--color-text-secondary)]">Tags (comma separated)</label>
            <Input 
              value={(editingProject.tags || []).join(', ')} 
              onChange={e => updateEditingProject('tags', e.target.value.split(',').map((t:string) => t.trim()).filter(Boolean))} 
              className="mt-1" 
              placeholder="React, Design, Copywriting"
            />
          </div>

          <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
            <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
              Project Link
            </label>
            <div>
              <label className="text-xs text-[var(--color-text-secondary)]">External URL</label>
              <Input
                value={editingProject.externalLink || ''}
                onChange={e => updateEditingProject('externalLink', e.target.value)}
                className="mt-1"
                placeholder="https://example.com/project"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--color-text-secondary)]">Link Label</label>
              <Input
                value={editingProject.linkLabel || ''}
                onChange={e => updateEditingProject('linkLabel', e.target.value)}
                className="mt-1"
                placeholder="View Project"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-[var(--color-text-secondary)]">Linked Content</label>
              <Button size="sm" variant="secondary" onClick={() => setIsPickerOpen(true)} className="h-7 text-xs px-2">
                <Plus className="h-3 w-3 mr-1" /> Add
              </Button>
            </div>
            
            <div className="space-y-2">
              {(editingProject.items || []).map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-2 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
                  <div className="flex items-center gap-2 truncate">
                    <span className="px-1.5 py-0.5 rounded bg-[var(--color-border)] text-[10px] font-medium capitalize">
                      {item.type.replace('workspace_', '')}
                    </span>
                    <span className="truncate">{item.title || item.workspaceItemId || item.externalUrl || 'Item'}</span>
                  </div>
                  <button onClick={() => handleRemoveItem(idx)} className="text-[var(--color-danger)] hover:opacity-80">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {(editingProject.items?.length === 0 || !editingProject.items) && (
                <p className="text-xs text-[var(--color-text-muted)] text-center py-4 border border-dashed rounded border-[var(--color-border)]">
                  No content linked yet. Pull from workspaces or add external links.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Projects</h3>
            <Button size="sm" variant="primary" onClick={handleAddProject} className="h-8">
              <Plus className="h-4 w-4 mr-1" /> New Project
            </Button>
          </div>
          
          <div className="space-y-3">
            {projects.map((proj: any) => (
              <div key={proj.id} className="flex items-center justify-between p-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
                <div>
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{proj.title || 'Untitled'}</p>
                  <p className="text-[10px] text-[var(--color-text-muted)]">{proj.items?.length || 0} items linked</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setEditingProject(proj)} className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-secondary)] rounded">
                    <Edit className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDeleteProject(proj.id)} className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] hover:bg-[var(--color-surface-secondary)] rounded">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {projects.length === 0 && (
              <p className="text-xs text-[var(--color-text-muted)] text-center py-8">
                You haven't added any projects yet.
              </p>
            )}
          </div>
        </>
      )}

      {isPickerOpen && (
        <WorkspacePickerModal 
          onClose={() => setIsPickerOpen(false)} 
          onSelect={handleAddItem} 
        />
      )}
    </div>
  )
}
