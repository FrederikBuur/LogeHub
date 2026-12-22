import { useRef } from 'react'
import { PlusIcon } from '../../components/icons'
import type { Upload } from './usePhotos'

/** The floating button on "Billeder" under "Minder". Opens the device's own photo picker. */
export function AddPhotosButton({ upload, onAdd }: { upload: Upload | null; onAdd: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const uploading = upload?.status === 'uploading'

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          // So the same photo can be picked again, e.g. after an error.
          event.target.value = ''
          if (files.length > 0) onAdd(files)
        }}
      />
      <button type="button" className="pong-button board-add" disabled={uploading} onClick={() => input.current?.click()}>
        {uploading ? (
          `Tilføjer ${upload.current} af ${upload.total}…`
        ) : (
          <>
            <PlusIcon /> Tilføj billeder
          </>
        )}
      </button>
    </>
  )
}
