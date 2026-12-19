import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  Heart,
  Link2,
  MapPin,
  Music2,
  Pause,
  Play,
  Plus,
  Send,
  Square,
  Trash2,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";
import { playMusicPreview, playStoryChord, stopMusicPreview } from "../utils/soundAlert.js";
import { FoodVisual } from "./FoodVisual.jsx";
import { StoryCreatorModal } from "./StoryCreatorModal.jsx";

const LOCAL_SEEN_KEY = "itn_seen_stories_v1";
const STORY_DURATION_MS = 6500;
const QUICK_REACTIONS = ["❤️", "😂", "😮", "😢", "🔥", "👏", "😍"];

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
    // Ignore storage errors
  }
}

function getFontClass(fontId) {
  switch (fontId) {
    case "dazzle":
      return "font-display italic font-bold tracking-wide";
    case "doze":
      return "font-serif font-semibold tracking-tight";
    case "classic":
      return "font-display font-bold";
    case "signature":
      return "font-serif italic font-medium";
    default:
      return "font-sans font-extrabold tracking-tight";
  }
}

function StoriesCircleStrip({
  onOpenAuth,
  onOpenStoryCreator,
  title = "Tapri Stories",
  subtitle = "Unseen stories appear first with a glowing ring · Tap to watch, vote & react."
}) {
  const { stories, musicLibrary, reloadBootstrap } = useStoreBootstrap();
  const { user, isAdmin, setUser } = useAuth();
  const [localSeenIds, setLocalSeenIds] = useState(() => readLocalSeen());
  const [activeStoryId, setActiveStoryId] = useState(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [heartFlash, setHeartFlash] = useState(false);
  const [reactionFlash, setReactionFlash] = useState("");
  const [playingAudio, setPlayingAudio] = useState(false);
  const [editingStory, setEditingStory] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [questionAnswer, setQuestionAnswer] = useState("");
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const progressTimerRef = useRef(null);

  const visibleStories = useMemo(() => {
    const now = Date.now();
    return stories.filter((s) => {
      if (s.deletedFromFeed || s.isArchived) return false;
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
    () => (activeStoryId ? orderedStories.findIndex((s) => s.id === activeStoryId) : -1),
    [orderedStories, activeStoryId]
  );
  const activeStory = activeIndex >= 0 ? orderedStories[activeIndex] : null;
  const canManageActiveStory = Boolean(
    user && activeStory && (isAdmin || user.id === activeStory.authorId || user.email === activeStory.authorHandle)
  );

  const closeViewer = useCallback(() => {
    stopMusicPreview();
    setPlayingAudio(false);
    setActiveStoryId(null);
    setInsightsOpen(false);
    setProgress(0);
    setPaused(false);
  }, []);

  const markStorySeen = useCallback(
    async (storyId) => {
      setLocalSeenIds((prev) => {
        if (prev.includes(storyId)) return prev;
        const next = [...prev, storyId];
        writeLocalSeen(next);
        return next;
      });
      if (user) {
        try {
          const res = await apiRequest(`/api/stories/${storyId}/view`, { method: "POST" });
          if (res.user?.seenStoryIds) {
            setUser({ ...user, seenStoryIds: res.user.seenStoryIds });
          }
        } catch {
          // Ignore view ping errors
        }
      }
    },
    [user, setUser]
  );

  const openStoryViewer = useCallback(
    (story) => {
      stopMusicPreview();
      setPlayingAudio(false);
      setActiveStoryId(story.id);
      setProgress(0);
      setPaused(false);
      setInsightsOpen(false);
      setReplyText("");
      setQuestionAnswer("");
      playStoryChord();
      markStorySeen(story.id);
    },
    [markStorySeen]
  );

  const stepStory = useCallback(
    (dir) => {
      if (activeIndex < 0) return;
      const nextIdx = activeIndex + dir;
      if (nextIdx < 0 || nextIdx >= orderedStories.length) {
        closeViewer();
        return;
      }
      openStoryViewer(orderedStories[nextIdx]);
    },
    [activeIndex, orderedStories, closeViewer, openStoryViewer]
  );

  // Auto-advance progress timer
  useEffect(() => {
    if (!activeStory || paused || insightsOpen || editingStory) {
      clearInterval(progressTimerRef.current);
      return undefined;
    }
    const tickMs = 80;
    const stepPct = (tickMs / STORY_DURATION_MS) * 100;
    progressTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev + stepPct >= 100) {
          stepStory(1);
          return 0;
        }
        return prev + stepPct;
      });
    }, tickMs);
    return () => clearInterval(progressTimerRef.current);
  }, [activeStory, paused, insightsOpen, editingStory, stepStory]);

  // Keyboard navigation
  useEffect(() => {
    if (!activeStory) return undefined;
    const onKey = (e) => {
      if (e.target?.tagName === "INPUT" || e.target?.tagName === "TEXTAREA") return;
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowRight") stepStory(1);
      if (e.key === "ArrowLeft") stepStory(-1);
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeStory, closeViewer, stepStory]);

  useEffect(() => () => stopMusicPreview(), []);

  const handleToggleLike = async (story) => {
    if (!user) return onOpenAuth();
    try {
      await apiRequest(`/api/stories/${story.id}/like`, { method: "POST" });
      await reloadBootstrap();
    } catch {
      // Ignore
    }
  };

  const handleQuickReaction = async (emoji) => {
    if (!user || !activeStory) return onOpenAuth();
    setReactionFlash(emoji);
    setTimeout(() => setReactionFlash(""), 700);
    try {
      await apiRequest(`/api/stories/${activeStory.id}/reaction`, {
        method: "POST",
        body: JSON.stringify({ emoji })
      });
      await reloadBootstrap();
    } catch {
      // Ignore
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!activeStory || !replyText.trim()) return;
    setBusyAction(true);
    try {
      await apiRequest(`/api/stories/${activeStory.id}/reply`, {
        method: "POST",
        body: JSON.stringify({ text: replyText.trim() })
      });
      setReplyText("");
      await reloadBootstrap();
    } catch {
      // Ignore
    } finally {
      setBusyAction(false);
    }
  };

  const handlePollVote = async (optionId) => {
    if (!user) return onOpenAuth();
    if (!activeStory) return;
    try {
      await apiRequest(`/api/stories/${activeStory.id}/poll/vote`, {
        method: "POST",
        body: JSON.stringify({ optionId })
      });
      await reloadBootstrap();
    } catch {
      // Ignore
    }
  };

  const handleQuestionAnswer = async (e) => {
    e.preventDefault();
    if (!user) return onOpenAuth();
    if (!activeStory || !questionAnswer.trim()) return;
    try {
      await apiRequest(`/api/stories/${activeStory.id}/question/answer`, {
        method: "POST",
        body: JSON.stringify({ answer: questionAnswer.trim() })
      });
      setQuestionAnswer("");
      await reloadBootstrap();
    } catch {
      // Ignore
    }
  };

  const handleArchiveStory = async (story) => {
    try {
      await apiRequest(`/api/stories/${story.id}/archive`, {
        method: "POST",
        body: JSON.stringify({ archived: true })
      });
      closeViewer();
      await reloadBootstrap();
    } catch {
      // Ignore
    }
  };

  const handleDeleteStory = async (story) => {
    try {
      await apiRequest(`/api/stories/${story.id}`, { method: "DELETE" });
      closeViewer();
      await reloadBootstrap();
    } catch {
      // Ignore
    }
  };

  const handleDoubleTap = (story) => {
    setHeartFlash(true);
    setTimeout(() => setHeartFlash(false), 600);
    if (!user || !(story.likes || []).some((l) => l.userId === user.id)) {
      handleToggleLike(story);
    }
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
      startSec: story.audioClipStartSec || 0,
      durationSec: Math.max(8, (story.audioClipEndSec || 30) - (story.audioClipStartSec || 0))
    });
  };

  const visualToKey = (theme) => {
    if (theme === "bunmaska") return "bun-maska";
    if (theme === "night") return "flask-chai";
    if (theme === "charcha") return "charcha-combo";
    return "kulhad-chai";
  };

  const unseenCount = visibleStories.filter((s) => !seenSet.has(s.id)).length;

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-stone-900">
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

      {/* Horizontal Instagram Circle Strip */}
      <div className="no-scrollbar flex items-start gap-4 overflow-x-auto pb-2">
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
          const isCloseFriends = story.audienceType === "close_friends";
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => openStoryViewer(story)}
              className="group flex w-18 shrink-0 flex-col items-center gap-1.5 text-center"
            >
              <div
                className={`rounded-full p-[3px] transition-transform group-hover:scale-105 ${
                  isSeen
                    ? "bg-stone-300 dark:bg-stone-700"
                    : isCloseFriends
                      ? "bg-gradient-to-tr from-emerald-500 to-lime-400 shadow-sm"
                      : "story-ring-unseen shadow-sm"
                }`}
              >
                <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-white bg-stone-100 dark:border-stone-900 dark:bg-stone-800">
                  {story.imageUrl ? (
                    <img
                      src={story.imageUrl}
                      alt={story.title}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover ${isSeen ? "opacity-80" : ""}`}
                    />
                  ) : (
                    <FoodVisual visualKey={visualToKey(story.visualTheme)} className="h-full w-full" />
                  )}
                </div>
              </div>
              <span
                className={`w-full truncate text-[11px] ${
                  isSeen ? "font-normal text-stone-400 dark:text-stone-500" : "font-bold text-stone-900 dark:text-stone-100"
                }`}
              >
                {story.authorName.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Full-Screen Instagram Story Viewer */}
      {activeStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 text-white">
          <div className="relative flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-[#0e1013] shadow-2xl sm:h-[92vh] sm:rounded-3xl sm:border sm:border-white/10">
            {/* Progress Bars */}
            <div className="absolute top-3 right-3 left-3 z-30 flex gap-1">
              {orderedStories.map((s, idx) => {
                const widthPct = idx < activeIndex ? 100 : idx === activeIndex ? progress : 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Jump to story ${idx + 1}`}
                    onClick={() => openStoryViewer(s)}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    <div
                      className="h-full bg-white transition-all duration-75"
                      style={{ width: `${widthPct}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Header Bar */}
            <div className="absolute top-6 right-3 left-3 z-30 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 text-xs font-bold text-white">
                  {activeStory.authorName?.charAt(0).toUpperCase() || "C"}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white drop-shadow">
                    {activeStory.authorName}
                  </p>
                  {activeStory.musicTitle && (
                    <button
                      type="button"
                      onClick={() => playActiveMusic(activeStory)}
                      className="flex items-center gap-1 text-[10px] text-amber-300 drop-shadow"
                    >
                      <Music2 className="h-2.5 w-2.5" />
                      <span className="max-w-[140px] truncate">{activeStory.musicTitle}</span>
                      {playingAudio ? <Square className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "Resume" : "Pause"}
                  className="rounded-full bg-black/50 p-1.5 text-white hover:bg-black/75"
                >
                  {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={closeViewer}
                  aria-label="Close Story"
                  className="rounded-full bg-black/50 p-1.5 text-white hover:bg-black/75"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Story Visual Surface (Press & Hold to Pause, Double-Tap to Heart) */}
            <div
              onMouseDown={() => setPaused(true)}
              onMouseUp={() => setPaused(false)}
              onTouchStart={() => setPaused(true)}
              onTouchEnd={() => setPaused(false)}
              onDoubleClick={() => handleDoubleTap(activeStory)}
              style={{ background: !activeStory.imageUrl && !activeStory.videoUrl ? activeStory.bgGradient || "#1c1917" : "#000" }}
              className="relative flex-1 overflow-hidden select-none"
            >
              {activeStory.videoUrl ? (
                <video src={activeStory.videoUrl} autoPlay loop muted playsInline className="h-full w-full object-cover" />
              ) : activeStory.imageUrl ? (
                <img
                  src={activeStory.imageUrl}
                  alt={activeStory.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center opacity-25">
                  <FoodVisual visualKey={visualToKey(activeStory.visualTheme)} className="h-56 w-56" />
                </div>
              )}

              {activeStory.drawingDataUrl && (
                <img
                  src={activeStory.drawingDataUrl}
                  alt="Drawing overlay"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              )}

              {/* Left / Right Nav Arrows */}
              {activeIndex > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepStory(-1);
                  }}
                  aria-label="Previous Story"
                  className="absolute top-1/2 left-2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/80"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {activeIndex < orderedStories.length - 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepStory(1);
                  }}
                  aria-label="Next Story"
                  className="absolute top-1/2 right-2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/80"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              {/* Text Overlay */}
              {activeStory.overlayText && !(activeStory.hiddenElements || []).includes("text") && (
                <div
                  style={{
                    left: `${activeStory.elementPositions?.text?.x ?? activeStory.textPosition?.x ?? 50}%`,
                    top: `${activeStory.elementPositions?.text?.y ?? activeStory.textPosition?.y ?? 40}%`,
                    fontSize: `${activeStory.textStyle?.size || 24}px`,
                    color: activeStory.textStyle?.color || "#ffffff",
                    textAlign: activeStory.textStyle?.align || "center"
                  }}
                  className={`pointer-events-none absolute z-10 max-w-[84%] -translate-x-1/2 -translate-y-1/2 rounded-xl px-4 py-2 ${getFontClass(
                    activeStory.textStyle?.font
                  )} ${
                    activeStory.textStyle?.bgMode === "plain"
                      ? ""
                      : activeStory.textStyle?.bgMode === "outline"
                        ? "drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                        : "bg-black/65 shadow-xl backdrop-blur-xs"
                  }`}
                >
                  {activeStory.overlayText}
                </div>
              )}

              {/* Draggable Music Pill (if placed & not hidden) */}
              {activeStory.musicTitle && !(activeStory.hiddenElements || []).includes("music") && activeStory.elementPositions?.music && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playActiveMusic(activeStory);
                  }}
                  style={{
                    left: `${activeStory.elementPositions.music.x}%`,
                    top: `${activeStory.elementPositions.music.y}%`
                  }}
                  className="absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-white/25 bg-black/80 px-3 py-1 text-xs font-bold text-white shadow-xl backdrop-blur-sm"
                >
                  <Music2 className="h-3.5 w-3.5 text-amber-400" />
                  <span className="max-w-[150px] truncate">{activeStory.musicTitle}</span>
                </button>
              )}

              {/* Emoji Stickers */}
              {(activeStory.stickers || [])
                .filter((stk, idx) => stk.type === "emoji" && !(activeStory.hiddenElements || []).includes(`emoji:${idx}`))
                .map((stk) => (
                  <span
                    key={stk.id}
                    style={{ left: `${stk.x}%`, top: `${stk.y}%` }}
                    className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 text-4xl drop-shadow-lg"
                  >
                    {stk.value}
                  </span>
                ))}

              {/* Positioned Location / Mentions / Hashtag / Link / Countdown */}
              {activeStory.location && !(activeStory.hiddenElements || []).includes("location") && (
                <span
                  style={{
                    left: `${activeStory.elementPositions?.location?.x ?? 50}%`,
                    top: `${activeStory.elementPositions?.location?.y ?? 64}%`
                  }}
                  className="absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-violet-700 shadow"
                >
                  <MapPin className="h-3 w-3" />
                  {activeStory.location}
                </span>
              )}
              {(activeStory.mentions || [])
                .filter((m) => !(activeStory.hiddenElements || []).includes(`mention:${m}`))
                .map((m, i) => (
                  <span
                    key={m}
                    style={{
                      left: `${activeStory.elementPositions?.[`mention:${m}`]?.x ?? 50}%`,
                      top: `${activeStory.elementPositions?.[`mention:${m}`]?.y ?? (48 + i * 8)}%`
                    }}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-amber-600 shadow"
                  >
                    @{m.replace(/^@/, "")}
                  </span>
                ))}
              {activeStory.hashtag && !(activeStory.hiddenElements || []).includes("hashtag") && (
                <span
                  style={{
                    left: `${activeStory.elementPositions?.hashtag?.x ?? 50}%`,
                    top: `${activeStory.elementPositions?.hashtag?.y ?? 72}%`
                  }}
                  className="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-fuchsia-600 shadow"
                >
                  #{activeStory.hashtag}
                </span>
              )}
              {activeStory.linkUrl && !(activeStory.hiddenElements || []).includes("link") && (
                <a
                  href={activeStory.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: `${activeStory.elementPositions?.link?.x ?? 50}%`,
                    top: `${activeStory.elementPositions?.link?.y ?? 78}%`
                  }}
                  className="absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-blue-600 shadow hover:bg-blue-50"
                >
                  <Link2 className="h-3 w-3" />
                  Visit Link
                </a>
              )}
              {activeStory.countdown && !(activeStory.hiddenElements || []).includes("countdown") && (
                <span
                  style={{
                    left: `${activeStory.elementPositions?.countdown?.x ?? 50}%`,
                    top: `${activeStory.elementPositions?.countdown?.y ?? 30}%`
                  }}
                  className="absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 px-3 py-1 text-[11px] font-bold text-white shadow"
                >
                  <Clock className="h-3 w-3" />
                  {activeStory.countdown.title}
                </span>
              )}

              {/* Interactive Poll & Question Box */}
              <div className="absolute right-4 bottom-4 left-4 z-20 flex flex-col items-center gap-2">
                {activeStory.poll && !(activeStory.hiddenElements || []).includes("poll") && Array.isArray(activeStory.poll.options) && (
                  <div className="w-full max-w-xs rounded-2xl bg-white/95 p-3 text-stone-900 shadow-2xl backdrop-blur-sm">
                    <p className="text-center text-xs font-extrabold">{activeStory.poll.question}</p>
                    <div className="mt-2 space-y-1.5">
                      {(() => {
                        const totalVotes = activeStory.poll.options.reduce(
                          (acc, o) => acc + (Array.isArray(o.votes) ? o.votes.length : 0),
                          0
                        );
                        return activeStory.poll.options.map((opt) => {
                          const count = Array.isArray(opt.votes) ? opt.votes.length : 0;
                          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                          const voted = user && Array.isArray(opt.votes) && opt.votes.includes(user.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePollVote(opt.id);
                              }}
                              className={`relative w-full overflow-hidden rounded-xl border px-3 py-1.5 text-left text-[11px] font-bold transition ${
                                voted ? "border-amber-500 bg-amber-50" : "border-stone-200 bg-stone-50 hover:bg-stone-100"
                              }`}
                            >
                              <div
                                className="absolute inset-y-0 left-0 bg-amber-300/45 transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                              <span className="relative flex justify-between">
                                <span>{opt.label}</span>
                                <span className="font-mono">{totalVotes > 0 ? `${pct}%` : ""}</span>
                              </span>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* Question Box */}
                {activeStory.questionBox && !(activeStory.hiddenElements || []).includes("question") && (
                  <form
                    onSubmit={handleQuestionAnswer}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-xs rounded-2xl bg-white/95 p-3 text-stone-900 shadow-2xl"
                  >
                    <p className="text-center text-[10px] font-bold uppercase text-purple-600">
                      {activeStory.questionBox.prompt}
                    </p>
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={questionAnswer}
                        onChange={(e) => setQuestionAnswer(e.target.value)}
                        onFocus={() => setPaused(true)}
                        onBlur={() => setPaused(false)}
                        placeholder="Type your answer..."
                        className="flex-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] text-stone-900 placeholder:text-stone-400"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-purple-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                      >
                        Send
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {(heartFlash || reactionFlash) && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                  {reactionFlash ? (
                    <span className="animate-bounce text-7xl drop-shadow-2xl">{reactionFlash}</span>
                  ) : (
                    <Heart className="h-20 w-20 fill-red-500 text-red-500 drop-shadow-2xl" />
                  )}
                </div>
              )}
            </div>

            {/* Bottom Interactive Bar (Quick Reactions, Reply, Like, Owner Controls) */}
            <div className="space-y-2 border-t border-white/10 bg-[#0e1013] px-3 py-3">
              {/* Quick Emoji Reactions */}
              <div className="flex items-center justify-between gap-1">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleQuickReaction(emoji)}
                    className="rounded-full bg-white/10 px-2 py-1 text-base transition hover:scale-125 hover:bg-white/20"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <form onSubmit={handleReplySubmit} className="flex flex-1 items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1.5">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onFocus={() => setPaused(true)}
                    onBlur={() => setPaused(false)}
                    placeholder="Send a reply..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button type="submit" disabled={busyAction} className="text-amber-400 hover:text-amber-300">
                    <Send className="h-4 w-4" />
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => handleToggleLike(activeStory)}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
                    user && (activeStory.likes || []).some((l) => l.userId === user.id)
                      ? "border-rose-500 bg-rose-600 text-white"
                      : "border-white/20 bg-white/10 text-white"
                  }`}
                >
                  <Heart className="h-4 w-4 fill-current" />
                </button>

                {canManageActiveStory && (
                  <button
                    type="button"
                    onClick={() => setInsightsOpen((v) => !v)}
                    className="flex h-9 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 text-[11px] font-bold text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {(activeStory.views || []).length}
                  </button>
                )}
              </div>
            </div>

            {/* Owner Insights & Management Drawer */}
            {insightsOpen && canManageActiveStory && (
              <div className="absolute right-0 bottom-0 left-0 z-40 max-h-[65%] overflow-y-auto rounded-t-3xl bg-[#181b1f] p-4 shadow-2xl">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Story Insights &amp; Controls
                  </h4>
                  <button type="button" onClick={() => setInsightsOpen(false)} className="text-xs text-white/70">
                    Close
                  </button>
                </div>

                <div className="mb-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      stopMusicPreview();
                      setEditingStory(activeStory);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-amber-300"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchiveStory(activeStory)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-sky-300"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteStory(activeStory)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600/80 px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <p className="font-semibold text-white/70">
                      Viewers ({(activeStory.views || []).length}) · Likes ({(activeStory.likes || []).length})
                    </p>
                    <div className="mt-1 space-y-1">
                      {(activeStory.views || []).map((v) => (
                        <p key={v.userId} className="rounded bg-white/5 px-2 py-1 text-[11px] text-white/85">
                          {v.userName}
                        </p>
                      ))}
                    </div>
                  </div>
                  {(activeStory.replies || []).length > 0 && (
                    <div>
                      <p className="font-semibold text-white/70">Replies ({activeStory.replies.length})</p>
                      <div className="mt-1 space-y-1">
                        {activeStory.replies.map((r) => (
                          <div key={r.id} className="rounded bg-white/5 px-2 py-1.5 text-[11px]">
                            <span className="font-bold text-amber-300">{r.userName}: </span>
                            <span>{r.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {(activeStory.questionBox?.answers || []).length > 0 && (
                    <div>
                      <p className="font-semibold text-white/70">
                        Question Answers ({activeStory.questionBox.answers.length})
                      </p>
                      <div className="mt-1 space-y-1">
                        {activeStory.questionBox.answers.map((a) => (
                          <div key={a.id} className="rounded bg-purple-500/20 px-2 py-1.5 text-[11px]">
                            <span className="font-bold text-purple-200">{a.userName}: </span>
                            <span>{a.answer}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <StoryCreatorModal
        open={Boolean(editingStory)}
        editingStory={editingStory}
        onClose={() => setEditingStory(null)}
        onCreated={() => reloadBootstrap()}
      />
    </div>
  );
}

export { StoriesCircleStrip };
