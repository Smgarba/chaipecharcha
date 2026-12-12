import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Edit3, Heart, Music2, Play, Plus, Square, Trash2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";
import { playMusicPreview, playStoryChord, stopMusicPreview } from "../utils/soundAlert.js";
import { FoodVisual } from "./FoodVisual.jsx";
import { StoryCreatorModal } from "./StoryCreatorModal.jsx";
const LOCAL_SEEN_KEY = "itn_seen_stories_v1";
function readLocalSeen() {
  try {
    const raw = localStorage.getItem(LOCAL_SEEN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function writeLocalSeen(ids) {
  try {
    localStorage.setItem(LOCAL_SEEN_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
  }
}
function StoriesCircleStrip({
  onOpenAuth,
  onOpenStoryCreator,
  title = "Tapri Stories",
  subtitle = "Unseen stories appear first with a glowing ring \xB7 Seen stories move to the end."
}) {
  const { stories, musicLibrary, reloadBootstrap } = useStoreBootstrap();
  const { user, isAdmin, setUser } = useAuth();
  const [localSeenIds, setLocalSeenIds] = useState(() => readLocalSeen());
  const [activeStoryId, setActiveStoryId] = useState(null);
  const [scrubberSec, setScrubberSec] = useState(15);
  const [heartFlash, setHeartFlash] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [editingStory, setEditingStory] = useState(null);
  const visibleStories = useMemo(() => {
    const now = Date.now();
    return stories.filter((s) => {
      if (s.deletedFromFeed) return false;
      const createdMs = new Date(s.createdAt).getTime();
      return Number.isNaN(createdMs) ? true : now - createdMs <= 24 * 60 * 60 * 1000;
    });
  }, [stories]);
  const seenSet = useMemo(() => {
    const set = new Set(localSeenIds);
    if (user?.seenStoryIds) {
      for (const id of user.seenStoryIds) set.add(id);
    }
    return set;
  }, [localSeenIds, user?.seenStoryIds]);
  const orderedStories = useMemo(() => {
    const unseen = visibleStories.filter((s) => !seenSet.has(s.id));
    const seen = visibleStories.filter((s) => seenSet.has(s.id));
    return [...unseen, ...seen];
  }, [visibleStories, seenSet]);
  const activeIndex = useMemo(
    () => activeStoryId ? orderedStories.findIndex((s) => s.id === activeStoryId) : -1,
    [orderedStories, activeStoryId]
  );
  const activeStory = activeIndex >= 0 ? orderedStories[activeIndex] : null;
  const canManageActiveStory = Boolean(
    user && activeStory && (isAdmin || user.id === activeStory.authorId || user.email === activeStory.authorHandle)
  );
  useEffect(() => {
    return () => {
      stopMusicPreview();
    };
  }, []);
  const markStorySeen = async (storyId) => {
    if (!localSeenIds.includes(storyId)) {
      const next = [...localSeenIds, storyId];
      setLocalSeenIds(next);
      writeLocalSeen(next);
    }
    if (user && !(user.seenStoryIds || []).includes(storyId)) {
      try {
        const res = await apiRequest(
          `/api/stories/${storyId}/seen`,
          {
            method: "POST"
          }
        );
        const updatedSeen = res.user?.seenStoryIds || res.seenStoryIds || [...user.seenStoryIds || [], storyId];
        setUser({ ...user, seenStoryIds: updatedSeen });
      } catch {
      }
    }
  };
  const openStoryViewer = (story) => {
    stopMusicPreview();
    setPlayingAudio(false);
    setActiveStoryId(story.id);
    setScrubberSec(story.audioClipStartSec);
    playStoryChord();
    markStorySeen(story.id);
  };
  const closeViewer = () => {
    stopMusicPreview();
    setPlayingAudio(false);
    setActiveStoryId(null);
  };
  const stepStory = (dir) => {
    if (activeIndex < 0) return;
    const nextIdx = activeIndex + dir;
    if (nextIdx < 0 || nextIdx >= orderedStories.length) {
      closeViewer();
      return;
    }
    openStoryViewer(orderedStories[nextIdx]);
  };
  const handleToggleLike = async (story) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await apiRequest(`/api/stories/${story.id}/like`, {
        method: "POST"
      });
      await reloadBootstrap();
    } catch {
    }
  };
  const handleDoubleTap = (story) => {
    setHeartFlash(true);
    setTimeout(() => setHeartFlash(false), 600);
    if (!user || !story.likes.some((l) => l.userId === user.id)) {
      handleToggleLike(story);
    }
  };
  const visualToKey = (theme) => {
    if (theme === "bunmaska") return "bun-maska";
    if (theme === "night") return "flask-chai";
    if (theme === "charcha") return "charcha-combo";
    return "kulhad-chai";
  };
  const playActiveMusic = (story) => {
    if (playingAudio) {
      stopMusicPreview();
      setPlayingAudio(false);
      return;
    }
    const libTrack = musicLibrary.find((t) => t.id === story.musicTrackId);
    setPlayingAudio(true);
    playMusicPreview({
      audioDataUrl: story.audioDataUrl || libTrack?.audioDataUrl,
      synthNotes: libTrack?.synthNotes,
      startSec: story.audioClipStartSec,
      durationSec: Math.max(8, story.audioClipEndSec - story.audioClipStartSec)
    });
  };
  const unseenCount = visibleStories.filter((s) => !seenSet.has(s.id)).length;
  const handleDeleteOwnStory = async (story) => {
    try {
      await apiRequest(`/api/stories/${story.id}`, { method: "DELETE" });
      closeViewer();
      await reloadBootstrap();
    } catch {
    }
  };
  return <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-stone-900">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">{title}</h2>
            <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              {unseenCount} Unseen · {visibleStories.length} Live (24h)
            </span>
          </div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">{subtitle}</p>
        </div>
        <button
    type="button"
    onClick={onOpenStoryCreator}
    className="btn-3d-bevel inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-rose-600 px-3 py-1.5 text-xs font-bold text-white"
  >
          <Plus className="h-3.5 w-3.5" />
          Add Story
        </button>
      </div>

      {
    /* Horizontal Instagram Circle Strip */
  }
      <div className="flex items-start gap-4 overflow-x-auto pb-2">
        {
    /* + Your Story Circle */
  }
        <button
    type="button"
    onClick={onOpenStoryCreator}
    className="group flex w-18 shrink-0 flex-col items-center gap-1.5 text-center"
  >
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-amber-500 bg-amber-50/70 transition group-hover:scale-105 dark:bg-amber-950/30">
            <span className="font-display text-lg font-bold text-amber-800 dark:text-amber-300">
              {user ? user.fullName.charAt(0).toUpperCase() : "+"}
            </span>
            <span className="absolute right-0 bottom-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-600 text-white dark:border-stone-900">
              <Plus className="h-3 w-3 stroke-[3]" />
            </span>
          </div>
          <span className="w-full truncate text-[11px] font-semibold text-stone-700 dark:text-stone-300">
            Your Story
          </span>
        </button>

        {orderedStories.map((story) => {
    const isSeen = seenSet.has(story.id);
    return <button
      key={story.id}
      type="button"
      onClick={() => openStoryViewer(story)}
      className="group flex w-18 shrink-0 flex-col items-center gap-1.5 text-center"
    >
              <div
      className={`rounded-full p-[3px] transition-transform group-hover:scale-105 ${isSeen ? "bg-stone-300 dark:bg-stone-700" : "story-ring-unseen shadow-sm"}`}
    >
                <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-white bg-stone-100 dark:border-stone-900 dark:bg-stone-800">
                  {story.imageUrl ? <img
      src={story.imageUrl}
      alt={story.title}
      referrerPolicy="no-referrer"
      className={`h-full w-full object-cover ${isSeen ? "opacity-80" : ""}`}
    /> : <FoodVisual visualKey={visualToKey(story.visualTheme)} className="h-full w-full" />}
                </div>
              </div>
              <span
      className={`w-full truncate text-[11px] ${isSeen ? "font-normal text-stone-400 dark:text-stone-500" : "font-bold text-stone-900 dark:text-stone-100"}`}
    >
                {story.authorName.split(" ")[0]}
              </span>
            </button>;
  })}
      </div>

      {
    /* Instagram Story Viewer Modal */
  }
      {activeStory && <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/85 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-stone-700 bg-stone-900 text-stone-100 shadow-2xl">
            {
    /* Story Progress Bars */
  }
            <div className="absolute top-2.5 right-12 left-3 z-10 flex gap-1">
              {orderedStories.map((s, idx) => <button
    key={s.id}
    type="button"
    aria-label={`Jump to story ${idx + 1}`}
    onClick={() => openStoryViewer(s)}
    className={`h-1 flex-1 rounded-full transition ${idx < activeIndex ? "bg-white" : idx === activeIndex ? "bg-amber-400" : "bg-white/30"}`}
  />)}
            </div>

            <button
    type="button"
    onClick={closeViewer}
    className="absolute top-3 right-3 z-20 rounded-lg bg-stone-950/70 p-1.5 text-stone-200 hover:bg-stone-800"
    aria-label="Close Story"
  >
              <X className="h-5 w-5" />
            </button>

            <div
    className="relative h-72 cursor-pointer select-none overflow-hidden"
    onDoubleClick={() => handleDoubleTap(activeStory)}
  >
              {activeStory.imageUrl ? <img
    src={activeStory.imageUrl}
    alt={activeStory.title}
    referrerPolicy="no-referrer"
    className="h-full w-full object-cover"
  /> : <FoodVisual visualKey={visualToKey(activeStory.visualTheme)} className="h-full w-full" />}

              {
    /* Left / Right Story Tap Arrows */
  }
              {activeIndex > 0 && <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      stepStory(-1);
    }}
    aria-label="Previous Story"
    className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-stone-950/60 p-1.5 text-white hover:bg-stone-950"
  >
                  <ChevronLeft className="h-4 w-4" />
                </button>}
              {activeIndex < orderedStories.length - 1 && <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      stepStory(1);
    }}
    aria-label="Next Story"
    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-stone-950/60 p-1.5 text-white hover:bg-stone-950"
  >
                  <ChevronRight className="h-4 w-4" />
                </button>}

              {activeStory.overlayText && <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                  <span className="rounded-2xl bg-stone-950/75 px-4 py-2 text-center font-display text-xl font-bold text-white shadow-xl">
                    {activeStory.overlayText}
                  </span>
                </div>}
              {heartFlash && <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <Heart className="h-16 w-16 fill-red-500 text-red-500 drop-shadow-lg" />
                </div>}
              <p className="absolute bottom-2 left-3 rounded bg-stone-950/70 px-2 py-0.5 text-[10px] text-stone-200">
                Double-tap to heart · {seenSet.has(activeStory.id) ? "Seen" : "New"}
              </p>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <p className="font-mono text-[11px] text-amber-400">
                  {activeStory.authorName} · {activeStory.authorHandle}
                </p>
                <h3 className="mt-0.5 font-display text-xl font-bold">{activeStory.title}</h3>
                <p className="mt-1 text-sm text-stone-300">{activeStory.caption}</p>
              </div>

              <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3">
                <div className="flex items-center justify-between text-xs text-stone-300">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Music2 className="h-3.5 w-3.5 text-amber-400" />
                    {activeStory.musicTitle} — {activeStory.musicArtist}
                  </span>
                  <button
    type="button"
    onClick={() => playActiveMusic(activeStory)}
    className="inline-flex items-center gap-1 rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white"
  >
                    {playingAudio ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {playingAudio ? "Stop" : "Play Clip"}
                  </button>
                </div>
                <input
    type="range"
    min={activeStory.audioClipStartSec}
    max={activeStory.audioClipEndSec}
    value={scrubberSec}
    onChange={(e) => setScrubberSec(Number(e.target.value))}
    className="mt-2 w-full accent-amber-500"
  />
                <div className="flex justify-between font-mono text-[10px] text-stone-400">
                  <span>{scrubberSec}s</span>
                  <span>
                    Clip: {activeStory.audioClipStartSec}s – {activeStory.audioClipEndSec}s
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-800 pt-3">
                <div className="flex items-center gap-2">
                  <button
    type="button"
    onClick={() => handleToggleLike(activeStory)}
    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${user && activeStory.likes.some((l) => l.userId === user.id) ? "bg-red-600 text-white" : "border border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700"}`}
  >
                    <Heart className="h-4 w-4 fill-current" />
                    Like ({activeStory.likes.length})
                  </button>
                  {canManageActiveStory && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          stopMusicPreview();
                          setPlayingAudio(false);
                          setEditingStory(activeStory);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-stone-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOwnStory(activeStory)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-700/80 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </>
                  )}
                </div>
                <span className="text-xs text-stone-400">
                  {activeStory.mediaType === "photo" ? "Photo Story" : "Tapri Reel"}
                </span>
              </div>

              {(isAdmin || user && user.email === activeStory.authorHandle) && activeStory.likes.length > 0 && <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    Liked By ({activeStory.likes.length})
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-stone-300">
                    {activeStory.likes.map((l) => <li key={l.userId} className="flex justify-between">
                        <span>{l.userName}</span>
                        <span className="font-mono text-stone-400">{l.userEmail}</span>
                      </li>)}
                  </ul>
                </div>}
            </div>
          </div>
        </div>}

      <StoryCreatorModal
        open={Boolean(editingStory)}
        editingStory={editingStory}
        onClose={() => setEditingStory(null)}
        onCreated={() => reloadBootstrap()}
      />
    </div>;
}
export {
  StoriesCircleStrip
};
