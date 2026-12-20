import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AtSign,
  Bookmark,
  Camera,
  Check,
  Clock,
  EyeOff,
  Globe,
  Hash,
  HelpCircle,
  ImagePlus,
  Layers,
  Link2,
  MapPin,
  Music2,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Settings,
  Smile,
  Sparkles,
  Square,
  Sticker,
  Trash2,
  Type,
  Users,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest } from "../services/api.js";
import { playMusicPreview, stopMusicPreview } from "../utils/soundAlert.js";
import { FoodVisual } from "./FoodVisual.jsx";
import { LocationAutocompleteInput } from "./LocationAutocompleteInput.jsx";

const SAVED_MUSIC_KEY = "cpc_saved_music_ids_v1";

const FONT_STYLES = [
  { id: "dazzle", label: "Dazzle", className: "font-display italic font-bold tracking-wide" },
  { id: "doze", label: "Doze", className: "font-serif tracking-tight font-semibold" },
  { id: "modern", label: "Modern", className: "font-sans font-extrabold tracking-tight" },
  { id: "classic", label: "Classic", className: "font-display font-bold" },
  { id: "signature", label: "Signature", className: "font-serif italic font-medium" }
];

const TEXT_COLORS = ["#ffffff", "#fde047", "#fb923c", "#f43f5e", "#34d399", "#38bdf8", "#c084fc", "#1c1917"];
const BRUSH_COLORS = ["#ffffff", "#fde047", "#fb923c", "#ef4444", "#22c55e", "#3b82f6", "#ec4899"];
const EMOJI_PACK = ["☕", "🔥", "❤️", "✨", "🌙", "🥰", "😂", "👏", "😍", "🎉", "❄️", "🎄", "🛵", "⭐"];

const BRANDED_TEMPLATES = [
  {
    id: "tpl_night_chai",
    label: "Midnight Chai",
    theme: "kulhad",
    gradient: "linear-gradient(135deg,#1c1917 0%,#78350f 55%,#451a03 100%)",
    overlay: "Raat ki chai, ab ghar baithe! ☕"
  },
  {
    id: "tpl_indore_vibe",
    label: "Indore Adda",
    theme: "charcha",
    gradient: "linear-gradient(135deg,#31102f 0%,#9d174d 50%,#ea580c 100%)",
    overlay: "Indore Chai Club · Late Night Vibe"
  },
  {
    id: "tpl_christmas",
    label: "Winter Warmth",
    theme: "night",
    gradient: "linear-gradient(135deg,#052e16 0%,#14532d 55%,#7f1d1d 100%)",
    overlay: "Warm Cinnamon Chai & Cozy Nights ❄️"
  },
  {
    id: "tpl_bun_maska",
    label: "Chai + Bun",
    theme: "bunmaska",
    gradient: "linear-gradient(135deg,#451a03 0%,#b45309 55%,#f59e0b 100%)",
    overlay: "Best combo? Bun Maska + Adrak Chai!"
  }
];

const DEFAULT_POSITIONS = {
  text: { x: 50, y: 42 },
  music: { x: 50, y: 20 },
  location: { x: 50, y: 60 },
  hashtag: { x: 50, y: 68 },
  link: { x: 50, y: 74 },
  poll: { x: 50, y: 54 },
  question: { x: 50, y: 62 },
  countdown: { x: 50, y: 30 }
};

