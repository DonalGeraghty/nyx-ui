export const MAX_MEAL_IMAGES = 3
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const MAX_SOURCE_BYTES = 25 * 1024 * 1024
const MAX_DIMENSION = 2048
const MAX_THUMBNAIL_DIMENSION = 480
export const MEAL_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'

function dataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read the image.'))
    reader.readAsDataURL(blob)
  })
}

function decodeImage(file) {
  const url = URL.createObjectURL(file)
  const image = new Image()
  return new Promise((resolve, reject) => {
    image.onload = () => { URL.revokeObjectURL(url); resolve(image) }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not open this image.')) }
    image.src = url
  })
}

// Keep only a smaller display copy for the current thread. It is never sent
// to the provider and is not written to persistent storage.
function makeThumbnail(canvas) {
  const scale = Math.min(1, MAX_THUMBNAIL_DIMENSION / Math.max(canvas.width, canvas.height))
  const thumbnail = document.createElement('canvas')
  thumbnail.width = Math.max(1, Math.round(canvas.width * scale))
  thumbnail.height = Math.max(1, Math.round(canvas.height * scale))
  try {
    const context = thumbnail.getContext('2d')
    if (!context) throw new Error('Image preview is unavailable.')
    context.drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height)
    return thumbnail.toDataURL('image/jpeg', 0.75)
  } finally {
    thumbnail.width = 0
    thumbnail.height = 0
  }
}

// Canvas normalizes orientation, removes source metadata and converts WebP/PNG
// to JPEG. Nothing is written to browser storage.
export async function prepareMealImage(file) {
  if (!MEAL_IMAGE_ACCEPT.split(',').includes(file.type)) throw new Error('Choose a JPEG, PNG or WebP image.')
  if (file.size > MAX_SOURCE_BYTES) throw new Error('Choose an image smaller than 25 MB.')
  const image = await decodeImage(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  try {
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image processing is unavailable.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.85, 0.7, 0.5, 0.35]) {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (blob?.type === 'image/jpeg' && blob.size <= MAX_IMAGE_BYTES) {
        const url = await dataURL(blob)
        return { attachment: { type: 'image', mime_type: 'image/jpeg', data: url.split(',')[1] }, thumbnail: makeThumbnail(canvas) }
      }
    }
    throw new Error('Could not compress this image below 2 MB.')
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}
