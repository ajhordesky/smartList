import { useEffect, useRef, useState } from 'react'
import { Camera, Check, ChevronLeft, ChevronRight, ImagePlus, RotateCcw, Trash2 } from 'lucide-react'

interface Listing {
  title: string
  condition: string
  category: string
  price: string
  description: string
}

interface Draft {
  photos: string[]
  listing: Listing
  savedAt: string
}

const emptyListing: Listing = {
  title: '',
  condition: 'Used - Good',
  category: 'General',
  price: '',
  description: '',
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [listing, setListing] = useState<Listing>(emptyListing)
  const [saved, setSaved] = useState(false)

  useEffect(() => () => streamRef.current?.getTracks().forEach(track => track.stop()), [])

  const startCamera = async () => {
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported here. Choose photos instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraOn(true)
    } catch {
      setCameraError('Camera permission was denied or unavailable.')
    }
  }

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    setCameraOn(false)
  }

  const capturePhoto = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    setPhotos(current => [canvas.toDataURL('image/jpeg', 0.82), ...current])
  }

  const addFiles = (files: FileList | null) => {
    if (!files) return
    Array.from(files).slice(0, 12).forEach(file => {
      const reader = new FileReader()
      reader.onload = () => setPhotos(current => [...current, String(reader.result)])
      reader.readAsDataURL(file)
    })
  }

  const movePhoto = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= photos.length) return
    setPhotos(current => {
      const next = [...current]
      ;[next[index], next[nextIndex]] = [next[nextIndex], next[index]]
      return next
    })
  }

  const saveDraft = () => {
    const draft: Draft = { photos, listing, savedAt: new Date().toISOString() }
    try {
      localStorage.setItem('smartListDraft', JSON.stringify(draft))
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2200)
    } catch {
      alert('This draft is too large for local storage. Remove a few photos and try again.')
    }
  }

  const updateListing = (field: keyof Listing, value: string) => {
    setListing(current => ({ ...current, [field]: value }))
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark"><Camera size={18} /></span><strong>smartList</strong></div>
        <button className="icon-button" onClick={startCamera} aria-label="Open camera"><RotateCcw size={18} /></button>
      </header>

      <div className="workspace">
        <section className="photo-panel">
          <div className="section-heading">
            <div><span className="eyebrow">Photos</span><h1>Add item photos</h1></div>
            {photos.length > 0 && <span className="count">{photos.length} added</span>}
          </div>

          <div className={`camera-stage ${cameraOn ? 'is-live' : ''}`}>
            {cameraOn ? (
              <>
                <video ref={videoRef} muted playsInline />
                <button className="close-camera" onClick={stopCamera} aria-label="Close camera">×</button>
                <button className="shutter" onClick={capturePhoto} aria-label="Take photo"><span /></button>
              </>
            ) : (
              <div className="camera-empty">
                <div className="camera-icon"><Camera size={28} /></div>
                <h2>Frame your item</h2>
                <p>Use natural light and include all important details.</p>
                <button className="primary-button" onClick={startCamera}><Camera size={18} /> Open camera</button>
              </div>
            )}
          </div>
          {cameraError && <p className="camera-error">{cameraError}</p>}
          <canvas ref={canvasRef} hidden />

          <button className="upload-button" onClick={() => fileRef.current?.click()}>
            <ImagePlus size={18} /> Choose from device
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => addFiles(e.target.files)} />

          {photos.length > 0 && (
            <div className="photo-strip">
              {photos.map((photo, index) => (
                <article className="photo-card" key={`${photo.slice(-20)}-${index}`}>
                  <img src={photo} alt={`Item photo ${index + 1}`} />
                  {index === 0 && <span className="cover-label">Cover</span>}
                  <div className="photo-actions">
                    <button onClick={() => movePhoto(index, -1)} disabled={index === 0} aria-label="Move photo left"><ChevronLeft size={15} /></button>
                    <button onClick={() => movePhoto(index, 1)} disabled={index === photos.length - 1} aria-label="Move photo right"><ChevronRight size={15} /></button>
                    <button onClick={() => setPhotos(current => current.filter((_, i) => i !== index))} aria-label="Remove photo"><Trash2 size={15} /></button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="details-panel">
          <div className="section-heading"><div><span className="eyebrow">Listing details</span><h1>Describe your item</h1></div></div>
          <form onSubmit={e => { e.preventDefault(); saveDraft() }}>
            <label>Item title<input value={listing.title} onChange={e => updateListing('title', e.target.value)} placeholder="e.g. Vintage leather day bag" maxLength={80} /></label>
            <div className="field-row">
              <label>Condition<select value={listing.condition} onChange={e => updateListing('condition', e.target.value)}><option>New</option><option>Like New</option><option>Used - Excellent</option><option>Used - Good</option><option>Used - Fair</option><option>For parts</option></select></label>
              <label>Price<span className="price-input"><b>$</b><input type="number" min="0" step="0.01" value={listing.price} onChange={e => updateListing('price', e.target.value)} placeholder="0.00" /></span></label>
            </div>
            <label>Category<select value={listing.category} onChange={e => updateListing('category', e.target.value)}><option>General</option><option>Clothing & Accessories</option><option>Electronics</option><option>Home & Garden</option><option>Collectibles</option><option>Toys & Hobbies</option><option>Sports</option><option>Other</option></select></label>
            <label>Description<textarea value={listing.description} onChange={e => updateListing('description', e.target.value)} placeholder="Describe condition, measurements, included items, and anything buyers should know…" rows={6} /></label>
            <button className="save-button" type="button" onClick={saveDraft}>{saved ? <><Check size={18} /> Draft saved</> : 'Save draft'}</button>
          </form>
        </section>
      </div>
    </main>
  )
}
