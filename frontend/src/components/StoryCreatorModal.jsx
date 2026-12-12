import { useEffect, useRef, useState } from "react";
import { ImagePlus, Music2, Play, Sparkles, Square, Type, Upload, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";
import { playMusicPreview, stopMusicPreview } from "../utils/soundAlert.js";
import { FoodVisual } from "./FoodVisual.jsx";
function StoryCreatorModal({ open, onClose, onCreated, editingStory = null }) {
  const { user } = useAuth();
  const { musicLibrary, reloadBootstrap } = useStoreBootstrap();
  const fileRef = useRef(null);
  const [toolTab, setToolTab] = useState("photo");
  const [title, setTitle] = useState("Midnight Chai Vibe");
  const [caption, setCaption] = useState("");
  const [overlayText, setOverlayText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [visualTheme, setVisualTheme] = useState("kulhad");
  const [selectedTrackId, setSelectedTrackId] = useState(musicLibrary[0]?.id || "");
  const [musicCategoryFilter, setMusicCategoryFilter] = useState("All");
  const [clipStart, setClipStart] = useState(5);
  const [clipEnd, setClipEnd] = useState(35);
  const [playingTrackId, setPlayingTrackId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    if (editingStory) {
      setTitle(editingStory.title || "Midnight Chai Vibe");
      setCaption(editingStory.caption || "");
      setOverlayText(editingStory.overlayText || "");
      setImageUrl(editingStory.imageUrl || "");
      setVisualTheme(editingStory.visualTheme || "kulhad");
      setSelectedTrackId(editingStory.musicTrackId || musicLibrary[0]?.id || "");
      setClipStart(Number(editingStory.audioClipStartSec) || 0);
      setClipEnd(Number(editingStory.audioClipEndSec) || 30);
      setError("");
    } else {
      setTitle("Midnight Chai Vibe");
      setCaption("");
      setOverlayText("");
      setImageUrl("");
      setVisualTheme("kulhad");
      setSelectedTrackId(musicLibrary[0]?.id || "");
      setClipStart(5);
      setClipEnd(35);
      setError("");
    }
  }, [open, editingStory]);
  if (!open) return null;
  const selectedTrack = musicLibrary.find((m) => m.id === selectedTrackId) || musicLibrary[0];
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError("Please pick a photo smaller than 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
        setError("");
      }
    };
    reader.readAsDataURL(file);
  };
  const handlePreviewTrack = (track) => {
    if (playingTrackId === track.id) {
      stopMusicPreview();
      setPlayingTrackId(null);
      return;
    }
    setPlayingTrackId(track.id);
    playMusicPreview({
      audioDataUrl: track.audioDataUrl,
      synthNotes: track.synthNotes,
      startSec: clipStart,
      durationSec: 10
    });
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      stopMusicPreview();
      const payload = {
        title: title.trim() || `${user.username}'s Chai Story`,
        caption: caption.trim() || overlayText.trim() || "Sipping hot kulhad chai!",
        overlayText: overlayText.trim() || void 0,
        mediaType: imageUrl ? "photo" : overlayText ? "text" : "illustration",
        imageUrl: imageUrl || "",
        visualTheme,
        musicTrackId: selectedTrack?.id,
        musicTitle: selectedTrack?.title || "Tapri Beats",
        musicArtist: selectedTrack?.artist || "ITN Lo-Fi",
        audioDataUrl: selectedTrack?.audioDataUrl,
        audioClipStartSec: clipStart,
        audioClipEndSec: Math.min(clipStart + 30, clipEnd)
      };
      if (editingStory) {
        await apiRequest(`/api/stories/${editingStory.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/api/stories", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }
      await reloadBootstrap();
      onCreated?.();
      setImageUrl("");
      setOverlayText("");
      setCaption("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to share story");
    } finally {
      setBusy(false);
    }
  };
  const filteredTracks = musicLibrary.filter(
    (t) => musicCategoryFilter === "All" || t.category === musicCategoryFilter
  );
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 p-4 backdrop-blur-xs">
      <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-stone-700 bg-stone-900 text-stone-100 shadow-2xl">
        {
    /* Top Instagram-style icon header */
  }
        <div className="flex items-center justify-between border-b border-stone-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-bold">{editingStory ? "Edit Chai Story" : "Create Chai Story"}</span>
          </div>

          {
    /* Icon-only story editing controls */
  }
          <div className="flex items-center gap-1.5">
            <button
    type="button"
    onClick={() => setToolTab("photo")}
    title="Add Photo"
    aria-label="Select Photo"
    className={`rounded-xl p-2 transition ${toolTab === "photo" ? "bg-amber-500 text-stone-950" : "bg-stone-800 text-stone-300 hover:bg-stone-700"}`}
  >
              <ImagePlus className="h-4 w-4" />
            </button>
            <button
    type="button"
    onClick={() => setToolTab("text")}
    title="Add Text Overlay"
    aria-label="Add Text Overlay"
    className={`rounded-xl p-2 transition ${toolTab === "text" ? "bg-amber-500 text-stone-950" : "bg-stone-800 text-stone-300 hover:bg-stone-700"}`}
  >
              <Type className="h-4 w-4" />
            </button>
            <button
    type="button"
    onClick={() => setToolTab("music")}
    title="Add Bollywood / Hollywood Music"
    aria-label="Select Music"
    className={`rounded-xl p-2 transition ${toolTab === "music" ? "bg-amber-500 text-stone-950" : "bg-stone-800 text-stone-300 hover:bg-stone-700"}`}
  >
              <Music2 className="h-4 w-4" />
            </button>
            <button
    type="button"
    onClick={() => {
      stopMusicPreview();
      onClose();
    }}
    aria-label="Close"
    className="ml-2 rounded-xl bg-stone-800 p-2 text-stone-300 hover:bg-stone-700"
  >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-4 space-y-4">
          {
    /* Live Story Canvas */
  }
          <div className="relative h-56 overflow-hidden rounded-2xl border border-stone-700 bg-stone-950">
            {imageUrl ? <img src={imageUrl} alt="Story Preview" className="h-full w-full object-cover" /> : <FoodVisual
    visualKey={visualTheme === "bunmaska" ? "bun-maska" : visualTheme === "night" ? "flask-chai" : visualTheme === "charcha" ? "charcha-combo" : "kulhad-chai"}
    className="h-full w-full"
  />}

            {overlayText && <div className="absolute inset-0 flex items-center justify-center p-4">
                <span className="rounded-2xl bg-stone-950/75 px-4 py-2 text-center font-display text-lg font-bold text-white shadow-lg backdrop-blur-xs">
                  {overlayText}
                </span>
              </div>}

            {selectedTrack && <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between rounded-xl bg-stone-950/80 px-3 py-1.5 text-[11px] backdrop-blur-xs">
                <span className="flex items-center gap-1.5 truncate font-medium text-amber-300">
                  <Music2 className="h-3.5 w-3.5 shrink-0" />
                  {selectedTrack.title} · {selectedTrack.artist}
                </span>
                <span className="font-mono text-stone-400">
                  {clipStart}s–{clipEnd}s
                </span>
              </div>}
          </div>

          {error && <p className="rounded-lg bg-red-950 px-3 py-2 text-xs text-red-200">{error}</p>}

          {
    /* Tool Panel: Photo */
  }
          {toolTab === "photo" && <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-950 p-3.5">
              <input
    ref={fileRef}
    type="file"
    accept="image/*"
    onChange={handlePhotoUpload}
    className="hidden"
  />
              <div className="flex items-center gap-2">
                <button
    type="button"
    onClick={() => fileRef.current?.click()}
    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-xs font-semibold text-white hover:bg-amber-500"
  >
                  <Upload className="h-4 w-4" />
                  Select Photo from Device
                </button>
                {imageUrl && <button
    type="button"
    onClick={() => setImageUrl("")}
    className="rounded-xl border border-stone-700 px-3 py-2.5 text-xs font-semibold text-stone-300"
  >
                    Remove
                  </button>}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {["kulhad", "monsoon", "night", "charcha", "bunmaska"].map((t) => <button
    key={t}
    type="button"
    onClick={() => {
      setVisualTheme(t);
      setImageUrl("");
    }}
    className={`rounded-lg py-1.5 text-[10px] font-semibold capitalize ${!imageUrl && visualTheme === t ? "bg-amber-500 text-stone-950" : "bg-stone-800 text-stone-300"}`}
  >
                    {t}
                  </button>)}
              </div>
            </div>}

          {
    /* Tool Panel: Text */
  }
          {toolTab === "text" && <div className="space-y-2.5 rounded-2xl border border-stone-800 bg-stone-950 p-3.5">
              <input
    type="text"
    value={overlayText}
    onChange={(e) => setOverlayText(e.target.value)}
    placeholder="Type sticker text over photo (e.g. 2 AM Chai Squad!)"
    className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-white"
  />
              <input
    type="text"
    value={title}
    onChange={(e) => setTitle(e.target.value)}
    placeholder="Story Title"
    className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-white"
  />
              <input
    type="text"
    value={caption}
    onChange={(e) => setCaption(e.target.value)}
    placeholder="Caption below story"
    className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-white"
  />
            </div>}

          {
    /* Tool Panel: Music */
  }
          {toolTab === "music" && <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-950 p-3.5">
              <div className="flex flex-wrap gap-1.5">
                {["All", "Bollywood", "Hollywood", "Tapri Lo-Fi", "Admin Upload"].map((cat) => <button
    key={cat}
    type="button"
    onClick={() => setMusicCategoryFilter(cat)}
    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${musicCategoryFilter === cat ? "bg-amber-500 text-stone-950" : "bg-stone-800 text-stone-300"}`}
  >
                    {cat}
                  </button>)}
              </div>

              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {filteredTracks.map((track) => {
    const isPicked = selectedTrack?.id === track.id;
    const isPlaying = playingTrackId === track.id;
    return <div
      key={track.id}
      onClick={() => setSelectedTrackId(track.id)}
      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs ${isPicked ? "border-amber-500 bg-amber-500/15" : "border-stone-800 bg-stone-900 hover:border-stone-700"}`}
    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{track.title}</p>
                        <p className="text-[10px] text-stone-400">
                          {track.artist} · {track.category}
                        </p>
                      </div>
                      <button
      type="button"
      onClick={(ev) => {
        ev.stopPropagation();
        handlePreviewTrack(track);
      }}
      className="ml-2 rounded-lg bg-stone-800 p-1.5 text-amber-400 hover:bg-stone-700"
      aria-label="Preview Track"
    >
                        {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>
                    </div>;
  })}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-400">
                <label>
                  Start ({clipStart}s)
                  <input
    type="range"
    min={0}
    max={Math.max(0, (selectedTrack?.durationSec || 60) - 30)}
    value={clipStart}
    onChange={(e) => {
      const v = Number(e.target.value);
      setClipStart(v);
      setClipEnd(v + 30);
    }}
    className="w-full accent-amber-500"
  />
                </label>
                <div className="flex items-end justify-end font-mono text-amber-400">
                  Clip: {clipStart}s – {clipEnd}s
                </div>
              </div>
            </div>}

          <button
    type="submit"
    disabled={busy}
    className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-stone-950 shadow-lg hover:from-amber-400 hover:to-orange-400 disabled:opacity-60"
  >
            {busy ? (editingStory ? "Saving Story..." : "Sharing Story...") : editingStory ? "Save Story Changes" : "Share to Chai Pe Charcha Stories"}
          </button>
        </form>
      </div>
    </div>;
}
export {
  StoryCreatorModal
};
