import { useEffect, useState } from 'react'
import type { Photo } from '../../api/photos'
import { Waiting } from '../../components/Waiting'
import { ConfirmDelete, EveningDialog } from '../evenings/EveningDialog'
import { PhotoDialog } from '../home/PhotoDialog'
import './photos.css'
import type { Photos, Upload } from './usePhotos'

type Props = {
  photos: Photos
  upload: Upload | null
  onDelete: (name: string) => Promise<void>
  /** Makes the small versions that are missing. */
  onShown: (photos: Photo[], signal: AbortSignal) => void
}

const count = (n: number) => `${n} ${n === 1 ? 'billede' : 'billeder'}`

/** Below the table, under "Minder": all photos, newest first. A photo opens large, where the others can be browsed, with "Slet". */
export function PhotoGrid({ photos, upload, onDelete, onShown }: Props) {
  /** The photos in the popup, and the one it opens at. A copy, so it stays put when photos are added. */
  const [open, setOpen] = useState<{ photos: Photo[]; index: number } | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)

  useEffect(() => {
    if (photos.status !== 'loaded') return
    const controller = new AbortController()
    onShown(photos.photos, controller.signal)
    return () => controller.abort()
  }, [photos, onShown])

  function close() {
    setOpen(null)
    setConfirming(false)
    setDeleteFailed(false)
  }

  async function handleDelete(photo: Photo) {
    setDeleting(true)
    setDeleteFailed(false)
    try {
      await onDelete(photo.name)
      close()
    } catch {
      setDeleteFailed(true)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <h2 className="visually-hidden">Billeder</h2>
      {photos.status === 'loaded' && photos.photos.length > 0 && <p className="board-count">{count(photos.photos.length)}</p>}
      <UploadStatus upload={upload} />
      {photos.status === 'loading' ? (
        <Waiting text="Henter billeder…" />
      ) : photos.status === 'error' ? (
        <p className="pong-lead">Billederne kunne ikke hentes.</p>
      ) : photos.photos.length === 0 ? (
        <p className="pong-lead">Ingen billeder endnu.</p>
      ) : (
        <ul className="photo-grid">
          {photos.photos.map((photo, index) => (
            <li key={photo.name}>
              <button type="button" onClick={() => setOpen({ photos: photos.photos, index })} aria-label={`Vis billede ${index + 1} stort`}>
                <img src={photo.smallUrl ?? photo.url} alt="" loading="lazy" decoding="async" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && !confirming && (
        <PhotoDialog
          photos={open.photos}
          start={open.index}
          onClose={close}
          onDelete={(index) => {
            setOpen({ ...open, index })
            setConfirming(true)
          }}
        />
      )}
      {open && confirming && (
        <EveningDialog label="Slet billedet" onClose={close}>
          <img className="photo-confirm" src={open.photos[open.index].url} alt="" />
          <ConfirmDelete
            title="Slet billedet?"
            subject="Det forsvinder for alle og kan ikke hentes tilbage."
            deleting={deleting}
            onDelete={() => handleDelete(open.photos[open.index])}
            onCancel={() => {
              setConfirming(false)
              setDeleteFailed(false)
            }}
          />
          {deleteFailed && (
            <p className="pong-error" role="alert">
              Billedet kunne ikke slettes. Prøv igen.
            </p>
          )}
        </EveningDialog>
      )}
    </>
  )
}

/** How the upload went. "Tilføjer 2 af 5…" shows on the button itself. */
function UploadStatus({ upload }: { upload: Upload | null }) {
  if (upload?.status !== 'done') return null
  const { added, unreadable, failed } = upload
  return (
    <>
      {added > 0 && (
        <p className="dialog-lead" role="status">
          {count(added)} tilføjet.
        </p>
      )}
      {unreadable > 0 && (
        <p className="pong-error" role="alert">
          {unreadable === 1 ? '1 fil kunne ikke læses' : `${unreadable} filer kunne ikke læses`} som billede.
        </p>
      )}
      {failed > 0 && (
        <p className="pong-error" role="alert">
          {count(failed)} kunne ikke tilføjes. Prøv igen.
        </p>
      )}
    </>
  )
}