function readSavedMusic() {
  try {
    const raw = localStorage.getItem(SAVED_MUSIC_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeSavedMusic(ids) {
  try {
    localStorage.setItem(SAVED_MUSIC_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore storage errors
  }
}

function isOffScreen(pos) {
  if (!pos) return false;
  return pos.x < 0 || pos.x > 100 || pos.y < 0 || pos.y > 100;
}

function StoryCreatorModal({ open, onClose, onCreated, editingStory = null }) {
  const { user } = useAuth();
  const { musicLibrary: contextMusic, reloadBootstrap } = useStoreBootstrap();
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const cameraVideoRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const canvasRef = useRef(null);
  const editorBoxRef = useRef(null);
  const trashZoneRef = useRef(null);

  // Live synced song list (includes Admin uploads fetched fresh from /api/music)
  const [liveMusic, setLiveMusic] = useState([]);

  // "picker" | "camera" | "editor"
  const [step, setStep] = useState("picker");
  const [sheet, setSheet] = useState("none");

  // Media / template state
  const [title, setTitle] = useState("Midnight Chai Vibe");
  const [caption, setCaption] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [visualTheme, setVisualTheme] = useState("kulhad");
  const [bgGradient, setBgGradient] = useState(BRANDED_TEMPLATES[0].gradient);
  const [mediaType, setMediaType] = useState("illustration");
  const [selectedFrame, setSelectedFrame] = useState("none");

  // Text overlay tool
  const [overlayText, setOverlayText] = useState("");
  const [textFont, setTextFont] = useState("modern");
  const [textColor, setTextColor] = useState("#ffffff");
  const [textBgMode, setTextBgMode] = useState("solid");
  const [textAlign, setTextAlign] = useState("center");
  const [textSize, setTextSize] = useState(24);

  // Universal draggable positions & off-screen hidden items
  const [positions, setPositions] = useState({ ...DEFAULT_POSITIONS });
  const [hiddenIds, setHiddenIds] = useState([]);
  const [draggingId, setDraggingId] = useState(null);
  const [overTrash, setOverTrash] = useState(false);
  const dragMetaRef = useRef({ id: null, overTrash: false });
  const [hintToast, setHintToast] = useState("");

  // Drawing pen tool
  const [brushColor, setBrushColor] = useState("#fde047");
  const [brushSize, setBrushSize] = useState(5);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStrokes, setDrawStrokes] = useState([]);
  const [hasDrawing, setHasDrawing] = useState(false);

  // Music picker
  const [selectedTrackId, setSelectedTrackId] = useState("");
  const [musicSearch, setMusicSearch] = useState("");
  const [musicTab, setMusicTab] = useState("for_you");
  const [savedMusicIds, setSavedMusicIds] = useState(() => readSavedMusic());
  const [clipStart, setClipStart] = useState(0);
  const [playingTrackId, setPlayingTrackId] = useState(null);

  // Interactive stickers
  const [stickerSearch, setStickerSearch] = useState("");
  const [locationText, setLocationText] = useState("");
  const [mentionInput, setMentionInput] = useState("");
  const [mentions, setMentions] = useState([]);
  const [hashtagText, setHashtagText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOpt1, setPollOpt1] = useState("Adrak Chai");
  const [pollOpt2, setPollOpt2] = useState("Masala Chai");
  const [pollEnabled, setPollEnabled] = useState(false);
  const [questionPrompt, setQuestionPrompt] = useState("");
  const [questionEnabled, setQuestionEnabled] = useState(false);
  const [countdownTitle, setCountdownTitle] = useState("");
  const [countdownDate, setCountdownDate] = useState("");
  const [countdownEnabled, setCountdownEnabled] = useState(false);
  const [emojiStickers, setEmojiStickers] = useState([]);

  // Settings / audience
  const [audienceType, setAudienceType] = useState("public");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const flashHint = (msg) => {
    setHintToast(msg);
    setTimeout(() => setHintToast((prev) => (prev === msg ? "" : prev)), 2200);
  };

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
  };

  const fetchLatestMusic = async () => {
    try {
      const res = await apiRequest("/api/music");
      if (Array.isArray(res?.musicLibrary)) {
        setLiveMusic(res.musicLibrary);
      }
    } catch {
      // Fallback to context musicLibrary
    }
  };

  // Merged music catalog prioritizing live API data (so Admin uploads always appear immediately)
  const musicCatalog = useMemo(() => {
    const source = liveMusic.length > 0 ? liveMusic : contextMusic || [];
    const seen = new Set();
    const out = [];
    for (const t of [...source, ...(contextMusic || [])]) {
      if (!t || !t.id || seen.has(t.id)) continue;
      seen.add(t.id);
      out.push(t);
    }
    return out;
  }, [liveMusic, contextMusic]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      stopMusicPreview();
      return;
    }
    fetchLatestMusic();
    setError("");
    setSheet("none");
    setPlayingTrackId(null);
    setDraggingId(null);
    setOverTrash(false);
    if (editingStory) {
      setStep("editor");
      setTitle(editingStory.title || "Midnight Chai Vibe");
      setCaption(editingStory.caption || "");
      setOverlayText(editingStory.overlayText || "");
      setImageUrl(editingStory.imageUrl || "");
      setVideoUrl(editingStory.videoUrl || "");
      setMediaType(editingStory.mediaType || (editingStory.imageUrl ? "photo" : "illustration"));
      setVisualTheme(editingStory.visualTheme || "kulhad");
      setBgGradient(editingStory.bgGradient || BRANDED_TEMPLATES[0].gradient);
      setSelectedTrackId(editingStory.musicTrackId || "");
      setClipStart(Number(editingStory.audioClipStartSec) || 0);
      setLocationText(editingStory.location || "");
      setMentions(Array.isArray(editingStory.mentions) ? editingStory.mentions : []);
      setHashtagText(editingStory.hashtag || "");
      setLinkUrl(editingStory.linkUrl || "");
      setAudienceType(editingStory.audienceType || "public");
      setPositions({
        ...DEFAULT_POSITIONS,
        ...(editingStory.textPosition ? { text: editingStory.textPosition } : {}),
        ...(editingStory.elementPositions || {})
      });
      setHiddenIds(Array.isArray(editingStory.hiddenElements) ? editingStory.hiddenElements : []);
      if (editingStory.poll) {
        setPollEnabled(true);
        setPollQuestion(editingStory.poll.question || "");
        setPollOpt1(editingStory.poll.options?.[0]?.label || "Yes");
        setPollOpt2(editingStory.poll.options?.[1]?.label || "No");
      } else {
        setPollEnabled(false);
      }
      if (editingStory.questionBox) {
        setQuestionEnabled(true);
        setQuestionPrompt(editingStory.questionBox.prompt || "");
      } else {
        setQuestionEnabled(false);
      }
      setCountdownEnabled(Boolean(editingStory.countdown));
      setCountdownTitle(editingStory.countdown?.title || "");
      setCountdownDate(editingStory.countdown?.targetIso ? editingStory.countdown.targetIso.slice(0, 16) : "");
      setEmojiStickers(
        (editingStory.stickers || [])
          .filter((s) => s.type === "emoji")
          .map((s) => ({ emoji: s.value, x: Number(s.x) || 50, y: Number(s.y) || 50 }))
      );
    } else {
      setStep("picker");
      setTitle("Midnight Chai Vibe");
      setCaption("");
      setOverlayText("");
      setImageUrl("");
      setVideoUrl("");
      setMediaType("illustration");
      setVisualTheme("kulhad");
      setBgGradient(BRANDED_TEMPLATES[0].gradient);
      setSelectedFrame("none");
      setTextFont("modern");
      setTextColor("#ffffff");
      setTextBgMode("solid");
      setTextAlign("center");
      setTextSize(24);
      setPositions({ ...DEFAULT_POSITIONS });
      setHiddenIds([]);
      setDrawStrokes([]);
      setHasDrawing(false);
      setSelectedTrackId("");
      setClipStart(0);
      setLocationText("");
      setMentions([]);
      setHashtagText("");
      setLinkUrl("");
      setPollEnabled(false);
      setPollQuestion("");
      setQuestionEnabled(false);
      setQuestionPrompt("");
      setCountdownEnabled(false);
      setCountdownTitle("");
      setCountdownDate("");
      setEmojiStickers([]);
      setAudienceType("public");
    }
  }, [open, editingStory]);

  // Refetch songs whenever Music sheet opens so latest admin uploads appear
  useEffect(() => {
    if (open && sheet === "music") {
      fetchLatestMusic();
    }
  }, [open, sheet]);

  const filteredTracks = useMemo(() => {
    const q = musicSearch.trim().toLowerCase();
    return musicCatalog.filter((t) => {
      const isAdminTrack = Boolean(t.uploadedBy) || String(t.category || "").toLowerCase().includes("admin");
      if (musicTab === "saved" && !savedMusicIds.includes(t.id)) return false;
      if (musicTab === "admin" && !isAdminTrack) return false;
      if (musicTab === "original" && !/itn|tapri|chai|indore|original/i.test(`${t.artist} ${t.title}`)) {
        return false;
      }
      if (musicTab === "trending" && !t.isTrending && !isAdminTrack) return false;
      if (!q) return true;
      return `${t.title} ${t.artist} ${t.category || ""} ${t.genre || ""}`.toLowerCase().includes(q);
    });
  }, [musicCatalog, musicSearch, musicTab, savedMusicIds]);

  const selectedTrack = useMemo(
    () => musicCatalog.find((m) => m.id === selectedTrackId) || null,
    [musicCatalog, selectedTrackId]
  );

  if (!open) return null;

  const getPos = (id, fallback) => positions[id] || fallback || { x: 50, y: 50 };

  const removeElementById = (id) => {
    if (id === "text") {
      setOverlayText("");
      flashHint("Text deleted");
    } else if (id === "music") {
      stopMusicPreview();
      setPlayingTrackId(null);
      setSelectedTrackId("");
      flashHint("Music removed");
    } else if (id === "location") {
      setLocationText("");
      flashHint("Location removed");
    } else if (id === "hashtag") {
      setHashtagText("");
      flashHint("Hashtag removed");
    } else if (id === "link") {
      setLinkUrl("");
      flashHint("Link removed");
    } else if (id === "poll") {
      setPollEnabled(false);
      setPollQuestion("");
      flashHint("Poll deleted");
    } else if (id === "question") {
      setQuestionEnabled(false);
      setQuestionPrompt("");
      flashHint("Question box deleted");
    } else if (id === "countdown") {
      setCountdownEnabled(false);
      setCountdownTitle("");
      flashHint("Countdown deleted");
    } else if (id.startsWith("mention:")) {
      const target = id.slice("mention:".length);
      setMentions((prev) => prev.filter((m) => m !== target));
      flashHint(`@${target} removed`);
    } else if (id.startsWith("emoji:")) {
      const idx = Number(id.slice("emoji:".length));
      setEmojiStickers((prev) => prev.filter((_, i) => i !== idx));
      flashHint("Emoji deleted");
    }
    setHiddenIds((prev) => prev.filter((hid) => hid !== id));
  };

  // Universal Drag Start / Move / End with bottom Trash Bin hit detection & off-screen hide
  const startDrag = (id) => (e) => {
    if (sheet === "draw") return;
    e.stopPropagation();
    if (e.currentTarget.setPointerCapture && e.pointerId !== undefined) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    }
    dragMetaRef.current = { id, overTrash: false };
    setDraggingId(id);
    setOverTrash(false);
  };

  const handleEditorPointerMove = (e) => {
    const activeId = dragMetaRef.current.id;
    if (!activeId || !editorBoxRef.current) return;
    const rect = editorBoxRef.current.getBoundingClientRect();
    // Generous bounds (-45%..145% X, -25%..125% Y) so users can drag items off-screen to hide like Instagram!
    const x = Math.min(145, Math.max(-45, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(125, Math.max(-25, ((e.clientY - rect.top) / rect.height) * 100));

    if (activeId.startsWith("emoji:")) {
      const idx = Number(activeId.slice("emoji:".length));
      setEmojiStickers((prev) => prev.map((em, i) => (i === idx ? { ...em, x, y } : em)));
    } else {
      setPositions((prev) => ({ ...prev, [activeId]: { x, y } }));
    }

    // Check bottom Trash Bin ("delete ki balti") collision
    let insideTrash = false;
    if (trashZoneRef.current) {
      const tr = trashZoneRef.current.getBoundingClientRect();
      const pad = 28;
      insideTrash =
        e.clientX >= tr.left - pad &&
        e.clientX <= tr.right + pad &&
        e.clientY >= tr.top - pad &&
        e.clientY <= tr.bottom + pad;
    } else {
      insideTrash = y >= 82 && x >= 30 && x <= 70;
    }
    dragMetaRef.current.overTrash = insideTrash;
    setOverTrash(insideTrash);
  };

  const handleEditorPointerUp = () => {
    const { id, overTrash: shouldDelete } = dragMetaRef.current;
    if (!id) return;
    dragMetaRef.current = { id: null, overTrash: false };
    setDraggingId(null);
    setOverTrash(false);

    if (shouldDelete) {
      removeElementById(id);
      return;
    }

    // Check if dragged past edge -> mark hidden like Instagram off-screen tuck
    const pos = id.startsWith("emoji:")
      ? emojiStickers[Number(id.slice("emoji:".length))]
      : positions[id];
    if (pos && isOffScreen(pos)) {
      setHiddenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      flashHint("Tucked off-screen (tap Hidden pill to bring back)");
    } else {
      setHiddenIds((prev) => prev.filter((hid) => hid !== id));
    }
  };

  const restoreHiddenElement = (id) => {
    setHiddenIds((prev) => prev.filter((hid) => hid !== id));
    if (id.startsWith("emoji:")) {
      const idx = Number(id.slice("emoji:".length));
      setEmojiStickers((prev) => prev.map((em, i) => (i === idx ? { ...em, x: 50, y: 45 } : em)));
    } else {
      setPositions((prev) => ({ ...prev, [id]: DEFAULT_POSITIONS[id] || { x: 50, y: 50 } }));
    }
    flashHint("Item restored to center");
  };

  const handleClose = () => {
    stopCamera();
    stopMusicPreview();
    setPlayingTrackId(null);
    onClose();
  };

  const openCamera = async () => {
    setError("");
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError("Camera access is not supported on this browser. Please upload a photo instead.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      cameraStreamRef.current = stream;
      setStep("camera");
      setTimeout(() => {
        if (cameraVideoRef.current) cameraVideoRef.current.srcObject = stream;
      }, 60);
    } catch {
      setError("Camera permission denied. Please pick a photo from gallery.");
    }
  };

  const captureCameraPhoto = () => {
    const video = cameraVideoRef.current;
    if (!video) return;
    const c = document.createElement("canvas");
    c.width = video.videoWidth || 720;
    c.height = video.videoHeight || 1280;
    c.getContext("2d").drawImage(video, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL("image/jpeg", 0.86);
    stopCamera();
    setImageUrl(dataUrl);
    setVideoUrl("");
    setMediaType("photo");
    setStep("editor");
  };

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
        setVideoUrl("");
        setMediaType("photo");
        setStep("editor");
        setError("");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleVideoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError("Please pick a short video under 8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setVideoUrl(reader.result);
        setImageUrl("");
        setMediaType("video");
        setStep("editor");
        setError("");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const applyTemplate = (tpl) => {
    setImageUrl("");
    setVideoUrl("");
    setMediaType("text");
    setVisualTheme(tpl.theme);
    setBgGradient(tpl.gradient);
    setOverlayText(tpl.overlay);
    setTitle(tpl.label);
    setStep("editor");
  };

  const toggleSaveMusic = (e, trackId) => {
    e.stopPropagation();
    const next = savedMusicIds.includes(trackId)
      ? savedMusicIds.filter((id) => id !== trackId)
      : [...savedMusicIds, trackId];
    setSavedMusicIds(next);
    writeSavedMusic(next);
  };

  const handlePreviewTrack = (e, track) => {
    e.stopPropagation();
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
      durationSec: 12
    });
  };

  // Drawing canvas handlers
  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };
  const startStroke = (e) => {
    if (sheet !== "draw" || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    setDrawStrokes((prev) => [...prev.slice(-15), ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height)]);
    const { x, y } = getCanvasCoords(e);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawing(true);
  };
  const moveStroke = (e) => {
    if (!isDrawing || sheet !== "draw" || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  const endStroke = () => {
    if (isDrawing) setIsDrawing(false);
  };
  const undoStroke = () => {
    if (!canvasRef.current || drawStrokes.length === 0) return;
    const ctx = canvasRef.current.getContext("2d");
    ctx.putImageData(drawStrokes[drawStrokes.length - 1], 0, 0);
    setDrawStrokes((s) => s.slice(0, -1));
    if (drawStrokes.length <= 1) setHasDrawing(false);
  };
  const clearDrawing = () => {
    if (!canvasRef.current) return;
    canvasRef.current.getContext("2d").clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setDrawStrokes([]);
    setHasDrawing(false);
  };

  const handlePublish = async () => {
    if (!user) return;
    if (!imageUrl && !videoUrl && !overlayText.trim() && !pollEnabled && !questionEnabled) {
      setError("Add a photo, text, poll, or question before sharing!");
      return;
    }
    setBusy(true);
    setError("");
    try {
      stopMusicPreview();
      const drawingDataUrl = hasDrawing && canvasRef.current ? canvasRef.current.toDataURL("image/png") : "";
      const stickers = emojiStickers.map((em, i) => ({
        id: `stk_${i}_${Date.now()}`,
        type: "emoji",
        value: em.emoji,
        x: em.x,
        y: em.y
      }));
      if (selectedFrame !== "none") {
        stickers.push({ id: "frame", type: "frame", value: selectedFrame });
      }
      const payload = {
        title: title.trim() || overlayText.trim().slice(0, 50) || `${user.username}'s Story`,
        caption: caption.trim() || overlayText.trim() || "",
        overlayText: overlayText.trim() || "",
        mediaType,
        imageUrl: imageUrl || "",
        videoUrl: videoUrl || "",
        visualTheme,
        bgGradient,
        textStyle: {
          font: textFont,
          color: textColor,
          bgMode: textBgMode,
          align: textAlign,
          size: textSize
        },
        textPosition: positions.text || DEFAULT_POSITIONS.text,
        elementPositions: positions,
        hiddenElements: hiddenIds,
        drawingDataUrl,
        stickers,
        location: locationText.trim(),
        mentions,
        hashtag: hashtagText.replace(/^#/, "").trim(),
        linkUrl: linkUrl.trim(),
        poll:
          pollEnabled && pollQuestion.trim()
            ? {
                question: pollQuestion.trim(),
                options: [pollOpt1.trim() || "Yes", pollOpt2.trim() || "No"]
              }
            : null,
        questionBox:
          questionEnabled && questionPrompt.trim() ? { prompt: questionPrompt.trim() } : null,
        countdown:
          countdownEnabled && countdownDate
            ? {
                title: countdownTitle.trim() || "Special Event",
                targetIso: new Date(countdownDate).toISOString()
              }
            : null,
        audienceType,
        musicTrackId: selectedTrack?.id || "",
        musicTitle: selectedTrack?.title || "",
        musicArtist: selectedTrack?.artist || "",
        audioDataUrl: selectedTrack?.audioDataUrl || "",
        audioClipStartSec: clipStart,
        audioClipEndSec: clipStart + 30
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
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to share story");
    } finally {
      setBusy(false);
    }
  };

  const activeFontMeta = FONT_STYLES.find((f) => f.id === textFont) || FONT_STYLES[2];

  const stickerChips = [
    { id: "location", label: "Location", icon: MapPin, color: "text-violet-600", action: () => setSheet("location") },
    { id: "mention", label: "@mention", icon: AtSign, color: "text-amber-600", action: () => setSheet("mention") },
    { id: "music", label: "Music", icon: Music2, color: "text-pink-600", action: () => setSheet("music") },
    { id: "poll", label: "Poll", icon: Layers, color: "text-sky-600", action: () => setSheet("poll") },
    { id: "question", label: "Questions", icon: HelpCircle, color: "text-purple-600", action: () => setSheet("question") },
    { id: "countdown", label: "Countdown", icon: Clock, color: "text-rose-600", action: () => setSheet("countdown") },
    { id: "hashtag", label: "#hashtag", icon: Hash, color: "text-fuchsia-600", action: () => setSheet("hashtag") },
    { id: "link", label: "Link", icon: Link2, color: "text-blue-600", action: () => setSheet("link") },
    { id: "emoji", label: "Emoji", icon: Smile, color: "text-yellow-500", action: () => setSheet("emoji") },
    {
      id: "frames",
      label: selectedFrame === "none" ? "Frames" : "Frame: On",
      icon: Sparkles,
      color: "text-orange-500",
      action: () => setSelectedFrame((f) => (f === "none" ? "polaroid" : f === "polaroid" ? "gold" : "none"))
    }
  ].filter((chip) => chip.label.toLowerCase().includes(stickerSearch.trim().toLowerCase()));

  const draggableWrapClass = (id) =>
    `absolute z-20 -translate-x-1/2 -translate-y-1/2 touch-none select-none transition-transform ${
      draggingId === id ? "cursor-grabbing scale-105 z-30 opacity-90" : "cursor-grab"
    } ${hiddenIds.includes(id) && draggingId !== id ? "opacity-35" : ""}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 text-white">
      <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
      <input ref={videoRef} type="file" accept="video/mp4,video/webm" onChange={handleVideoUpload} className="hidden" />

      <div className="relative flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-[#0c0f12] shadow-2xl sm:h-[92vh] sm:rounded-3xl sm:border sm:border-white/10">
        {/* ==================== STEP 1: INSTAGRAM "ADD TO STORY" PICKER ==================== */}
        {step === "picker" && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-4 py-3.5">
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
              <h2 className="text-base font-bold tracking-tight text-white">Add to story</h2>
              <button
                type="button"
                onClick={() => setSheet("settings")}
                aria-label="Story settings"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/10"
              >
                <Settings className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mx-4 mb-2 rounded-xl bg-rose-500/20 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 px-4 pb-4">
              <button
                type="button"
                onClick={() => applyTemplate(BRANDED_TEMPLATES[0])}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#191d22] py-4 text-xs font-semibold text-white transition hover:bg-[#242a31]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-violet-500 shadow">
                  <Sparkles className="h-5 w-5 text-white" />
                </span>
                Templates
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("editor");
                  setSheet("music");
                }}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#191d22] py-4 text-xs font-semibold text-white transition hover:bg-[#242a31]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-rose-500 to-amber-400 shadow">
                  <Music2 className="h-5 w-5 text-white" />
                </span>
                Music ({musicCatalog.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setImageUrl("");
                  setMediaType("text");
                  setStep("editor");
                  setSheet("text");
                }}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#191d22] py-4 text-xs font-semibold text-white transition hover:bg-[#242a31]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-500 to-sky-500 shadow">
                  <Type className="h-5 w-5 text-white" />
                </span>
                Create
              </button>
            </div>

            <div className="flex items-center justify-between px-4 pb-3">
              <span className="text-sm font-bold text-white">Recents ▾</span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Select Photo
              </button>
            </div>

            <div className="grid flex-1 grid-cols-3 gap-1 overflow-y-auto px-1 pb-4">
              <button
                type="button"
                onClick={openCamera}
                className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl bg-[#1a1f24] text-white transition hover:bg-[#242b33]"
              >
                <Camera className="h-8 w-8 text-white/90" />
                <span className="text-xs font-semibold">Camera</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl bg-[#1a1f24] text-white transition hover:bg-[#242b33]"
              >
                <ImagePlus className="h-7 w-7 text-amber-400" />
                <span className="text-[11px] font-semibold">Gallery Photo</span>
              </button>
              <button
                type="button"
                onClick={() => videoRef.current?.click()}
                className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl bg-[#1a1f24] text-white transition hover:bg-[#242b33]"
              >
                <Play className="h-7 w-7 text-rose-400" />
                <span className="text-[11px] font-semibold">Short Video</span>
              </button>
              {BRANDED_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  style={{ background: tpl.gradient }}
                  className="relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-xl p-2.5 text-left transition hover:brightness-110"
                >
                  <p className="font-display text-xs font-bold leading-snug text-white drop-shadow">
                    {tpl.label}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[9px] text-white/80">{tpl.overlay}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ==================== LIVE CAMERA STEP ==================== */}
        {step === "camera" && (
          <div className="relative flex h-full flex-col bg-black">
            <video ref={cameraVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
            <div className="absolute top-4 right-4 left-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setStep("picker");
                }}
                className="rounded-full bg-black/60 p-2 text-white"
              >
                <X className="h-5 w-5" />
              </button>
              <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold">Camera</span>
              <span className="w-9" />
            </div>
            <div className="absolute right-0 bottom-8 left-0 flex justify-center">
              <button
                type="button"
                onClick={captureCameraPhoto}
                aria-label="Capture Photo"
                className="h-18 w-18 rounded-full border-4 border-white bg-white/25 p-1 transition active:scale-95"
              >
                <span className="block h-full w-full rounded-full bg-white" />
              </button>
            </div>
          </div>
        )}

        {/* ==================== STEP 2: FULL-BLEED 9:16 STORY EDITOR ==================== */}
        {step === "editor" && (
          <div
            ref={editorBoxRef}
            onPointerMove={handleEditorPointerMove}
            onPointerUp={handleEditorPointerUp}
            onPointerCancel={handleEditorPointerUp}
            className="relative flex h-full flex-col overflow-hidden bg-black select-none"
          >
            {/* Background Media / Gradient */}
            <div
              className={`absolute inset-0 ${
                selectedFrame === "polaroid"
                  ? "m-4 mb-16 rounded-xl border-[10px] border-white bg-white shadow-2xl"
                  : selectedFrame === "gold"
                    ? "m-3 rounded-2xl border-4 border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.45)]"
                    : ""
              } overflow-hidden`}
              style={{ background: !imageUrl && !videoUrl ? bgGradient : "#000" }}
            >
              {videoUrl ? (
                <video src={videoUrl} autoPlay loop muted playsInline className="h-full w-full object-cover" />
              ) : imageUrl ? (
                <img src={imageUrl} alt="Story Preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center opacity-25">
                  <FoodVisual visualKey="kulhad-chai" className="h-56 w-56" />
                </div>
              )}
            </div>

            {/* Freehand Drawing Canvas */}
            <canvas
              ref={canvasRef}
              width={440}
              height={780}
              onPointerDown={startStroke}
              onPointerMove={moveStroke}
              onPointerUp={endStroke}
              onPointerLeave={endStroke}
              className={`absolute inset-0 h-full w-full ${sheet === "draw" ? "z-20 cursor-crosshair" : "pointer-events-none z-10"}`}
            />

            {/* Top Toolbar */}
            <div className="relative z-30 flex items-center justify-between px-3 py-3">
              <button
                type="button"
                onClick={() => {
                  if (editingStory) handleClose();
                  else {
                    stopMusicPreview();
                    setPlayingTrackId(null);
                    setStep("picker");
                    setSheet("none");
                  }
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSheet((s) => (s === "text" ? "none" : "text"))}
                  title="Add Text"
                  className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm ${sheet === "text" ? "bg-white text-black" : "bg-black/55 text-white"}`}
                >
                  <Type className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheet((s) => (s === "stickers" ? "none" : "stickers"))}
                  title="Stickers"
                  className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm ${sheet === "stickers" ? "bg-white text-black" : "bg-black/55 text-white"}`}
                >
                  <Sticker className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheet((s) => (s === "music" ? "none" : "music"))}
                  title="Music"
                  className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm ${sheet === "music" ? "bg-white text-black" : "bg-black/55 text-white"}`}
                >
                  <Music2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheet((s) => (s === "draw" ? "none" : "draw"))}
                  title="Draw"
                  className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm ${sheet === "draw" ? "bg-white text-black" : "bg-black/55 text-white"}`}
                >
                  <PenTool className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handlePublish}
                className="rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-black shadow-lg hover:bg-amber-100 disabled:opacity-60"
              >
                {busy ? "Sharing..." : editingStory ? "Save" : "Share"}
              </button>
            </div>

            {/* Subtle Drag Hint / Hidden Elements Pill */}
            <div className="pointer-events-none relative z-30 flex items-center justify-center gap-2 px-3">
              {hintToast ? (
                <span className="rounded-full bg-black/75 px-3 py-1 text-[10px] font-bold text-amber-300 backdrop-blur-sm">
                  {hintToast}
                </span>
              ) : (
                !draggingId &&
                hiddenIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => restoreHiddenElement(hiddenIds[0])}
                    className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-black/75 px-3 py-1 text-[10px] font-bold text-sky-300 backdrop-blur-sm hover:bg-black/90"
                  >
                    <EyeOff className="h-3 w-3" />
                    {hiddenIds.length} Hidden off-screen · Tap to restore
                  </button>
                )
              )}
            </div>

            {/* Left Vertical Text Size Slider */}
            {sheet === "text" && (
              <div className="absolute top-1/2 left-2 z-30 flex -translate-y-1/2 flex-col items-center gap-2 rounded-full bg-black/50 px-1.5 py-3 backdrop-blur-sm">
                <input
                  type="range"
                  min={14}
                  max={44}
                  value={textSize}
                  onChange={(e) => setTextSize(Number(e.target.value))}
                  className="h-28 w-1.5 cursor-pointer appearance-none rounded-full bg-white/40 accent-white [writing-mode:vertical-lr] [direction:rtl]"
                />
                <span className="font-mono text-[9px] font-bold text-white">{textSize}</span>
              </div>
            )}

            {/* ==================== ALL DRAGGABLE CANVAS ELEMENTS ==================== */}

            {/* 1. Draggable Text Overlay */}
            {overlayText && (
              <div
                onPointerDown={startDrag("text")}
                style={{
                  left: `${getPos("text").x}%`,
                  top: `${getPos("text").y}%`,
                  fontSize: `${textSize}px`,
                  color: textColor,
                  textAlign
                }}
                className={`${draggableWrapClass("text")} max-w-[82%] rounded-xl px-3 py-1.5 ${activeFontMeta.className} ${
                  textBgMode === "solid"
                    ? "bg-black/65 shadow-lg backdrop-blur-xs"
                    : textBgMode === "outline"
                      ? "drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                      : ""
                }`}
              >
                {overlayText}
              </div>
            )}

            {/* 2. Draggable Music Pill */}
            {selectedTrack && (
              <div
                onPointerDown={startDrag("music")}
                style={{ left: `${getPos("music").x}%`, top: `${getPos("music").y}%` }}
                className={`${draggableWrapClass("music")} inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/80 px-3.5 py-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-sm`}
              >
                <Music2 className="h-3.5 w-3.5 text-amber-400" />
                <span className="max-w-[170px] truncate">{selectedTrack.title}</span>
              </div>
            )}

            {/* 3. Draggable Location Sticker */}
            {locationText && (
              <div
                onPointerDown={startDrag("location")}
                style={{ left: `${getPos("location").x}%`, top: `${getPos("location").y}%` }}
                className={`${draggableWrapClass("location")} inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-violet-700 shadow-xl`}
              >
                <MapPin className="h-3.5 w-3.5" />
                {locationText}
              </div>
            )}

            {/* 4. Draggable Mention Stickers */}
            {mentions.map((m, i) => {
              const id = `mention:${m}`;
              const pos = getPos(id, { x: 50, y: 48 + i * 8 });
              return (
                <div
                  key={id}
                  onPointerDown={startDrag(id)}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className={`${draggableWrapClass(id)} rounded-full bg-white px-3 py-1 text-xs font-extrabold text-amber-600 shadow-xl`}
                >
                  @{m.replace(/^@/, "")}
                </div>
              );
            })}

            {/* 5. Draggable Hashtag Sticker */}
            {hashtagText && (
              <div
                onPointerDown={startDrag("hashtag")}
                style={{ left: `${getPos("hashtag").x}%`, top: `${getPos("hashtag").y}%` }}
                className={`${draggableWrapClass("hashtag")} rounded-full bg-white px-3 py-1 text-xs font-extrabold text-fuchsia-600 shadow-xl`}
              >
                #{hashtagText.replace(/^#/, "")}
              </div>
            )}

            {/* 6. Draggable Link Sticker */}
            {linkUrl && (
              <div
                onPointerDown={startDrag("link")}
                style={{ left: `${getPos("link").x}%`, top: `${getPos("link").y}%` }}
                className={`${draggableWrapClass("link")} inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-blue-600 shadow-xl`}
              >
                <Link2 className="h-3.5 w-3.5" />
                Visit Link
              </div>
            )}

            {/* 7. Draggable Poll Card */}
            {pollEnabled && pollQuestion && (
              <div
                onPointerDown={startDrag("poll")}
                style={{ left: `${getPos("poll").x}%`, top: `${getPos("poll").y}%` }}
                className={`${draggableWrapClass("poll")} w-56 rounded-2xl bg-white p-3 text-center text-stone-900 shadow-2xl`}
              >
                <p className="text-[11px] font-extrabold">{pollQuestion}</p>
                <div className="mt-1.5 grid grid-cols-2 gap-1 text-[10px] font-bold">
                  <span className="rounded-lg bg-stone-100 py-1">{pollOpt1}</span>
                  <span className="rounded-lg bg-stone-100 py-1">{pollOpt2}</span>
                </div>
              </div>
            )}

            {/* 8. Draggable Question Box */}
            {questionEnabled && questionPrompt && (
              <div
                onPointerDown={startDrag("question")}
                style={{ left: `${getPos("question").x}%`, top: `${getPos("question").y}%` }}
                className={`${draggableWrapClass("question")} w-56 rounded-2xl bg-white p-3 text-center text-stone-900 shadow-2xl`}
              >
                <p className="text-[10px] font-bold uppercase text-purple-600">Ask me anything</p>
                <p className="mt-0.5 text-[11px] font-bold">{questionPrompt}</p>
              </div>
            )}

            {/* 9. Draggable Countdown Badge */}
            {countdownEnabled && countdownTitle && (
              <div
                onPointerDown={startDrag("countdown")}
                style={{ left: `${getPos("countdown").x}%`, top: `${getPos("countdown").y}%` }}
                className={`${draggableWrapClass("countdown")} rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 px-3.5 py-2 text-center text-white shadow-xl`}
              >
                <p className="text-[10px] font-bold uppercase">{countdownTitle}</p>
                <p className="font-mono text-[10px]">
                  {countdownDate ? countdownDate.replace("T", " ") : "Live soon"}
                </p>
              </div>
            )}

            {/* 10. Draggable Emoji Stickers */}
            {emojiStickers.map((em, idx) => {
              const id = `emoji:${idx}`;
              return (
                <div
                  key={id}
                  onPointerDown={startDrag(id)}
                  style={{ left: `${em.x}%`, top: `${em.y}%` }}
                  className={`${draggableWrapClass(id)} text-4xl drop-shadow-lg`}
                >
                  {em.emoji}
                </div>
              );
            })}

            {/* ==================== INSTAGRAM-STYLE BOTTOM TRASH BIN ("DELETE KI BALTI") ==================== */}
            {draggingId && (
              <div className="pointer-events-none absolute right-0 bottom-6 left-0 z-50 flex flex-col items-center gap-1.5">
                <div
                  ref={trashZoneRef}
                  className={`flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-2xl transition-all duration-150 ${
                    overTrash
                      ? "scale-125 border-white bg-rose-600 text-white shadow-[0_0_28px_rgba(244,63,94,0.9)]"
                      : "scale-100 border-white/60 bg-black/75 text-white/90 backdrop-blur-md"
                  }`}
                >
                  <Trash2 className={`h-7 w-7 ${overTrash ? "animate-bounce" : ""}`} />
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow ${
                    overTrash ? "bg-rose-600 text-white" : "bg-black/70 text-white/80"
                  }`}
                >
                  {overTrash ? "Release to delete!" : "Drag here to delete · Edge to hide"}
                </span>
              </div>
            )}

            {error && (
              <div className="absolute right-4 bottom-20 left-4 z-30 rounded-xl bg-rose-600/90 px-3 py-2 text-center text-xs font-semibold text-white">
                {error}
              </div>
            )}

            {/* Bottom Audience Bar */}
            {sheet === "none" && !draggingId && (
              <div className="absolute right-3 bottom-3 left-3 z-30 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSheet("settings")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-2 text-xs font-bold text-white backdrop-blur-sm"
                >
                  {audienceType === "close_friends" ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  ) : audienceType === "followers" ? (
                    <Users className="h-3.5 w-3.5 text-sky-400" />
                  ) : (
                    <Globe className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span className="capitalize">{audienceType.replace("_", " ")}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePublish}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-5 py-2 text-xs font-extrabold text-white shadow-lg hover:brightness-110 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" />
                  {busy ? "Sharing..." : editingStory ? "Save Changes" : "Share to Story"}
                </button>
              </div>
            )}

            {/* ==================== TEXT EDITOR BAR ==================== */}
            {sheet === "text" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-black/85 p-4 backdrop-blur-md">
                <input
                  type="text"
                  autoFocus
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder="Type your story text..."
                  className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/50 focus:border-amber-400 focus:outline-none"
                />
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {FONT_STYLES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTextFont(f.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs transition ${f.className} ${
                        textFont === f.id ? "bg-white text-black" : "bg-white/10 text-white"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTextColor(c)}
                        style={{ backgroundColor: c }}
                        className={`h-6 w-6 rounded-full border-2 ${textColor === c ? "scale-110 border-white" : "border-white/30"}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setTextBgMode((m) => (m === "solid" ? "outline" : m === "outline" ? "none" : "solid"))}
                      className="rounded-lg bg-white/15 px-2 py-1 text-[10px] font-bold text-white"
                    >
                      {textBgMode === "solid" ? "BG On" : textBgMode === "outline" ? "Outline" : "Plain"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextAlign((a) => (a === "center" ? "left" : a === "left" ? "right" : "center"))}
                      className="rounded-lg bg-white/15 p-1.5 text-white"
                    >
                      {textAlign === "left" ? (
                        <AlignLeft className="h-3.5 w-3.5" />
                      ) : textAlign === "right" ? (
                        <AlignRight className="h-3.5 w-3.5" />
                      ) : (
                        <AlignCenter className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSheet("none")}
                      className="rounded-lg bg-white px-3 py-1 text-[11px] font-bold text-black"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== DRAWING TOOL BAR ==================== */}
            {sheet === "draw" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-black/85 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Draw on Story</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={undoStroke}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Undo
                    </button>
                    <button
                      type="button"
                      onClick={clearDrawing}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-200"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setSheet("none")}
                      className="rounded-lg bg-white px-3 py-1 text-[11px] font-bold text-black"
                    >
                      Done
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {BRUSH_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setBrushColor(c)}
                        style={{ backgroundColor: c }}
                        className={`h-6 w-6 rounded-full border-2 ${brushColor === c ? "scale-110 border-white" : "border-white/30"}`}
                      />
                    ))}
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={18}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-24 accent-amber-400"
                  />
                </div>
              </div>
            )}

            {/* ==================== MUSIC BOTTOM SHEET (Live Admin Uploaded Songs) ==================== */}
            {sheet === "music" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 flex max-h-[75%] flex-col rounded-t-3xl bg-[#181b1f] p-4 shadow-2xl">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
                <div className="flex items-center gap-2 rounded-xl bg-[#272b30] px-3 py-2">
                  <Search className="h-4 w-4 text-white/50" />
                  <input
                    type="text"
                    value={musicSearch}
                    onChange={(e) => setMusicSearch(e.target.value)}
                    placeholder="Search admin songs & music..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-2">
                  {[
                    { id: "for_you", label: `For you (${musicCatalog.length})` },
                    { id: "admin", label: "Admin Uploads" },
                    { id: "trending", label: "Trending" },
                    { id: "saved", label: "Saved" },
                    { id: "original", label: "Original" }
                  ].map((tabItem) => (
                    <button
                      key={tabItem.id}
                      type="button"
                      onClick={() => setMusicTab(tabItem.id)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                        musicTab === tabItem.id ? "bg-white text-black" : "bg-[#272b30] text-white/85"
                      }`}
                    >
                      {tabItem.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {filteredTracks.length === 0 ? (
                    <p className="py-8 text-center text-xs text-white/50">
                      {musicTab === "admin"
                        ? "Abhi koi admin-uploaded song nahi hai. Admin → Stories & Music se upload karein."
                        : "No tracks found."}
                    </p>
                  ) : (
                    filteredTracks.map((track) => {
                      const isSelected = selectedTrackId === track.id;
                      const isSaved = savedMusicIds.includes(track.id);
                      const isPlaying = playingTrackId === track.id;
                      const isAdminTrack =
                        Boolean(track.uploadedBy) || String(track.category || "").toLowerCase().includes("admin");
                      return (
                        <div
                          key={track.id}
                          onClick={() => {
                            setSelectedTrackId(isSelected ? "" : track.id);
                            setHiddenIds((prev) => prev.filter((id) => id !== "music"));
                            setSheet("none");
                            flashHint("Drag music pill to reposition, hide off-edge, or trash!");
                          }}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition ${
                            isSelected ? "bg-amber-500/20 ring-1 ring-amber-400" : "hover:bg-white/5"
                          }`}
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-600 to-rose-600 text-white">
                            <Music2 className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-xs font-bold text-white">{track.title}</p>
                              {isAdminTrack && (
                                <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                  Admin
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-white/60">
                              {track.artist || "Tapri Audio"} · {track.category || "Library"} · {track.durationSec || 30}s
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handlePreviewTrack(e, track)}
                            aria-label="Preview Track"
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                          >
                            {isPlaying ? <Square className="h-3 w-3" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => toggleSaveMusic(e, track.id)}
                            aria-label="Save Track"
                            className="p-1 text-white/70 hover:text-amber-300"
                          >
                            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-amber-400 text-amber-400" : ""}`} />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
                {selectedTrack && (
                  <div className="mt-2 border-t border-white/10 pt-2">
                    <div className="flex items-center justify-between text-[10px] text-white/70">
                      <span>Clip start: {clipStart}s</span>
                      <button
                        type="button"
                        onClick={() => removeElementById("music")}
                        className="font-bold text-rose-400 hover:underline"
                      >
                        Remove Song
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={clipStart}
                      onChange={(e) => setClipStart(Number(e.target.value))}
                      className="mt-1 w-full accent-amber-400"
                    />
                  </div>
                )}
              </div>
            )}

            {/* ==================== STICKERS BOTTOM SHEET ==================== */}
            {sheet === "stickers" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 max-h-[68%] overflow-y-auto rounded-t-3xl bg-[#181b1f] p-4 shadow-2xl">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
                <div className="flex items-center gap-2 rounded-xl bg-[#272b30] px-3 py-2">
                  <Search className="h-4 w-4 text-white/50" />
                  <input
                    type="text"
                    value={stickerSearch}
                    onChange={(e) => setStickerSearch(e.target.value)}
                    placeholder="Search stickers"
                    className="w-full bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Close
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                  {stickerChips.map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={chip.action}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-stone-900 shadow transition hover:scale-105"
                      >
                        <Icon className={`h-4 w-4 ${chip.color}`} />
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== STICKER SUB-SHEETS ==================== */}
            {sheet === "poll" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Add Poll Sticker</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => {
                    setPollQuestion(e.target.value);
                    setPollEnabled(true);
                  }}
                  placeholder="Ask a question (e.g. Aaj konsi chai?)"
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={pollOpt1} onChange={(e) => setPollOpt1(e.target.value)} placeholder="Option 1" className="rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white" />
                  <input type="text" value={pollOpt2} onChange={(e) => setPollOpt2(e.target.value)} placeholder="Option 2" className="rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white" />
                </div>
              </div>
            )}

            {sheet === "question" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Question Box Sticker</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <input
                  type="text"
                  value={questionPrompt}
                  onChange={(e) => {
                    setQuestionPrompt(e.target.value);
                    setQuestionEnabled(true);
                  }}
                  placeholder="e.g. Recommend a midnight snack!"
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
              </div>
            )}

            {sheet === "location" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Location Sticker</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <LocationAutocompleteInput
                  dark
                  value={locationText}
                  onChange={setLocationText}
                  onSelectSuggestion={(item) => setLocationText(item.label || item.area || item.address)}
                  placeholder="Search e.g. Vijay Nagar, Sarafa, Bhawarkuan"
                />
              </div>
            )}

            {sheet === "mention" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Mention Friends</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mentionInput}
                    onChange={(e) => setMentionInput(e.target.value)}
                    placeholder="@username"
                    className="flex-1 rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = mentionInput.replace(/^@/, "").trim();
                      if (clean && !mentions.includes(clean)) setMentions((m) => [...m, clean]);
                      setMentionInput("");
                    }}
                    className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-black"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}

            {sheet === "hashtag" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Add #hashtag</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <input
                  type="text"
                  value={hashtagText}
                  onChange={(e) => setHashtagText(e.target.value)}
                  placeholder="#ChaiPeCharcha"
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
              </div>
            )}

            {sheet === "link" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Add Link Sticker</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
              </div>
            )}

            {sheet === "countdown" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2.5 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Countdown Sticker</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <input
                  type="text"
                  value={countdownTitle}
                  onChange={(e) => {
                    setCountdownTitle(e.target.value);
                    setCountdownEnabled(true);
                  }}
                  placeholder="Event title (e.g. Midnight Chai Fest)"
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
                <input
                  type="datetime-local"
                  value={countdownDate}
                  onChange={(e) => {
                    setCountdownDate(e.target.value);
                    setCountdownEnabled(true);
                  }}
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white"
                />
              </div>
            )}

            {sheet === "emoji" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-bold">Tap Emoji to Add</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-2 text-center">
                  {EMOJI_PACK.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        setEmojiStickers((prev) => [
                          ...prev.slice(-8),
                          { emoji: em, x: 35 + Math.random() * 30, y: 35 + Math.random() * 25 }
                        ]);
                        setSheet("none");
                      }}
                      className="rounded-xl bg-white/10 py-2 text-2xl transition hover:scale-110 hover:bg-white/20"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sheet === "settings" && (
              <div className="absolute right-0 bottom-0 left-0 z-40 space-y-2 rounded-t-3xl bg-[#181b1f] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Story Audience &amp; Title</p>
                  <button type="button" onClick={() => setSheet("none")} className="text-xs font-bold text-amber-400">
                    Done
                  </button>
                </div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Story Title"
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Short caption..."
                  className="w-full rounded-xl bg-[#272b30] px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[
                    { id: "public", label: "Public" },
                    { id: "followers", label: "Followers" },
                    { id: "close_friends", label: "Close Friends" }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAudienceType(opt.id)}
                      className={`rounded-xl py-2 text-[11px] font-bold transition ${
                        audienceType === opt.id ? "bg-amber-500 text-black" : "bg-[#272b30] text-white/80"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export { StoryCreatorModal };
