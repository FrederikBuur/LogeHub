const MAX_SIDE = 3000
const JPEG_QUALITY = 0.85

/**
 * Shrinks a photo to at most 3000 pixels on the longest side and saves it as a JPEG. Drawing it anew
 * also drops the location and other details a phone stores in the file.
 * Throws if the browser cannot read the file as an image.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    // An <img> turns the photo the right way up, and reads every format the browser can show.
    const image = new Image()
    image.src = url
    await image.decode()

    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No canvas.')
    // JPEG has no transparency; without this, see-through parts turn black.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
    if (!jpeg) throw new Error('The photo could not be saved as JPEG.')
    return jpeg
  } finally {
    URL.revokeObjectURL(url)
  }
}
