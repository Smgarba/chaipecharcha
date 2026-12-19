import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Ban,
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  Compass,
  FileSignature,
  Flame,
  FolderKanban,
  Heart,
  ImagePlus,
  Lightbulb,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Share2,
  Shield,
  ThumbsUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X
} from "lucide-react";
import { SeoHead } from "../components/SeoHead.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { StoriesCircleStrip } from "../components/StoriesCircleStrip.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
import { apiRequest, getSocket } from "../services/api.js";
const DEPARTMENTS = [
  "Technology & Software",
  "Education & Content",
  "Business & Planning",
  "Marketing & Growth",
  "Creative & Design",
  "Research & Science",
  "Custom"
];
const LOOP_FILTERS = [
  "All",
  "Featured",
  "Stories",
  "Ideas",
  "Problems",
  "Learning",
  "Completed"
];
function CommunityAndIdeasHub({
  onOpenAuth,
  onOpenStoryCreator
}) {
  const { user, setUser, refreshMe } = useAuth();
  const { professionalFields, stories } = useStoreBootstrap();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "open-loops";
  const [tab, setTab] = useState(initialTab);
  const [posts, setPosts] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [projects, setProjects] = useState([]);
  const [agreements, setAgreements] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [people, setPeople] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [loopFilter, setLoopFilter] = useState("All");
  const [expandedLoopId, setExpandedLoopId] = useState(null);
  const [stepText, setStepText] = useState("");
  const [stepImageUrl, setStepImageUrl] = useState("");
  const stepFileRef = useRef(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const postFileRef = useRef(null);
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");
  const [postCategory, setPostCategory] = useState("Education and Teaching");
  const [postImageUrl, setPostImageUrl] = useState("");
  const [commentInputs, setCommentInputs] = useState({});
  const [showIdeaForm, setShowIdeaForm] = useState(false);
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaShort, setIdeaShort] = useState("");
  const [ideaDetail, setIdeaDetail] = useState("");
  const [ideaCategory, setIdeaCategory] = useState("Education and Teaching");
  const [customCategory, setCustomCategory] = useState("");
  const [ideaProblem, setIdeaProblem] = useState("");
  const [ideaSolution, setIdeaSolution] = useState("");
  const [ideaImpact, setIdeaImpact] = useState("");
  const [ideaSkills, setIdeaSkills] = useState("TypeScript, UI/UX Design, Marketing");
  const [ideaBudget, setIdeaBudget] = useState("\u20B910,000 Bootstrapped");
  const [ideaTimeline, setIdeaTimeline] = useState("8 Weeks");
  const [reviewForm, setReviewForm] = useState({});
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDept, setNewTaskDept] = useState("Technology & Software");
  const [projectChatInput, setProjectChatInput] = useState("");
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState("");
  const [newProjSummary, setNewProjSummary] = useState("");
  const [newProjSkills, setNewProjSkills] = useState("Developer, Designer, Marketing");
  const [newProjCategory, setNewProjCategory] = useState("Education and Teaching");
  const [newProjLoopCategory, setNewProjLoopCategory] = useState("Ideas");
  const [showNewChallenge, setShowNewChallenge] = useState(false);
  const [chTitle, setChTitle] = useState("");
  const [chCategory, setChCategory] = useState("Sustainability & Zero Waste");
  const [chSponsor, setChSponsor] = useState("");
  const [chDescription, setChDescription] = useState("");
  const [chReward, setChReward] = useState("250 Wallet Coins + Featured Badge");
  const [chDeadline, setChDeadline] = useState("2027-01-31");
  const [selectedAgreementId, setSelectedAgreementId] = useState(null);
  const [editingSplits, setEditingSplits] = useState([]);
  const [agreementEditNote, setAgreementEditNote] = useState("");
  const [dmTarget, setDmTarget] = useState("ananya@chaipecharcha.in");
  const [dmText, setDmText] = useState("");
  const [challengeSub, setChallengeSub] = useState({});
  const [profileBio, setProfileBio] = useState("");
  const [profileSkills, setProfileSkills] = useState("");
  const [profileEdu, setProfileEdu] = useState("");
  const [profileBg, setProfileBg] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };
  const loadAll = async () => {
    try {
      const [charcha, usersRes] = await Promise.all([
        apiRequest("/api/charcha/state"),
        apiRequest("/api/users")
      ]);
      setPosts(charcha.posts);
      setIdeas(charcha.ideas);
      setProjects(charcha.projects);
      setAgreements(charcha.agreements);
      setChallenges(charcha.challenges);
      setNotifications(charcha.notifications);
      setMessages(charcha.messages);
      setPeople(usersRes.users);
      if (!selectedProjectId && charcha.projects.length > 0) {
        setSelectedProjectId(charcha.projects[0].id);
      }
      if (!selectedAgreementId && charcha.agreements.length > 0) {
        setSelectedAgreementId(charcha.agreements[0].id);
        setEditingSplits(charcha.agreements[0].splits);
      }
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadAll();
    const socket = getSocket();
    const refresh = () => loadAll();
    socket.on("community:post_created", refresh);
    socket.on("idea:updated", refresh);
    socket.on("project:updated", refresh);
    socket.on("challenge:updated", refresh);
    return () => {
      socket.off("community:post_created", refresh);
      socket.off("idea:updated", refresh);
      socket.off("project:updated", refresh);
      socket.off("challenge:updated", refresh);
    };
  }, [user?.id]);
  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab) setTab(paramTab);
  }, [searchParams]);
  useEffect(() => {
    if (user) {
      setProfileBio(user.bio);
      setProfileSkills(user.skills.join(", "));
      setProfileEdu(user.education);
      setProfileBg(user.professionalBackground);
      setProfileLocation(user.location);
    }
  }, [user]);
  const switchTab = (next) => {
    setTab(next);
    setSearchParams({ tab: next });
  };
  const requireLogin = () => {
    if (!user) {
      onOpenAuth();
      return false;
    }
    return true;
  };
  const handleImagePick = (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify("Image must be under 4 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setter(reader.result);
    };
    reader.readAsDataURL(file);
  };
  const blockedIdSet = useMemo(() => new Set(user?.blockedIds || []), [user?.blockedIds]);
  const handleToggleBlockUser = async (targetUser) => {
    if (!requireLogin()) return;
    const isCurrentlyBlocked = blockedIdSet.has(targetUser.id);
    try {
      const res = await apiRequest(
        `/api/users/${targetUser.id}/${isCurrentlyBlocked ? "unblock" : "block"}`,
        { method: "POST" }
      );
      setUser(res.user);
      await loadAll();
      notify(
        res.message || (isCurrentlyBlocked ? `Unblocked ${targetUser.fullName}` : `Blocked ${targetUser.fullName} \u2014 posts & DMs hidden`)
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to update block state");
    }
  };
  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;
    try {
      const res = await apiRequest("/api/charcha/posts", {
        method: "POST",
        body: JSON.stringify({
          title: postTitle,
          body: postBody,
          category: postCategory,
          imageUrl: postImageUrl || void 0
        })
      });
      setPosts((prev) => [res.post, ...prev]);
      setPostTitle("");
      setPostBody("");
      setPostImageUrl("");
      notify("Published to Open Community Feed");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to post");
    }
  };
  const handlePostAction = async (postId, action) => {
    if (!requireLogin()) return;
    const res = await apiRequest(`/api/charcha/posts/${postId}/${action}`, {
      method: "POST"
    });
    setPosts((prev) => prev.map((p) => p.id === postId ? res.post : p));
  };
  const handlePostComment = async (postId) => {
    if (!requireLogin()) return;
    const text = (commentInputs[postId] || "").trim();
    if (!text) return;
    try {
      const res = await apiRequest(`/api/charcha/posts/${postId}/comment`, {
        method: "POST",
        body: JSON.stringify({ text })
      });
      setPosts((prev) => prev.map((p) => p.id === postId ? res.post : p));
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to comment");
    }
  };
  const handleCreateIdea = async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;
    try {
      const finalCategory = ideaCategory === "Custom" && customCategory.trim() ? customCategory.trim() : ideaCategory;
      const res = await apiRequest("/api/charcha/ideas", {
        method: "POST",
        body: JSON.stringify({
          title: ideaTitle,
          shortDescription: ideaShort,
          detailedDescription: ideaDetail || ideaShort,
          category: finalCategory,
          problemStatement: ideaProblem,
          proposedSolution: ideaSolution,
          expectedImpact: ideaImpact,
          requiredSkills: ideaSkills.split(",").map((s) => s.trim()).filter(Boolean),
          estimatedBudget: ideaBudget,
          expectedTimeline: ideaTimeline
        })
      });
      setIdeas((prev) => [res.idea, ...prev]);
      setShowIdeaForm(false);
      setIdeaTitle("");
      setIdeaShort("");
      setIdeaDetail("");
      setIdeaProblem("");
      setIdeaSolution("");
      notify("Idea submitted to Idea Arena!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to submit idea");
    }
  };
  const handleVoteIdea = async (ideaId) => {
    if (!requireLogin()) return;
    try {
      const res = await apiRequest(`/api/charcha/ideas/${ideaId}/vote`, { method: "POST" });
      setIdeas((prev) => prev.map((i) => i.id === ideaId ? res.idea : i));
    } catch (err) {
      notify(err instanceof Error ? err.message : "You can only like each idea once");
    }
  };
  const handleSubmitReview = async (ideaId) => {
    if (!requireLogin()) return;
    const rf = reviewForm[ideaId] || { f: 8, c: 8, i: 8, note: "" };
    try {
      const res = await apiRequest(`/api/charcha/ideas/${ideaId}/review`, {
        method: "POST",
        body: JSON.stringify({
          feasibilityScore: rf.f,
          clarityScore: rf.c,
          impactScore: rf.i,
          note: rf.note
        })
      });
      setIdeas((prev) => prev.map((i) => i.id === ideaId ? res.idea : i));
      setReviewForm((prev) => ({ ...prev, [ideaId]: { f: 8, c: 8, i: 8, note: "" } }));
      notify("Independent review recorded");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to review");
    }
  };
  const handleLaunchProjectFromIdea = async (ideaId) => {
    if (!requireLogin()) return;
    try {
      const res = await apiRequest(`/api/charcha/ideas/${ideaId}/status`, {
        method: "POST",
        body: JSON.stringify({ launchProject: true })
      });
      setIdeas((prev) => prev.map((i) => i.id === ideaId ? res.idea : i));
      if (res.project) {
        setProjects((prev) => [res.project, ...prev]);
        setSelectedProjectId(res.project.id);
        switchTab("projects");
      }
      notify("Project Control Room initialized!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to launch project");
    }
  };
  const handleJoinProject = async (projectId) => {
    if (!requireLogin()) return;
    try {
      const res = await apiRequest(`/api/charcha/projects/${projectId}/join`, {
        method: "POST",
        body: JSON.stringify({ roleTitle: "Collaborator", department: "Technology & Software" })
      });
      setProjects((prev) => prev.map((p) => p.id === projectId ? res.project : p));
      notify(`Joined ${res.project.title}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to join project");
    }
  };
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;
    try {
      const res = await apiRequest("/api/charcha/projects", {
        method: "POST",
        body: JSON.stringify({
          title: newProjTitle,
          summary: newProjSummary,
          category: newProjCategory,
          loopCategory: newProjLoopCategory,
          isOpenLoop: true,
          neededSkills: newProjSkills.split(",").map((s) => s.trim()).filter(Boolean)
        })
      });
      setProjects((prev) => [res.project, ...prev]);
      setSelectedProjectId(res.project.id);
      setExpandedLoopId(res.project.id);
      setShowNewProject(false);
      setNewProjTitle("");
      setNewProjSummary("");
      notify("Project & Open Loop created!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to create project");
    }
  };
  const handleAddOpenLoopStep = async (e, projectId) => {
    e.preventDefault();
    if (!requireLogin()) return;
    if (stepText.trim().length < 15) {
      notify("Step contribution must be at least 15 characters.");
      return;
    }
    try {
      const res = await apiRequest(`/api/charcha/projects/${projectId}/steps`, {
        method: "POST",
        body: JSON.stringify({
          text: stepText.trim(),
          imageUrl: stepImageUrl || void 0
        })
      });
      setProjects((prev) => prev.map((p) => p.id === projectId ? res.project : p));
      setStepText("");
      setStepImageUrl("");
      notify("Step contributed to Open Loop!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to add step");
    }
  };
  const handleMarkStepHelpful = async (projectId, stepId) => {
    if (!requireLogin()) return;
    try {
      const res = await apiRequest(
        `/api/charcha/projects/${projectId}/steps/${stepId}/helpful`,
        { method: "POST" }
      );
      setProjects((prev) => prev.map((p) => p.id === projectId ? res.project : p));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to vote helpful");
    }
  };
  const handleBookmarkLoop = async (projectId) => {
    if (!requireLogin()) return;
    const res = await apiRequest(`/api/charcha/projects/${projectId}/bookmark`, {
      method: "POST"
    });
    setProjects((prev) => prev.map((p) => p.id === projectId ? res.project : p));
  };
  const handleSubscribeLoop = async (projectId) => {
    if (!requireLogin()) return;
    const res = await apiRequest(`/api/charcha/projects/${projectId}/subscribe`, {
      method: "POST"
    });
    setProjects((prev) => prev.map((p) => p.id === projectId ? res.project : p));
  };
  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;
  const activeAgreement = agreements.find((a) => a.id === selectedAgreementId) || agreements[0] || null;
  const expandedLoop = projects.find((p) => p.id === expandedLoopId) || null;
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!requireLogin() || !activeProject || !newTaskTitle.trim()) return;
    const res = await apiRequest(`/api/charcha/projects/${activeProject.id}/tasks`, {
      method: "POST",
      body: JSON.stringify({ title: newTaskTitle, department: newTaskDept })
    });
    setProjects((prev) => prev.map((p) => p.id === res.project.id ? res.project : p));
    setNewTaskTitle("");
  };
  const handleTaskStatus = async (taskId, status) => {
    if (!requireLogin() || !activeProject) return;
    const res = await apiRequest(
      `/api/charcha/projects/${activeProject.id}/tasks/${taskId}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status })
      }
    );
    setProjects((prev) => prev.map((p) => p.id === res.project.id ? res.project : p));
  };
  const handleProjectDiscuss = async (e) => {
    e.preventDefault();
    if (!requireLogin() || !activeProject || !projectChatInput.trim()) return;
    const res = await apiRequest(`/api/charcha/projects/${activeProject.id}/discuss`, {
      method: "POST",
      body: JSON.stringify({ text: projectChatInput })
    });
    setProjects((prev) => prev.map((p) => p.id === res.project.id ? res.project : p));
    setProjectChatInput("");
  };
  const handleCompleteProject = async () => {
    if (!requireLogin() || !activeProject) return;
    const res = await apiRequest(`/api/charcha/projects/${activeProject.id}/complete`, {
      method: "POST",
      body: JSON.stringify({ summary: "Delivered and verified with full contributor attribution." })
    });
    setProjects((prev) => prev.map((p) => p.id === res.project.id ? res.project : p));
    notify("Project completed & recorded in My Footprint!");
  };
  const handleCreateChallenge = async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;
    try {
      const res = await apiRequest("/api/charcha/challenges", {
        method: "POST",
        body: JSON.stringify({
          title: chTitle,
          category: chCategory,
          sponsor: chSponsor || user?.fullName || "Community Builder",
          description: chDescription,
          reward: chReward,
          deadline: chDeadline
        })
      });
      setChallenges((prev) => [res.challenge, ...prev]);
      setShowNewChallenge(false);
      setChTitle("");
      setChDescription("");
      notify("Community Challenge published!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to create challenge");
    }
  };
  const handleCreateAgreementForProject = async (projectId) => {
    if (!requireLogin()) return;
    const res = await apiRequest("/api/charcha/agreements", {
      method: "POST",
      body: JSON.stringify({ projectId })
    });
    setAgreements((prev) => [res.agreement, ...prev]);
    setSelectedAgreementId(res.agreement.id);
    setEditingSplits(res.agreement.splits);
    switchTab("agreements");
    notify("18-Section Agreement Draft initialized");
  };
  const handleSaveAgreementEdits = async () => {
    if (!requireLogin() || !activeAgreement) return;
    try {
      const res = await apiRequest(`/api/charcha/agreements/${activeAgreement.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          splits: editingSplits,
          note: agreementEditNote || "Updated split / background IP terms"
        })
      });
      setAgreements((prev) => prev.map((a) => a.id === res.agreement.id ? res.agreement : a));
      setEditingSplits(res.agreement.splits);
      setAgreementEditNote("");
      notify(`Agreement v${res.agreement.version} saved \u2014 approvals reset for review`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to save edits");
    }
  };
  const handleApproveAgreement = async (agreementId) => {
    if (!requireLogin()) return;
    try {
      const res = await apiRequest(`/api/charcha/agreements/${agreementId}/approve`, {
        method: "POST"
      });
      setAgreements((prev) => prev.map((a) => a.id === agreementId ? res.agreement : a));
      setEditingSplits(res.agreement.splits);
      notify("Your approval signature is recorded!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Approval error");
    }
  };
  const handleSendDm = async (e) => {
    e.preventDefault();
    if (!requireLogin() || !dmText.trim()) return;
    try {
      const res = await apiRequest("/api/charcha/messages", {
        method: "POST",
        body: JSON.stringify({ toHandle: dmTarget, text: dmText })
      });
      setMessages((prev) => [...prev, res.message]);
      setDmText("");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Message could not be sent");
    }
  };
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;
    const res = await apiRequest("/api/users/me", {
      method: "PATCH",
      body: JSON.stringify({
        bio: profileBio,
        education: profileEdu,
        professionalBackground: profileBg,
        location: profileLocation,
        skills: profileSkills.split(",").map((s) => s.trim()).filter(Boolean)
      })
    });
    setUser(res.user);
    notify("My Footprint profile updated");
  };
  const filteredOpenLoops = useMemo(() => {
    return projects.filter((p) => {
      if (p.isPaused) return false;
      if (loopFilter === "All") return p.isOpenLoop || p.status === "Open Loop" || p.status === "Active";
      if (loopFilter === "Featured") return Boolean(p.isFeatured);
      if (loopFilter === "Completed") return p.status === "Completed";
      return (p.loopCategory || "Ideas") === loopFilter;
    });
  }, [projects, loopFilter]);
  const categoryCounts = useMemo(() => {
    return {
      Featured: projects.filter((p) => !p.isPaused && p.isFeatured).length,
      Stories: stories.length,
      Ideas: projects.filter((p) => !p.isPaused && (p.loopCategory || "Ideas") === "Ideas").length,
      Problems: projects.filter((p) => !p.isPaused && p.loopCategory === "Problems").length,
      Learning: projects.filter((p) => !p.isPaused && p.loopCategory === "Learning").length,
      Completed: projects.filter((p) => !p.isPaused && p.status === "Completed").length
    };
  }, [projects, stories.length]);
  const topContributors = useMemo(() => {
    const scoreMap = /* @__PURE__ */ new Map();
    for (const proj of projects) {
      for (const m of proj.members) {
        const cur = scoreMap.get(m.handle) || { name: m.name, handle: m.handle, score: 0 };
        cur.score += m.contributionScore;
        scoreMap.set(m.handle, cur);
      }
      for (const st of proj.steps || []) {
        const cur = scoreMap.get(st.authorHandle) || { name: st.authorName, handle: st.authorHandle, score: 0 };
        cur.score += 10 + (st.helpfulUserIds?.length || 0) * 5;
        scoreMap.set(st.authorHandle, cur);
      }
    }
    return Array.from(scoreMap.values()).sort((a, b) => b.score - a.score).slice(0, 5);
  }, [projects]);
  const totalStepsContributed = useMemo(
    () => projects.reduce((sum, p) => sum + (p.steps?.length || 0), 0),
    [projects]
  );
  const openLoopNeededSkills = useMemo(() => {
    const s = /* @__PURE__ */ new Set();
    projects.filter((p) => p.isOpenLoop).forEach((p) => p.neededSkills.forEach((sk) => s.add(sk.toLowerCase())));
    return s;
  }, [projects]);
  const visiblePosts = useMemo(
    () => posts.filter((p) => !p.isPaused && !blockedIdSet.has(p.authorId)),
    [posts, blockedIdSet]
  );
  const unreadCount = notifications.filter((n) => !n.read).length;
  const navButtons = [
    { id: "open-loops", label: "Open Loops", icon: RefreshCw },
    { id: "feed", label: "Open Community", icon: Flame },
    { id: "ideas", label: "Idea Arena", icon: Lightbulb },
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "agreements", label: "Agreements & Rights", icon: FileSignature },
    { id: "people", label: "Discover People", icon: Users },
    { id: "challenges", label: "Challenges", icon: Trophy },
    { id: "messages", label: "Messages", icon: MessageSquare, badge: unreadCount || void 0 },
    { id: "footprint", label: "My Footprint", icon: Award }
  ];
  const isThreeColWorkspace = tab === "open-loops" || tab === "feed";
  const copyHubInvite = () => {
    const url = `${window.location.origin}/community?tab=open-loops`;
    navigator.clipboard?.writeText(url).catch(() => void 0);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2e3);
  };
  return <div className="min-h-screen overflow-x-hidden bg-[#FAF7F2] pb-24 text-stone-900 md:pb-8 dark:bg-stone-950 dark:text-stone-100">
      <SeoHead
    title="Charcha Hub — Open Loops, Ideas & Projects | Chai Pe Charcha ITN"
    description="Share Tapri Stories, post 300-char startup ideas, collaborate step-by-step on Open Loops, form cross-skill teams, and lock fair ownership rights at Charcha Hub."
    keywords="charcha hub, idea collaboration india, startup cofounders indore, open loops, chai pe charcha community, project agreements"
    canonicalPath="/community"
    schema={{
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Charcha Hub \u2014 Chai Pe Charcha ITN",
      applicationCategory: "SocialNetworkingApplication",
      operatingSystem: "All",
      description: "Open idea-to-execution community platform with Tapri Stories, 300-char Idea Arena, Open Loops, and 18-clause Agreement Builder."
    }}
  />
      {toast && <div className="fixed top-20 right-4 z-50 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:bg-amber-500 dark:text-stone-950">
          {toast}
        </div>}

      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
        {
    /* Top Context Banner */
  }
        <div className="mb-4 flex flex-col justify-between gap-3 border-b border-stone-200 pb-4 sm:mb-5 sm:flex-row sm:items-end dark:border-stone-800">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-widest text-amber-800 sm:text-xs dark:text-amber-400">
              THE INTERNET OF PEOPLE · CHAI PE CHARCHA — POWERED BY ITN
            </p>
            <h1 className="mt-1 font-display text-xl font-bold sm:text-3xl">
              Don&apos;t Just Scroll. Create, Collaborate &amp; Achieve.
            </h1>
            <p className="mt-1 text-xs text-stone-600 sm:text-sm dark:text-stone-400">
              Share Stories, contribute to Open Loops step-by-step, launch Projects &amp; Challenges, and lock clear Rights.
            </p>
          </div>
          {!user ? <button
    type="button"
    onClick={onOpenAuth}
    className="btn-3d-bevel inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-800 sm:w-auto"
  >
              Sign In / Claim @chaipecharcha.in ID
            </button> : <button
    type="button"
    onClick={() => {
      refreshMe();
      loadAll();
    }}
    className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 sm:w-auto dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
  >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync Workspace
            </button>}
        </div>

        {
    /* Instagram-Style Stories Strip (Unseen First -> Seen Last) */
  }
        <div className="mb-5 sm:mb-6">
          <StoriesCircleStrip
    onOpenAuth={onOpenAuth}
    onOpenStoryCreator={onOpenStoryCreator || onOpenAuth}
    title="Charcha Stories & Chai Moments"
    subtitle="Unseen stories appear first with a bright gradient ring · Seen stories move to the end."
  />
        </div>

        <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
          {
    /* Left Column: Navigation + Category Counts + Top Contributors */
  }
          <aside className="min-w-0 space-y-4 lg:col-span-3">
            <div className="flex w-full gap-1.5 overflow-x-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-2xs lg:flex-col lg:overflow-visible lg:rounded-2xl lg:p-3 dark:border-stone-800 dark:bg-stone-900">
              {navButtons.map((btn) => {
    const Icon = btn.icon;
    const active = tab === btn.id;
    return <button
      key={btn.id}
      type="button"
      onClick={() => {
        switchTab(btn.id);
        if (btn.id === "open-loops") setExpandedLoopId(null);
      }}
      className={`flex min-h-[44px] shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${active ? "bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950" : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"}`}
    >
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <Icon className="h-4 w-4" />
                      {btn.label}
                    </span>
                    {btn.badge ? <span className="rounded bg-amber-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                        {btn.badge}
                      </span> : null}
                  </button>;
  })}
            </div>

            {
    /* Desktop Categories & Top Contributors */
  }
            <div className="hidden space-y-4 lg:block">
              <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Open Loop Categories
                </p>
                <div className="mt-2.5 space-y-1 text-xs">
                  {["Featured", "Stories", "Ideas", "Problems", "Learning", "Completed"].map((cat) => <button
    key={cat}
    type="button"
    onClick={() => {
      setLoopFilter(cat);
      setExpandedLoopId(null);
      switchTab("open-loops");
    }}
    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition ${tab === "open-loops" && loopFilter === cat ? "bg-amber-100 font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300" : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"}`}
  >
                      <span>{cat}</span>
                      <span className="font-mono text-[11px] tabular-nums text-stone-500">
                        {categoryCounts[cat]}
                      </span>
                    </button>)}
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Top Contributors
                </p>
                <div className="mt-2.5 space-y-2 text-xs">
                  {topContributors.map((c, idx) => <div key={c.handle} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-stone-800 dark:text-stone-200">
                          {idx + 1}. {c.name}
                        </p>
                        <p className="truncate font-mono text-[10px] text-stone-400">{c.handle}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-amber-700 dark:text-amber-400">
                        {c.score} pts
                      </span>
                    </div>)}
                </div>
              </div>
            </div>
          </aside>

          {
    /* Center Main Workspace */
  }
          <div className={`min-w-0 ${isThreeColWorkspace ? "lg:col-span-6" : "lg:col-span-9"}`}>
            {loading ? <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-900">
                Loading Chai Pe Charcha Workspace...
              </div> : <>
                {
    /* 1. OPEN LOOPS ("THE INTERNET OF PEOPLE") */
  }
                {tab === "open-loops" && <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-bold sm:text-2xl">Open Loops</h2>
                        <p className="text-xs text-stone-500">
                          Living ideas &amp; real problems where anyone can contribute steps, skills, and solutions.
                        </p>
                      </div>
                      <button
    type="button"
    onClick={() => {
      if (requireLogin()) setShowNewProject((v) => !v);
    }}
    className="btn-3d-bevel inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 sm:w-auto"
  >
                        <Plus className="h-3.5 w-3.5" />
                        Post Open Loop
                      </button>
                    </div>

                    {
    /* Category Filter Bar */
  }
                    <div className="flex gap-1.5 overflow-x-auto rounded-xl border border-stone-200 bg-white p-1.5 sm:flex-wrap sm:overflow-visible dark:border-stone-800 dark:bg-stone-900">
                      {LOOP_FILTERS.map((flt) => <button
    key={flt}
    type="button"
    onClick={() => {
      setLoopFilter(flt);
      setExpandedLoopId(null);
    }}
    className={`min-h-[40px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${loopFilter === flt ? "bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950" : "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"}`}
  >
                          {flt}
                        </button>)}
                    </div>

                    {showNewProject && <form
    onSubmit={handleCreateProject}
    className="space-y-3 rounded-2xl border border-amber-300 bg-white p-5 dark:border-amber-800 dark:bg-stone-900"
  >
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-lg font-bold">Launch New Open Loop / Project</h3>
                          <button type="button" onClick={() => setShowNewProject(false)} className="text-stone-400">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <input
    type="text"
    required
    value={newProjTitle}
    onChange={(e) => setNewProjTitle(e.target.value)}
    placeholder="Loop or Project Title"
    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <select
    value={newProjLoopCategory}
    onChange={(e) => setNewProjLoopCategory(e.target.value)}
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                            <option value="Ideas">Loop Type: Ideas</option>
                            <option value="Problems">Loop Type: Problems</option>
                            <option value="Learning">Loop Type: Learning</option>
                            <option value="Stories">Loop Type: Stories</option>
                          </select>
                          <select
    value={newProjCategory}
    onChange={(e) => setNewProjCategory(e.target.value)}
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                            {professionalFields.map((f) => <option key={f} value={f}>{f}</option>)}
                          </select>
                        </div>
                        <textarea
    required
    rows={2}
    value={newProjSummary}
    onChange={(e) => setNewProjSummary(e.target.value)}
    placeholder="What is already done vs what remains?"
    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        <input
    type="text"
    value={newProjSkills}
    onChange={(e) => setNewProjSkills(e.target.value)}
    placeholder="Skills needed (comma separated)"
    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        <button type="submit" className="btn-3d-bevel rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950">
                          Publish Open Loop
                        </button>
                      </form>}

                    {
    /* Expanded Single Open Loop View (Dotted Step Timeline + Add Step) */
  }
                    {expandedLoop ? <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
                          <button
    type="button"
    onClick={() => setExpandedLoopId(null)}
    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400"
  >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to Open Loops
                          </button>
                          <div className="flex items-center gap-2">
                            <button
    type="button"
    onClick={() => handleBookmarkLoop(expandedLoop.id)}
    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${user && (expandedLoop.bookmarkedBy || []).includes(user.id) ? "border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300" : "border-stone-300 text-stone-600 dark:border-stone-700 dark:text-stone-300"}`}
  >
                              <Bookmark className="h-3.5 w-3.5" />
                              {(expandedLoop.bookmarkedBy || []).length}
                            </button>
                            <button
    type="button"
    onClick={() => handleSubscribeLoop(expandedLoop.id)}
    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${user && (expandedLoop.subscribedBy || []).includes(user.id) ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "border-stone-300 text-stone-600 dark:border-stone-700 dark:text-stone-300"}`}
  >
                              {user && (expandedLoop.subscribedBy || []).includes(user.id) ? "Following Loop" : "Follow Loop"}
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                            <span className="font-semibold text-amber-800 dark:text-amber-400">
                              {expandedLoop.loopCategory || "Ideas"}
                            </span>
                            <span>·</span>
                            <span>{expandedLoop.category}</span>
                            <span>·</span>
                            <span>{expandedLoop.status}</span>
                            <span>·</span>
                            <span>{expandedLoop.members.length} contributors</span>
                          </div>
                          <h3 className="mt-1 font-display text-2xl font-bold">{expandedLoop.title}</h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                            {expandedLoop.summary}
                          </p>

                          {
    /* Loop Progress Bar */
  }
                          {(() => {
    const computedPct = expandedLoop.progressPct ?? (expandedLoop.status === "Completed" ? 100 : Math.min(
      95,
      Math.max(
        20,
        Math.round(
          ((expandedLoop.steps || []).length || 1) / (expandedLoop.stepTarget || 6) * 100
        )
      )
    ));
    return <div className="mt-4">
                                <div className="flex justify-between text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                                  <span>Loop Completion Progress</span>
                                  <span className="font-mono tabular-nums">{computedPct}%</span>
                                </div>
                                <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                                  <div
      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-600 transition-all"
      style={{ width: `${Math.min(100, computedPct)}%` }}
    />
                                </div>
                              </div>;
  })()}

                          <div className="mt-3 flex flex-wrap gap-2 text-xs">
                            <span className="text-stone-500">Skills Needed:</span>
                            <span className="font-medium text-stone-800 dark:text-stone-200">
                              {expandedLoop.neededSkills.join(" \xB7 ")}
                            </span>
                          </div>
                        </div>

                        {
    /* Vertical Dotted Step Timeline */
  }
                        <div className="pt-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                            Collaborative Step Timeline ({(expandedLoop.steps || []).length})
                          </h4>
                          {(expandedLoop.steps || []).length === 0 ? <p className="mt-2 rounded-xl bg-stone-50 p-4 text-xs text-stone-500 dark:bg-stone-950">
                              No steps added yet. Contribute Step #1 below to keep this loop moving!
                            </p> : <div className="mt-3 ml-2 space-y-4 border-l-2 border-dashed border-amber-300 pl-5 dark:border-amber-800">
                              {(expandedLoop.steps || []).map((step, idx) => {
    const votedHelpful = Boolean(user && (step.helpfulUserIds || []).includes(user.id));
    return <div key={step.id} className="relative rounded-xl border border-stone-200 bg-stone-50/80 p-3.5 dark:border-stone-800 dark:bg-stone-950">
                                    <span className="absolute top-4 -left-[29px] flex h-5 w-5 items-center justify-center rounded-full bg-amber-600 font-mono text-[10px] font-bold text-white">
                                      {idx + 1}
                                    </span>
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                      <span>
                                        <strong className="text-stone-900 dark:text-stone-100">{step.authorName}</strong>{" "}
                                        <span className="font-mono text-[11px] text-amber-800 dark:text-amber-400">
                                          {step.authorHandle}
                                        </span>
                                      </span>
                                      <span className="font-mono text-[10px] text-stone-400">
                                        {new Date(step.createdAt).toLocaleString()}
                                      </span>
                                    </div>
                                    <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                                      {step.text}
                                    </p>
                                    {step.imageUrl && <img
      src={step.imageUrl}
      alt={`Step ${idx + 1}`}
      className="mt-2 max-h-56 rounded-lg border border-stone-200 object-cover dark:border-stone-800"
    />}
                                    <div className="mt-2.5 flex items-center justify-between">
                                      <button
      type="button"
      onClick={() => handleMarkStepHelpful(expandedLoop.id, step.id)}
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${votedHelpful ? "bg-emerald-600 text-white" : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"}`}
    >
                                        <ThumbsUp className="h-3 w-3" />
                                        +1 Helpful ({(step.helpfulUserIds || []).length})
                                      </button>
                                    </div>
                                  </div>;
  })}
                            </div>}
                        </div>

                        {
    /* Add Step #N Composer (15-400 chars + image) */
  }
                        <form
    onSubmit={(e) => handleAddOpenLoopStep(e, expandedLoop.id)}
    className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900 dark:bg-amber-950/20"
  >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>Contribute Step #{(expandedLoop.steps || []).length + 1}</span>
                            <span
    className={`font-mono text-[11px] ${stepText.length < 15 || stepText.length > 400 ? "text-stone-500" : "text-emerald-700"}`}
  >
                              {stepText.length} / 400 chars (min 15)
                            </span>
                          </div>
                          <textarea
    rows={3}
    maxLength={400}
    value={stepText}
    onChange={(e) => setStepText(e.target.value)}
    placeholder="Write your actionable contribution, engineering note, field test, or next step..."
    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          {stepImageUrl && <div className="relative inline-block">
                              <img src={stepImageUrl} alt="Step preview" className="max-h-36 rounded-lg object-cover" />
                              <button
    type="button"
    onClick={() => setStepImageUrl("")}
    className="absolute top-1 right-1 rounded-full bg-stone-950/75 p-1 text-white"
  >
                                <X className="h-3 w-3" />
                              </button>
                            </div>}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <input
    ref={stepFileRef}
    type="file"
    accept="image/*"
    onChange={(e) => handleImagePick(e, setStepImageUrl)}
    className="hidden"
  />
                            <button
    type="button"
    onClick={() => stepFileRef.current?.click()}
    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
  >
                              <ImagePlus className="h-3.5 w-3.5 text-amber-700" />
                              Attach Photo
                            </button>
                            <div className="flex gap-2">
                              <button
    type="button"
    onClick={() => handleJoinProject(expandedLoop.id)}
    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900"
  >
                                Join Role
                              </button>
                              <button
    type="submit"
    className="btn-3d-bevel rounded-lg bg-amber-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
  >
                                Post Step #{(expandedLoop.steps || []).length + 1}
                              </button>
                            </div>
                          </div>
                        </form>
                      </div> : (
    /* Open Loops Feed Cards */
    <div className="space-y-4">
                        {filteredOpenLoops.length === 0 ? <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-900">
                            No Open Loops match "{loopFilter}" yet. Launch the first one above!
                          </div> : filteredOpenLoops.map((proj) => {
      const stepsCount = (proj.steps || []).length;
      const pct = proj.progressPct ?? (proj.status === "Completed" ? 100 : Math.min(95, Math.max(20, Math.round((stepsCount || 1) / (proj.stepTarget || 6) * 100))));
      const bookmarked = Boolean(user && (proj.bookmarkedBy || []).includes(user.id));
      return <article
        key={proj.id}
        className="card-3d-surface flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
      >
                                <div>
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                                    <span>
                                      <strong className="text-amber-800 dark:text-amber-400">
                                        {proj.loopCategory || "Ideas"}
                                      </strong>{" "}
                                      · {proj.category} · {proj.status}
                                    </span>
                                    <span className="font-mono tabular-nums">
                                      {stepsCount} steps · {proj.members.length} builders
                                    </span>
                                  </div>
                                  <h3 className="mt-1.5 font-display text-xl font-bold text-stone-900 dark:text-stone-100">
                                    {proj.title}
                                  </h3>
                                  <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                    {proj.summary}
                                  </p>

                                  <div className="mt-3">
                                    <div className="flex justify-between text-[11px] text-stone-500">
                                      <span>Progress</span>
                                      <span className="font-mono tabular-nums">{pct}%</span>
                                    </div>
                                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                                      <div
        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-600"
        style={{ width: `${Math.min(100, pct)}%` }}
      />
                                    </div>
                                  </div>

                                  <div className="mt-3 space-y-1 text-xs">
                                    <p><strong>Done:</strong> {proj.completedSummary}</p>
                                    <p><strong>Remaining:</strong> {proj.remainingTasksSummary}</p>
                                    <p><strong>Skills Needed:</strong> {proj.neededSkills.join(", ")}</p>
                                  </div>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                                  <button
        type="button"
        onClick={() => setExpandedLoopId(proj.id)}
        className="btn-3d-bevel flex-1 rounded-lg bg-amber-700 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-800"
      >
                                    Open Loop Thread ({stepsCount} Steps)
                                  </button>
                                  <button
        type="button"
        onClick={() => handleJoinProject(proj.id)}
        className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
      >
                                    Join Role
                                  </button>
                                  <button
        type="button"
        onClick={() => handleBookmarkLoop(proj.id)}
        aria-label="Bookmark Loop"
        className={`rounded-lg border px-2.5 py-2 text-xs font-semibold ${bookmarked ? "border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40" : "border-stone-300 text-stone-600 dark:border-stone-700"}`}
      >
                                    <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? "fill-current" : ""}`} />
                                  </button>
                                </div>
                              </article>;
    })}
                      </div>
  )}
                  </div>}

                {
    /* 2. OPEN COMMUNITY FEED */
  }
                {tab === "feed" && <div className="space-y-6">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                      <strong>Open Community Square:</strong> Chat openly with any builder or stranger on Chai Pe Charcha — post updates, upload photos, like, reply, or block unwanted accounts.
                    </div>

                    <form
    onSubmit={handleCreatePost}
    className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
  >
                      <h2 className="font-display text-lg font-bold">Post to Open Community</h2>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <input
    type="text"
    required
    value={postTitle}
    onChange={(e) => setPostTitle(e.target.value)}
    placeholder="Topic or open question..."
    className="rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        <select
    value={postCategory}
    onChange={(e) => setPostCategory(e.target.value)}
    className="rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                          {professionalFields.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </div>
                      <textarea
    required
    rows={3}
    value={postBody}
    onChange={(e) => setPostBody(e.target.value)}
    placeholder="Start a conversation, meet people, or share a photo..."
    className="mt-3 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />

                      {postImageUrl && <div className="relative mt-3 inline-block overflow-hidden rounded-xl border border-stone-200 dark:border-stone-700">
                          <img src={postImageUrl} alt="Upload preview" className="max-h-48 rounded-xl object-cover" />
                          <button
    type="button"
    onClick={() => setPostImageUrl("")}
    className="absolute top-2 right-2 rounded-full bg-stone-950/75 p-1 text-white"
    aria-label="Remove Image"
  >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <input
    ref={postFileRef}
    type="file"
    accept="image/*"
    onChange={(e) => handleImagePick(e, setPostImageUrl)}
    className="hidden"
  />
                        <button
    type="button"
    onClick={() => postFileRef.current?.click()}
    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
  >
                          <ImagePlus className="h-4 w-4 text-amber-700" />
                          {postImageUrl ? "Change Image" : "Upload Image"}
                        </button>

                        <button
    type="submit"
    className="btn-3d-bevel rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
  >
                          Publish to Open Feed
                        </button>
                      </div>
                    </form>

                    {visiblePosts.map((post) => {
    const liked = Boolean(user && post.likes.includes(user.id));
    const saved = Boolean(user && post.savedBy.includes(user.id));
    const authorObj = people.find((u) => u.id === post.authorId);
    return <article
      key={post.id}
      className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
    >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                            <span>
                              <strong className="text-stone-900 dark:text-stone-100">{post.authorName}</strong> ·{" "}
                              <span className="font-mono text-amber-800 dark:text-amber-400">{post.authorHandle}</span> · {post.category}
                            </span>
                            <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                          </div>
                          <h3 className="mt-2 font-display text-xl font-bold">{post.title}</h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                            {post.body}
                          </p>
                          {post.imageUrl && <img
      src={post.imageUrl}
      alt={post.title}
      className="mt-3 max-h-80 w-full rounded-xl border border-stone-200 object-cover dark:border-stone-800"
    />}
                          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-stone-100 pt-3 text-xs dark:border-stone-800">
                            <button
      type="button"
      onClick={() => handlePostAction(post.id, "like")}
      className={`inline-flex items-center gap-1 font-semibold ${liked ? "text-red-600" : "text-stone-600 dark:text-stone-300"}`}
    >
                              <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
                              {post.likes.length}
                            </button>
                            <button
      type="button"
      onClick={() => handlePostAction(post.id, "save")}
      className={`inline-flex items-center gap-1 font-semibold ${saved ? "text-amber-700" : "text-stone-600 dark:text-stone-300"}`}
    >
                              <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
                              Save ({post.savedBy.length})
                            </button>
                            {user && user.id !== post.authorId && authorObj && <button
      type="button"
      onClick={() => handleToggleBlockUser(authorObj)}
      className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-red-600"
    >
                                <Ban className="h-3.5 w-3.5" />
                                Block
                              </button>}
                            <button
      type="button"
      onClick={() => {
        setDmTarget(post.authorHandle);
        switchTab("messages");
      }}
      className="ml-auto font-semibold text-amber-800 hover:underline dark:text-amber-400"
    >
                              Message →
                            </button>
                          </div>

                          {post.comments.length > 0 && <div className="mt-3 space-y-2 rounded-xl bg-stone-50 p-3 dark:bg-stone-950">
                              {post.comments.map((c) => <div key={c.id} className="text-xs">
                                  <span className="font-semibold">{c.authorName}</span>{" "}
                                  <span className="font-mono text-[10px] text-stone-400">{c.authorHandle}</span>:{" "}
                                  <span className="text-stone-700 dark:text-stone-300">{c.text}</span>
                                </div>)}
                            </div>}

                          <div className="mt-3 flex gap-2">
                            <input
      type="text"
      value={commentInputs[post.id] || ""}
      onChange={(e) => setCommentInputs((p) => ({ ...p, [post.id]: e.target.value }))}
      placeholder="Add feedback or offer skills..."
      className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs dark:border-stone-800 dark:bg-stone-950"
    />
                            <button
      type="button"
      onClick={() => handlePostComment(post.id)}
      className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
    >
                              Reply
                            </button>
                          </div>
                        </article>;
  })}
                  </div>}

                {
    /* 3. IDEA ARENA (300-Char Limit + Numbered Sequential Feed + 1-Like-Per-User) */
  }
                {tab === "ideas" && <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-2xl font-bold">Idea Arena (300-Char Pitch Wall)</h2>
                        <p className="text-xs text-stone-500">
                          Numbered line-by-line idea wall (#1, #2...) · Strict 300-char limit · 1 Like per user · Launch top ideas into Projects.
                        </p>
                      </div>
                      <button
    type="button"
    onClick={() => {
      if (requireLogin()) setShowIdeaForm((v) => !v);
    }}
    className="btn-3d-bevel inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-800"
  >
                        <Plus className="h-4 w-4" />
                        {showIdeaForm ? "Close Form" : "Post Idea (Max 300 Chars)"}
                      </button>
                    </div>

                    {showIdeaForm && <form
    onSubmit={handleCreateIdea}
    className="space-y-3 rounded-2xl border border-amber-300 bg-white p-5 dark:border-amber-800 dark:bg-stone-900"
  >
                        <h3 className="font-display text-lg font-bold">Pitch Your Idea (Max 300 Characters)</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
    type="text"
    required
    value={ideaTitle}
    onChange={(e) => setIdeaTitle(e.target.value)}
    placeholder="Idea Title"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <select
    value={ideaCategory}
    onChange={(e) => setIdeaCategory(e.target.value)}
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                            {professionalFields.map((f) => <option key={f} value={f}>{f}</option>)}
                            <option value="Custom">+ Custom Category</option>
                          </select>
                        </div>
                        {ideaCategory === "Custom" && <input
    type="text"
    required
    value={customCategory}
    onChange={(e) => setCustomCategory(e.target.value)}
    placeholder="Enter your custom field/category"
    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />}
                        <div>
                          <div className="flex justify-between text-[11px] font-semibold">
                            <span className="text-stone-600 dark:text-stone-400">Idea Pitch (Strict 300 char limit)</span>
                            <span className={ideaShort.length >= 280 ? "font-mono text-red-600" : "font-mono text-stone-500"}>
                              {ideaShort.length} / 300 chars
                            </span>
                          </div>
                          <textarea
    required
    rows={3}
    maxLength={300}
    value={ideaShort}
    onChange={(e) => setIdeaShort(e.target.value.slice(0, 300))}
    placeholder="Describe your idea clearly within 300 characters..."
    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
    type="text"
    value={ideaProblem}
    onChange={(e) => setIdeaProblem(e.target.value)}
    placeholder="Problem (optional)"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <input
    type="text"
    value={ideaSolution}
    onChange={(e) => setIdeaSolution(e.target.value)}
    placeholder="Proposed Solution (optional)"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input
    type="text"
    value={ideaSkills}
    onChange={(e) => setIdeaSkills(e.target.value)}
    placeholder="Required Skills"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <input
    type="text"
    value={ideaBudget}
    onChange={(e) => setIdeaBudget(e.target.value)}
    placeholder="Budget"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <input
    type="text"
    value={ideaTimeline}
    onChange={(e) => setIdeaTimeline(e.target.value)}
    placeholder="Timeline"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        </div>
                        <button
    type="submit"
    className="rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
  >
                          Submit Idea (#{ideas.length + 1})
                        </button>
                      </form>}

                    {
    /* Numbered Sequential Line-Wise Idea Feed (#1, #2, #3...) */
  }
                    <div className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
                      {ideas.map((idea, index) => {
    const voted = Boolean(user && idea.votes.includes(user.id));
    const rf = reviewForm[idea.id] || { f: 8, c: 8, i: 8, note: "" };
    return <div key={idea.id} className="p-4 sm:p-5">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
                                <span className="shrink-0 rounded-lg bg-stone-900 px-2.5 py-1 font-mono text-xs font-bold text-amber-400 dark:bg-amber-500 dark:text-stone-950">
                                  #{index + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                    <span className="break-all font-mono font-bold text-amber-800 dark:text-amber-400">
                                      {idea.authorHandle}
                                    </span>
                                    <span className="text-stone-400">·</span>
                                    <span className="font-bold text-stone-900 dark:text-stone-100">{idea.title}</span>
                                    <span className="text-stone-400">·</span>
                                    <span className="text-[11px] font-medium text-stone-500">{idea.category}</span>
                                  </div>
                                  <p className="mt-1 break-words text-sm text-stone-700 dark:text-stone-300">
                                    {idea.shortDescription}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <button
      type="button"
      disabled={voted}
      onClick={() => handleVoteIdea(idea.id)}
      title={voted ? "Already liked (1 like per user)" : "Like this idea"}
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${voted ? "cursor-default bg-emerald-600 text-white" : "border border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"}`}
    >
                                  <ThumbsUp className="h-3.5 w-3.5" />
                                  {voted ? `Liked (${idea.votes.length})` : `Like (${idea.votes.length})`}
                                </button>

                                {!idea.linkedProjectId ? <button
      type="button"
      onClick={() => handleLaunchProjectFromIdea(idea.id)}
      className="min-h-[44px] rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-stone-800"
    >
                                    Build Team
                                  </button> : <button
      type="button"
      onClick={() => {
        setSelectedProjectId(idea.linkedProjectId);
        switchTab("projects");
      }}
      className="min-h-[44px] rounded-xl border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
    >
                                    Project →
                                  </button>}
                              </div>
                            </div>

                            {idea.reviews.length > 0 && <div className="mt-2.5 space-y-1 rounded-xl bg-stone-50 p-2.5 text-[11px] sm:ml-10 dark:bg-stone-950">
                                {idea.reviews.map((rev) => <div key={rev.id} className="break-words">
                                    <span className="break-all font-mono font-semibold text-amber-800 dark:text-amber-400">
                                      {rev.reviewerHandle}:
                                    </span>{" "}
                                    <span className="text-stone-600 dark:text-stone-300">{rev.note}</span>
                                  </div>)}
                              </div>}

                            {(!user || user.id !== idea.authorId) && <div className="mt-2.5 flex flex-col gap-2 sm:ml-10 sm:flex-row sm:items-center">
                                <input
      type="text"
      value={rf.note}
      onChange={(e) => setReviewForm((p) => ({
        ...p,
        [idea.id]: { ...rf, note: e.target.value }
      }))}
      placeholder="Add feedback on this idea..."
      className="min-h-[42px] w-full min-w-0 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs sm:flex-1 dark:border-stone-800 dark:bg-stone-950"
    />
                                <button
      type="button"
      onClick={() => handleSubmitReview(idea.id)}
      className="min-h-[42px] shrink-0 rounded-lg border border-stone-300 px-3.5 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700"
    >
                                  Review
                                </button>
                              </div>}
                          </div>;
  })}
                    </div>
                  </div>}

                {
    /* 4. PROJECTS & CONTROL ROOM (Includes + Create Project!) */
  }
                {tab === "projects" && <div className="space-y-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <h2 className="font-display text-xl font-bold sm:text-2xl">Project Control Room &amp; Departments</h2>
                      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                        <button
    type="button"
    onClick={() => {
      if (requireLogin()) setShowNewProject((v) => !v);
    }}
    className="btn-3d-bevel inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
  >
                          <Plus className="h-3.5 w-3.5" />
                          {showNewProject ? "Close Form" : "Create Project"}
                        </button>
                        <select
    value={activeProject?.id || ""}
    onChange={(e) => setSelectedProjectId(e.target.value)}
    className="min-h-[44px] w-full max-w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold sm:w-auto dark:border-stone-700 dark:bg-stone-900"
  >
                          {projects.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.status})</option>)}
                        </select>
                      </div>
                    </div>

                    {showNewProject && <form
    onSubmit={handleCreateProject}
    className="space-y-3 rounded-2xl border border-amber-300 bg-white p-5 dark:border-amber-800 dark:bg-stone-900"
  >
                        <h3 className="font-display text-lg font-bold">Create New Collaborative Project</h3>
                        <input
    type="text"
    required
    value={newProjTitle}
    onChange={(e) => setNewProjTitle(e.target.value)}
    placeholder="Project Title"
    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <select
    value={newProjCategory}
    onChange={(e) => setNewProjCategory(e.target.value)}
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                            {professionalFields.map((f) => <option key={f} value={f}>{f}</option>)}
                          </select>
                          <input
    type="text"
    value={newProjSkills}
    onChange={(e) => setNewProjSkills(e.target.value)}
    placeholder="Skills needed (comma separated)"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        </div>
                        <textarea
    required
    rows={2}
    value={newProjSummary}
    onChange={(e) => setNewProjSummary(e.target.value)}
    placeholder="Project goals, deliverables, and roles needed..."
    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        <button type="submit" className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950">
                          Launch Project
                        </button>
                      </form>}

                    {activeProject && <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
                          <div>
                            <span className="font-mono text-xs text-amber-800 dark:text-amber-400">
                              {activeProject.category} · Status: {activeProject.status}
                            </span>
                            <h3 className="mt-1 font-display text-2xl font-bold">{activeProject.title}</h3>
                            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">{activeProject.summary}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
    type="button"
    onClick={() => {
      setExpandedLoopId(activeProject.id);
      switchTab("open-loops");
    }}
    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold dark:border-stone-700"
  >
                              Step Timeline ({(activeProject.steps || []).length})
                            </button>
                            <button
    type="button"
    onClick={() => handleCreateAgreementForProject(activeProject.id)}
    className="rounded-lg border border-amber-700 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:text-amber-300"
  >
                              Open Agreement Builder
                            </button>
                            {activeProject.status !== "Completed" && <button
    type="button"
    onClick={handleCompleteProject}
    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
  >
                                Mark Project Completed
                              </button>}
                          </div>
                        </div>

                        {activeProject.completionRecord && <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950">
                            <p className="font-bold">Official Completion &amp; Contribution Record</p>
                            <p className="mt-1">{activeProject.completionRecord.summary}</p>
                            <p className="mt-1 font-mono text-[11px]">
                              Verified Builders: {activeProject.completionRecord.verifiedContributors.join(" | ")}
                            </p>
                          </div>}

                        {
    /* Team & Departments */
  }
                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            Team Members &amp; Contribution Ledger
                          </h4>
                          <div className="mt-2 grid gap-2 sm:grid-cols-3">
                            {activeProject.members.map((m) => <div key={m.userId} className="rounded-xl border border-stone-200 p-3 text-xs dark:border-stone-800">
                                <p className="font-bold">{m.name}</p>
                                <p className="font-mono text-[11px] text-stone-500">{m.handle}</p>
                                <p className="mt-1 text-amber-800 dark:text-amber-400">{m.department} · {m.roleTitle}</p>
                                <p className="mt-1 font-mono text-[11px] tabular-nums">Contribution Score: {m.contributionScore}</p>
                              </div>)}
                          </div>
                        </div>

                        {
    /* Tasks */
  }
                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            Department Tasks &amp; Deliverables
                          </h4>
                          <form onSubmit={handleAddTask} className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                            <input
    type="text"
    value={newTaskTitle}
    onChange={(e) => setNewTaskTitle(e.target.value)}
    placeholder="New deliverable or task..."
    className="min-h-[42px] w-full min-w-0 rounded-lg border border-stone-300 px-3 py-1.5 text-xs sm:flex-1 dark:border-stone-700 dark:bg-stone-950"
  />
                            <select
    value={newTaskDept}
    onChange={(e) => setNewTaskDept(e.target.value)}
    className="min-h-[42px] w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs sm:w-auto dark:border-stone-700 dark:bg-stone-950"
  >
                              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <button type="submit" className="min-h-[42px] rounded-lg bg-stone-900 px-4 py-1.5 text-xs font-semibold text-white">
                              Add Task
                            </button>
                          </form>

                          <div className="mt-3 space-y-2">
                            {activeProject.tasks.map((t) => <div
    key={t.id}
    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs dark:border-stone-800"
  >
                                <div>
                                  <p className="font-semibold">{t.title}</p>
                                  <p className="text-[11px] text-stone-500">
                                    {t.department} · Assigned: <span className="font-mono">{t.assigneeHandle}</span> · Due {t.dueDate}
                                  </p>
                                </div>
                                <select
    value={t.status}
    onChange={(e) => handleTaskStatus(t.id, e.target.value)}
    className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold dark:border-stone-700 dark:bg-stone-950"
  >
                                  <option value="Open">Open</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Done">Done</option>
                                </select>
                              </div>)}
                          </div>
                        </div>

                        {
    /* Project Discussion */
  }
                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            Team Control Room Discussion
                          </h4>
                          <div className="mt-2 space-y-2 rounded-xl bg-stone-50 p-3 text-xs dark:bg-stone-950">
                            {activeProject.discussions.map((d) => <div key={d.id}>
                                <span className="font-semibold">{d.authorName}</span>:{" "}
                                <span className="text-stone-700 dark:text-stone-300">{d.text}</span>
                              </div>)}
                          </div>
                          <form onSubmit={handleProjectDiscuss} className="mt-2 flex gap-2">
                            <input
    type="text"
    value={projectChatInput}
    onChange={(e) => setProjectChatInput(e.target.value)}
    placeholder="Post team update or blocker..."
    className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                            <button type="submit" className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white">
                              Send
                            </button>
                          </form>
                        </div>
                      </div>}
                  </div>}

                {
    /* 5. AGREEMENTS & RIGHTS (18 SECTIONS) */
  }
                {tab === "agreements" && <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-2xl font-bold">
                          Agreement Builder, Ownership &amp; My Rights
                        </h2>
                        <p className="text-xs text-stone-500">
                          18 legal-grade clauses · Background IP stays protected · Every edit increments version &amp; requires unanimous re-approval.
                        </p>
                      </div>
                      <select
    value={activeAgreement?.id || ""}
    onChange={(e) => {
      const found = agreements.find((a) => a.id === e.target.value);
      setSelectedAgreementId(e.target.value);
      if (found) setEditingSplits(found.splits);
    }}
    className="min-h-[44px] w-full max-w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold sm:w-auto dark:border-stone-700 dark:bg-stone-900"
  >
                        {agreements.map((a) => <option key={a.id} value={a.id}>{a.projectTitle} (v{a.version} · {a.status})</option>)}
                      </select>
                    </div>

                    {activeAgreement && <div className="space-y-6 rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 dark:border-stone-800 dark:bg-stone-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4 dark:border-stone-800">
                          <div>
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-800 dark:text-amber-400">
                              <Shield className="h-3.5 w-3.5" />
                              Version {activeAgreement.version} · {activeAgreement.status}
                            </span>
                            <h3 className="mt-1 font-display text-xl font-bold">{activeAgreement.projectTitle}</h3>
                          </div>
                          {user && activeAgreement.splits.some((s) => s.memberHandle === user.email) && <button
    type="button"
    onClick={() => handleApproveAgreement(activeAgreement.id)}
    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
  >
                              <CheckCircle2 className="h-4 w-4" />
                              Approve Version {activeAgreement.version}
                            </button>}
                        </div>

                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            Individual Ownership, Revenue Splits &amp; Background IP Declarations
                          </h4>
                          <div className="mt-3 space-y-3">
                            {editingSplits.map((sp, idx) => <div
    key={sp.memberHandle}
    className="grid gap-3 rounded-xl border border-stone-200 p-3.5 text-xs sm:grid-cols-12 sm:items-center dark:border-stone-800"
  >
                                <div className="sm:col-span-3">
                                  <p className="font-bold">{sp.memberName}</p>
                                  <p className="font-mono text-[11px] text-stone-500">{sp.memberHandle}</p>
                                  <p className="text-[11px] text-amber-800 dark:text-amber-400">{sp.role}</p>
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-[10px] text-stone-500">Revenue Share %</label>
                                  <input
    type="number"
    min={0}
    max={100}
    value={sp.revenueSharePct}
    onChange={(e) => {
      const val = Number(e.target.value);
      setEditingSplits(
        (prev) => prev.map((x, i) => i === idx ? { ...x, revenueSharePct: val } : x)
      );
    }}
    className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 font-mono dark:border-stone-700 dark:bg-stone-950"
  />
                                </div>
                                <div className="sm:col-span-5">
                                  <label className="block text-[10px] text-stone-500">Declared Background IP (Protected)</label>
                                  <input
    type="text"
    value={sp.backgroundIpDeclared}
    onChange={(e) => {
      const val = e.target.value;
      setEditingSplits(
        (prev) => prev.map((x, i) => i === idx ? { ...x, backgroundIpDeclared: val } : x)
      );
    }}
    className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                                </div>
                                <div className="text-right sm:col-span-2">
                                  <span
    className={`font-mono text-[11px] font-semibold ${sp.approved ? "text-emerald-700" : "text-amber-700"}`}
  >
                                    {sp.approved ? "Approved" : "Pending Sign"}
                                  </span>
                                </div>
                              </div>)}
                          </div>
                          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                            <input
    type="text"
    value={agreementEditNote}
    onChange={(e) => setAgreementEditNote(e.target.value)}
    placeholder="Reason for split/clause update (creates new version)..."
    className="min-h-[42px] w-full min-w-0 rounded-lg border border-stone-300 px-3 py-2 text-xs sm:flex-1 dark:border-stone-700 dark:bg-stone-950"
  />
                            <button
    type="button"
    onClick={handleSaveAgreementEdits}
    className="min-h-[42px] rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
  >
                              Save New Version
                            </button>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            18 Binding Collaboration Clauses
                          </h4>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            {activeAgreement.sections.map((sec) => <div key={sec.key} className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs dark:border-stone-800 dark:bg-stone-950">
                                <p className="font-bold text-stone-900 dark:text-stone-100">{sec.title}</p>
                                <p className="mt-1 text-stone-600 dark:text-stone-400">{sec.content}</p>
                              </div>)}
                          </div>
                        </div>

                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            Agreement Audit &amp; Version History
                          </h4>
                          <ul className="mt-2 space-y-1 font-mono text-[11px] text-stone-600 dark:text-stone-400">
                            {activeAgreement.changeHistory.map((h) => <li key={h.version}>
                                v{h.version} · {h.editedBy} · {h.note} ({new Date(h.at).toLocaleString()})
                              </li>)}
                          </ul>
                        </div>
                      </div>}
                  </div>}

                {
    /* 6. DISCOVER PEOPLE + SMART MATCHING + BLOCK/UNBLOCK */
  }
                {tab === "people" && <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-2xl font-bold">Discover People &amp; Smart Skill Matching</h2>
                      <p className="text-xs text-stone-500">
                        Connect across 20 professional domains with verified @chaipecharcha.in builders. You can block or unblock any user anytime.
                      </p>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      {people.map((person) => {
    const isMe = user?.id === person.id;
    const following = Boolean(user?.followingIds.includes(person.id));
    const connected = Boolean(user?.connectedIds.includes(person.id));
    const isBlocked = blockedIdSet.has(person.id);
    const matchedSkills = person.skills.filter(
      (sk) => openLoopNeededSkills.has(sk.toLowerCase())
    );
    return <div
      key={person.id}
      className={`flex flex-col justify-between rounded-2xl border bg-white p-5 dark:bg-stone-900 ${isBlocked ? "border-red-200 opacity-75 dark:border-red-900" : "border-stone-200 dark:border-stone-800"}`}
    >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h3 className="font-display text-lg font-bold">{person.fullName}</h3>
                                  <p className="font-mono text-xs text-amber-800 dark:text-amber-400">{person.email}</p>
                                </div>
                                {matchedSkills.length > 0 && !isBlocked && <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-700">
                                    <Compass className="h-3 w-3" />
                                    Open Loop Match
                                  </span>}
                              </div>
                              <p className="mt-1 text-xs text-stone-500">{person.professionalBackground} · {person.location}</p>
                              <p className="mt-2 text-xs text-stone-700 dark:text-stone-300">{person.bio}</p>
                              {person.skills.length > 0 && <p className="mt-2 text-xs text-stone-500">
                                  Skills: <span className="font-medium text-stone-800 dark:text-stone-200">{person.skills.join(" \xB7 ")}</span>
                                </p>}
                            </div>
                            {!isMe && <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                                {!isBlocked && <>
                                    <button
      type="button"
      onClick={async () => {
        if (!requireLogin()) return;
        const res = await apiRequest(`/api/users/${person.id}/follow`, { method: "POST" });
        setUser(res.user);
      }}
      className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold dark:border-stone-700"
    >
                                      {following ? "Following" : "Follow"}
                                    </button>
                                    <button
      type="button"
      onClick={async () => {
        if (!requireLogin()) return;
        const res = await apiRequest(`/api/users/${person.id}/connect`, { method: "POST" });
        setUser(res.user);
        notify(`Connected with ${person.fullName}`);
      }}
      className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
    >
                                      <UserPlus className="h-3.5 w-3.5" />
                                      {connected ? "Connected" : "Connect"}
                                    </button>
                                    <button
      type="button"
      onClick={() => {
        setDmTarget(person.email);
        switchTab("messages");
      }}
      className="rounded-lg border border-amber-700 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
    >
                                      Message
                                    </button>
                                  </>}
                                <button
      type="button"
      onClick={() => handleToggleBlockUser(person)}
      className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${isBlocked ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"}`}
    >
                                  {isBlocked ? <UserCheck className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                                  {isBlocked ? "Unblock" : "Block"}
                                </button>
                              </div>}
                          </div>;
  })}
                    </div>
                  </div>}

                {
    /* 7. CHALLENGES (Includes + Create Challenge for Users!) */
  }
                {tab === "challenges" && <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-2xl font-bold">Community Innovation Challenges</h2>
                        <p className="text-xs text-stone-500">
                          Launch a new challenge for the community or submit solutions to active challenges.
                        </p>
                      </div>
                      <button
    type="button"
    onClick={() => {
      if (requireLogin()) setShowNewChallenge((v) => !v);
    }}
    className="btn-3d-bevel inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
  >
                        <Plus className="h-3.5 w-3.5" />
                        {showNewChallenge ? "Close Form" : "Create Challenge"}
                      </button>
                    </div>

                    {showNewChallenge && <form
    onSubmit={handleCreateChallenge}
    className="space-y-3 rounded-2xl border border-amber-300 bg-white p-5 dark:border-amber-800 dark:bg-stone-900"
  >
                        <h3 className="font-display text-lg font-bold">Launch New Community Challenge</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
    type="text"
    required
    value={chTitle}
    onChange={(e) => setChTitle(e.target.value)}
    placeholder="Challenge Title"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <select
    value={chCategory}
    onChange={(e) => setChCategory(e.target.value)}
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  >
                            {professionalFields.map((f) => <option key={f} value={f}>{f}</option>)}
                          </select>
                        </div>
                        <textarea
    required
    rows={2}
    value={chDescription}
    onChange={(e) => setChDescription(e.target.value)}
    placeholder="Problem statement & evaluation criteria..."
    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input
    type="text"
    value={chSponsor}
    onChange={(e) => setChSponsor(e.target.value)}
    placeholder="Host / Sponsor Name"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <input
    type="text"
    required
    value={chReward}
    onChange={(e) => setChReward(e.target.value)}
    placeholder="Reward (e.g. 250 Coins)"
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <input
    type="date"
    required
    value={chDeadline}
    onChange={(e) => setChDeadline(e.target.value)}
    className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                        </div>
                        <button
    type="submit"
    className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
  >
                          Publish Challenge
                        </button>
                      </form>}

                    {challenges.map((ch) => {
    const sub = challengeSub[ch.id] || { title: "", summary: "" };
    const joined = Boolean(user && ch.participantHandles.includes(user.email));
    const isTerminated = ch.status === "Terminated";
    return <div
      key={ch.id}
      className={`rounded-2xl border bg-white p-6 dark:bg-stone-900 ${isTerminated ? "border-red-200 opacity-75 dark:border-red-900" : "border-stone-200 dark:border-stone-800"}`}
    >
                          <div className="flex flex-wrap justify-between text-xs text-amber-800 dark:text-amber-400">
                            <span>{ch.sponsor} · {ch.category} · {isTerminated ? "Terminated" : "Active"}</span>
                            <span className="font-mono">Deadline: {ch.deadline}</span>
                          </div>
                          <h3 className="mt-1 font-display text-xl font-bold">{ch.title}</h3>
                          <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{ch.description}</p>
                          <p className="mt-2 font-mono text-xs font-semibold text-emerald-700">Reward: {ch.reward}</p>

                          {!isTerminated && <>
                              <div className="mt-4 flex items-center gap-3">
                                <button
      type="button"
      onClick={async () => {
        if (!requireLogin()) return;
        const res = await apiRequest(`/api/charcha/challenges/${ch.id}/join`, { method: "POST" });
        setChallenges((p) => p.map((c) => c.id === ch.id ? res.challenge : c));
      }}
      className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
    >
                                  {joined ? `Joined (${ch.participantHandles.length} teams)` : "Join Challenge"}
                                </button>
                              </div>

                              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                                <input
      type="text"
      value={sub.title}
      onChange={(e) => setChallengeSub((p) => ({ ...p, [ch.id]: { ...sub, title: e.target.value } }))}
      placeholder="Solution title"
      className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
    />
                                <input
      type="text"
      value={sub.summary}
      onChange={(e) => setChallengeSub((p) => ({ ...p, [ch.id]: { ...sub, summary: e.target.value } }))}
      placeholder="Short summary"
      className="rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
    />
                                <button
      type="button"
      onClick={async () => {
        if (!requireLogin()) return;
        const res = await apiRequest(`/api/charcha/challenges/${ch.id}/submit`, {
          method: "POST",
          body: JSON.stringify(sub)
        });
        setChallenges((p) => p.map((c) => c.id === ch.id ? res.challenge : c));
        setChallengeSub((p) => ({ ...p, [ch.id]: { title: "", summary: "" } }));
        notify("Challenge solution submitted!");
      }}
      className="rounded-lg bg-amber-700 px-3 py-2 text-xs font-semibold text-white"
    >
                                  Submit Entry
                                </button>
                              </div>
                            </>}

                          {ch.submissions.length > 0 && <div className="mt-4 space-y-2 border-t border-stone-100 pt-3 text-xs dark:border-stone-800">
                              {ch.submissions.map((s) => <div key={s.id} className="rounded-lg bg-stone-50 p-2.5 dark:bg-stone-950">
                                  <span className="font-bold">{s.title}</span> — <span className="font-mono text-stone-500">{s.authorHandle}</span>
                                  <p className="mt-0.5 text-stone-600 dark:text-stone-400">{s.summary}</p>
                                </div>)}
                            </div>}
                        </div>;
  })}
                  </div>}

                {
    /* 8. MESSAGES & BLOCK MANAGEMENT + NOTIFICATIONS */
  }
                {tab === "messages" && <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">Direct Collaborator Messages</h2>
                        {(() => {
    const targetUser = people.find((p) => p.email === dmTarget);
    if (!user || !targetUser || targetUser.id === user.id) return null;
    const isBlocked = blockedIdSet.has(targetUser.id);
    return <button
      type="button"
      onClick={() => handleToggleBlockUser(targetUser)}
      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${isBlocked ? "border-emerald-600 text-emerald-700 dark:text-emerald-300" : "border-red-300 text-red-700 dark:border-red-800 dark:text-red-300"}`}
    >
                              <Ban className="h-3 w-3" />
                              {isBlocked ? "Unblock User" : "Block User"}
                            </button>;
  })()}
                      </div>

                      <div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-xl bg-stone-50 p-3 text-xs dark:bg-stone-950">
                        {messages.length === 0 ? <p className="text-stone-500 dark:text-stone-400">Sign in to read and send 1:1 messages.</p> : messages.map((m) => <div key={m.id} className="rounded-lg border border-stone-200 bg-white p-2.5 text-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100">
                              <p className="font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-400">
                                {m.fromHandle} → {m.toHandle}
                              </p>
                              <p className="mt-0.5 text-stone-800 dark:text-stone-100">{m.text}</p>
                            </div>)}
                      </div>
                      <form onSubmit={handleSendDm} className="mt-3 space-y-2">
                        <select
    value={dmTarget}
    onChange={(e) => setDmTarget(e.target.value)}
    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
  >
                          {people.filter((p) => p.id !== user?.id).map((p) => <option key={p.id} value={p.email}>
                              {p.fullName} ({p.email}){blockedIdSet.has(p.id) ? " [Blocked]" : ""}
                            </option>)}
                        </select>
                        <div className="flex gap-2">
                          <input
    type="text"
    value={dmText}
    onChange={(e) => setDmText(e.target.value)}
    placeholder="Write message..."
    className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                          <button type="submit" className="rounded-lg bg-amber-700 px-3 py-2 text-white hover:bg-amber-800">
                            <Send className="h-4 w-4" />
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                      <div className="flex items-center justify-between">
                        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-stone-900 dark:text-stone-100">
                          <Bell className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                          Notifications
                        </h2>
                        {user && <button
    type="button"
    onClick={async () => {
      await apiRequest("/api/charcha/notifications/read-all", { method: "POST" });
      setNotifications((p) => p.map((n) => ({ ...n, read: true })));
    }}
    className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
  >
                            Mark all read
                          </button>}
                      </div>
                      <div className="mt-3 space-y-2 text-xs">
                        {notifications.length === 0 ? <p className="text-stone-500 dark:text-stone-400">No notifications right now.</p> : notifications.map((n) => <div
    key={n.id}
    className={`rounded-xl border p-3 ${n.read ? "border-stone-200 bg-stone-50 text-stone-800 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-200" : "border-amber-300 bg-amber-50 text-stone-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-stone-100"}`}
  >
                              <p className="font-bold">{n.title}</p>
                              <p className="mt-0.5 text-stone-600 dark:text-stone-300">{n.body}</p>
                            </div>)}
                      </div>
                    </div>
                  </div>}

                {
    /* 9. MY FOOTPRINT */
  }
                {tab === "footprint" && <div className="space-y-6">
                    {!user ? <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center dark:border-stone-800 dark:bg-stone-900">
                        <h2 className="font-display text-2xl font-bold">Your Verified My Footprint Portfolio</h2>
                        <p className="mt-2 text-sm text-stone-500">
                          Sign in to manage your skills, education, verified project contributions, and signed rights.
                        </p>
                        <button
    type="button"
    onClick={onOpenAuth}
    className="mt-4 rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white"
  >
                          Sign In / Create @chaipecharcha.in ID
                        </button>
                      </div> : <div className="grid gap-6 md:grid-cols-2">
                        <form
    onSubmit={handleSaveProfile}
    className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
  >
                          <h2 className="font-display text-xl font-bold">{user.fullName}</h2>
                          <p className="font-mono text-xs text-amber-800 dark:text-amber-400">
                            {user.email} · Code: {user.referralCode}
                          </p>
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-500">Bio</label>
                            <textarea
    rows={3}
    value={profileBio}
    onChange={(e) => setProfileBio(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-500">Skills (comma separated)</label>
                            <input
    type="text"
    value={profileSkills}
    onChange={(e) => setProfileSkills(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
    type="text"
    value={profileEdu}
    onChange={(e) => setProfileEdu(e.target.value)}
    placeholder="Education"
    className="min-h-[42px] rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                            <input
    type="text"
    value={profileLocation}
    onChange={(e) => setProfileLocation(e.target.value)}
    placeholder="Location"
    className="min-h-[42px] rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          </div>
                          <input
    type="text"
    value={profileBg}
    onChange={(e) => setProfileBg(e.target.value)}
    placeholder="Professional Background"
    className="min-h-[42px] w-full rounded-lg border border-stone-300 px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-950"
  />
                          <button type="submit" className="min-h-[44px] w-full rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white sm:w-auto dark:bg-amber-500 dark:text-stone-950">
                            Save Footprint Profile
                          </button>
                        </form>

                        <div className="space-y-4">
                          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                            <h3 className="font-display text-lg font-bold">My Active Projects &amp; Signed Rights</h3>
                            <div className="mt-3 space-y-2 text-xs">
                              {projects.filter((p) => p.members.some((m) => m.handle === user.email)).map((p) => {
    const meMember = p.members.find((m) => m.handle === user.email);
    return <div key={p.id} className="rounded-xl border border-stone-200 p-3 dark:border-stone-800">
                                      <p className="font-bold">{p.title}</p>
                                      <p className="text-stone-500">
                                        {meMember.department} · {meMember.roleTitle} · Score: {meMember.contributionScore}
                                      </p>
                                    </div>;
  })}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                            <h3 className="font-display text-lg font-bold">My Signed Agreements</h3>
                            <div className="mt-3 space-y-2 text-xs">
                              {agreements.filter((a) => a.splits.some((s) => s.memberHandle === user.email)).map((a) => {
    const mySplit = a.splits.find((s) => s.memberHandle === user.email);
    return <div key={a.id} className="rounded-xl border border-stone-200 p-3 dark:border-stone-800">
                                      <p className="font-bold">{a.projectTitle} (v{a.version})</p>
                                      <p className="font-mono text-amber-800 dark:text-amber-400">
                                        Share: {mySplit.revenueSharePct}% · {mySplit.approved ? "Approved" : "Awaiting Your Signature"}
                                      </p>
                                    </div>;
  })}
                            </div>
                          </div>
                        </div>
                      </div>}
                  </div>}
              </>}
          </div>

          {
    /* Right Rail (Desktop 3-Column Context for Open Loops & Feed) */
  }
          {isThreeColWorkspace && <aside className="space-y-4 lg:col-span-3">
              <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Loop Status &amp; Impact
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-stone-50 p-2.5 dark:bg-stone-950">
                    <p className="text-[10px] text-stone-500">Active Loops</p>
                    <p className="font-mono text-lg font-bold tabular-nums">{projects.length}</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-2.5 dark:bg-stone-950">
                    <p className="text-[10px] text-stone-500">Steps Built</p>
                    <p className="font-mono text-lg font-bold tabular-nums">{totalStepsContributed}</p>
                  </div>
                </div>
                <button
    type="button"
    onClick={copyHubInvite}
    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
  >
                  {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
                  {copiedInvite ? "Invite Link Copied!" : "Invite Collaborators"}
                </button>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Related Active Loops
                </p>
                <div className="mt-2.5 space-y-2.5">
                  {projects.slice(0, 4).map((p) => <button
    key={p.id}
    type="button"
    onClick={() => {
      setExpandedLoopId(p.id);
      switchTab("open-loops");
    }}
    className="block w-full rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-left transition hover:border-amber-500 dark:border-stone-800 dark:bg-stone-950"
  >
                      <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">{p.title}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-stone-500">
                        {(p.steps || []).length} steps · {p.neededSkills[0] || p.category}
                      </p>
                    </button>)}
                </div>
              </div>
            </aside>}
        </div>
      </div>

      {
    /* Responsive Mobile Bottom Bar (Explore | + Create | My Footprint) */
  }
      <nav
    aria-label="Mobile Charcha Hub Navigation"
    className="fixed right-0 bottom-0 left-0 z-30 flex h-14 items-center justify-around border-t border-stone-200 bg-white/95 px-2 backdrop-blur-md md:hidden dark:border-stone-800 dark:bg-stone-950/95"
  >
        <button
    type="button"
    onClick={() => {
      setExpandedLoopId(null);
      switchTab("open-loops");
    }}
    className={`flex min-h-[44px] flex-1 flex-col items-center justify-center text-[11px] font-semibold ${tab === "open-loops" ? "text-amber-700 dark:text-amber-400" : "text-stone-600 dark:text-stone-400"}`}
  >
          <Compass className="h-4 w-4" />
          Explore
        </button>
        <button
    type="button"
    onClick={() => {
      if (!requireLogin()) return;
      setExpandedLoopId(null);
      setShowNewProject(true);
      switchTab("open-loops");
    }}
    className="flex min-h-[44px] flex-1 flex-col items-center justify-center text-[11px] font-bold text-amber-800 dark:text-amber-300"
  >
          <Plus className="h-4 w-4" />
          + Create
        </button>
        <button
    type="button"
    onClick={() => switchTab("footprint")}
    className={`flex min-h-[44px] flex-1 flex-col items-center justify-center text-[11px] font-semibold ${tab === "footprint" ? "text-amber-700 dark:text-amber-400" : "text-stone-600 dark:text-stone-400"}`}
  >
          <Award className="h-4 w-4" />
          My Footprint
        </button>
      </nav>

      <StoreFooter />
    </div>;
}
export {
  CommunityAndIdeasHub
};
