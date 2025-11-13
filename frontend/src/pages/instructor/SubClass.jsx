import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "../../web_components/Header";
import Sidebar from "./Sidebar";

function SubClass() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [isShareInviteOpen, setIsShareInviteOpen] = useState(false);
  const [isCreateActivityOpen, setIsCreateActivityOpen] = useState(false);
  const [announcementText, setAnnouncementText] = useState("");
  const [instructorName] = useState(
    () => localStorage.getItem("username") || "Instructor"
  );
  const [announcements, setAnnouncements] = useState([]);
  const [isPosting, setIsPosting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [subjectData, setSubjectData] = useState(null);
  const [loadingSubject, setLoadingSubject] = useState(false);
  const [activityName, setActivityName] = useState("");
  const [openDateTime, setOpenDateTime] = useState("");
  const [dueDateTime, setDueDateTime] = useState("");
  const [timeLimit, setTimeLimit] = useState("While the activity is still open");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [isCreatingActivity, setIsCreatingActivity] = useState(false);
  const createMenuRef = useRef(null);
  const photoVideoInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const API_BASE_URL = "http://localhost:5000";

  const classInfo = useMemo(() => {
    const defaults = {
      id: Date.now(),
      className: "Untitled Class",
      section: "Section details",
      subject: "Subject",
      code: Math.random().toString(36).slice(2, 8).toUpperCase(),
    };
    const localData = { ...defaults, ...(location.state?.classData || {}) };
    
    // Merge with API data if available (API data takes priority)
    if (subjectData) {
      return {
        ...localData,
        subject_id: subjectData.subject_id,
        instructor_id: subjectData.instructor_id,
        title: subjectData.title || localData.className,
        className: subjectData.title || localData.className,
        description: subjectData.description || localData.subject,
        subject: subjectData.description || localData.subject,
        // Map description to section for display
        section: subjectData.description || localData.section || "Section details",
        class_code: subjectData.class_code || localData.code,
        code: subjectData.class_code || localData.code,
        created_at: subjectData.created_at,
      };
    }
    
    return localData;
  }, [location.state, subjectData]);

  // Fetch subject data from API
  useEffect(() => {
    const fetchSubjectData = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }
      const subjectId = classInfo.subject_id || classInfo.id;
      const classCode = classInfo.class_code || classInfo.code;
      if (!subjectId && !classCode) {
        console.log("No subject ID or class code available");
        return;
      }
      setLoadingSubject(true);
      try {
        let url;
        if (subjectId) {
          url = `http://localhost:5000/instructor/subject/${subjectId}`;
        } else {
          url = `http://localhost:5000/instructor/subject?class_code=${classCode}`;
        }
        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.data && response.data.subject) {
          setSubjectData(response.data.subject);
          console.log("Subject data imported:", response.data.subject);
        }
      } catch (error) {
        console.error("Error fetching subject data:", error);
        // Don't show error alert if subject not found - use local data instead
        if (error.response?.status !== 404) {
          console.error("Failed to import subject data from database");
        }
      } finally {
        setLoadingSubject(false);
      }
    };
    fetchSubjectData();
  }, [classInfo.subject_id, classInfo.id, classInfo.class_code, classInfo.code, navigate]);

  // Fetch announcements when subject data is available
  useEffect(() => {
    if (subjectData || classInfo.subject_id || classInfo.id) {
      fetchAnnouncements();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectData, classInfo.subject_id, classInfo.id]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        createMenuRef.current &&
        !createMenuRef.current.contains(event.target)
      ) {
        setIsCreateMenuOpen(false);
      }
    }

    if (isCreateMenuOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isCreateMenuOpen]);

  const createMenuItems = [
    { label: "Assignment", description: "Share updates with everyone" },
    { label: "Quiz Announcement", description: "Ask short formative questions" },
    { label: "Reuse Activity", description: "Bring back a previous post" },
  ];

  const goToFeature = (title, description) => {
    navigate("/instructor/feature", {
      state: {
        title,
        description,
        ctaLabel: "Back to Class",
      },
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(classInfo.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  const handleCopyInviteLink = async () => {
    const inviteLink = `${window.location.origin}/join?code=${classInfo.code}`;
    const inviteDetails = `Join ${classInfo.className || "my class"}!\n\nClass Code: ${classInfo.code}\n\nJoin Link: ${inviteLink}`;
    
    try {
      await navigator.clipboard.writeText(inviteDetails);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error("Failed to copy invite:", err);
    }
  };

  const handlePostAnnouncement = async () => {
    if (!announcementText.trim()) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Session expired. Please log in again.");
      navigate("/login");
      return;
    }

    const subjectId = classInfo.subject_id || classInfo.id;
    if (!subjectId) {
      alert("Cannot post: Subject ID not found.");
      return;
    }

    const formData = new FormData();
    formData.append("subject_id", subjectId);
    formData.append("content", announcementText.trim());
    selectedAttachments.forEach((attachment) => {
      formData.append("attachments", attachment.file);
    });

    setIsPosting(true);
    try {
      const response = await axios.post(
        "http://localhost:5000/instructor/announcements",
        formData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const createdAnnouncement = response.data?.announcement || {
        announcement_id: Date.now(),
        content: announcementText.trim(),
        created_at: new Date().toISOString(),
        instructor_name: instructorName,
        attachments: [],
      };

      const newAnnouncement = {
        announcement_id: createdAnnouncement.announcement_id,
        content: createdAnnouncement.content ?? announcementText.trim(),
        created_at: createdAnnouncement.created_at || new Date().toISOString(),
        instructor_name: createdAnnouncement.instructor_name || instructorName,
        attachments: createdAnnouncement.attachments || [],
      };

      setAnnouncements((prev) => [newAnnouncement, ...prev]);
      setIsAnnouncementOpen(false);
      setAnnouncementText("");
      setSelectedAttachments([]);
    } catch (error) {
      console.error("Error posting announcement:", error);
      alert(error.response?.data?.message || "Failed to post announcement. Please try again.");
    } finally {
      setIsPosting(false);
    }
  };

  const fetchAnnouncements = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const subjectId = classInfo.subject_id || classInfo.id;
    if (!subjectId) return;

    try {
      const response = await axios.get(
        `http://localhost:5000/instructor/announcements?subject_id=${subjectId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );


      if (response.data && Array.isArray(response.data.announcements)) {
        setAnnouncements(response.data.announcements);
      } else {
        setAnnouncements([]);
      }
    } catch (error) {
      console.error("Error fetching announcements:", error);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return "";
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    return `${mb.toFixed(1)} MB`;
  };

  const getAttachmentIcon = (mimeType) => {
    if (!mimeType) return "📄";
    if (mimeType.startsWith("image/")) return "🖼️";
    if (mimeType.startsWith("video/")) return "🎥";
    if (mimeType.includes("pdf")) return "📄";
    if (
      mimeType.includes("word") ||
      mimeType.includes("presentation") ||
      mimeType.includes("excel")
    ) {
      return "📄";
    }
    return "📎";
  };

  const handleAttachmentSelect = (fileList) => {
    if (!fileList || !fileList.length) return;
    const MAX_ATTACHMENTS = 6;
    setSelectedAttachments((prev) => {
      const availableSlots = MAX_ATTACHMENTS - prev.length;
      if (availableSlots <= 0) {
        alert("You can attach up to 6 files per post.");
        return prev;
      }

      const incoming = Array.from(fileList).slice(0, availableSlots);
      const next = [...prev];

      incoming.forEach((file) => {
        const isDuplicate = next.some(
          (item) =>
            item.file.name === file.name &&
            item.file.size === file.size &&
            item.file.lastModified === file.lastModified
        );
        if (!isDuplicate) {
          next.push({
            id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()
              .toString(36)
              .slice(2, 8)}`,
            file,
            mimeType: file.type,
          });
        }
      });

      return next;
    });
  };

  const handleAttachmentRemove = (id) => {
    setSelectedAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDrop = (event) => {
    event.preventDefault();
    if (event.dataTransfer?.files?.length) {
      handleAttachmentSelect(event.dataTransfer.files);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  const triggerPhotoVideoPicker = () => {
    photoVideoInputRef.current?.click();
  };

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  const quickActions = [
    {
      label: "Image",
      icon: "🖼",
      onClick: triggerPhotoVideoPicker,
    },
    {
      label: "Attachment",
      icon: "📎",
      onClick: triggerFilePicker,
    },
    {
      label: "Video",
      icon: "🎥",
      onClick: triggerPhotoVideoPicker,
    },
    {
      label: "Activity",
      icon: "⭐",
      onClick: () =>
        goToFeature(
          "Interactive Activity",
          "Host quick polls and activities to keep your class engaged. This feature is coming soon."
        ),
    },
    {
      label: "Schedule",
      icon: "⏰",
      onClick: () =>
        goToFeature(
          "Scheduled Post",
          "Plan announcements in advance and have them publish automatically."
        ),
    },
  ];

  const handleCreateActivity = async () => {
    if (!activityName || !openDateTime || !dueDateTime || !title) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Session expired. Please log in again.");
      navigate("/login");
      return;
    }

    const subjectId = classInfo.subject_id || classInfo.id;
    if (!subjectId) {
      alert("Cannot create activity: Subject ID not found.");
      return;
    }

    setIsCreatingActivity(true);
    try {
      // Format datetime strings for API
      const openDate = new Date(openDateTime);
      const dueDate = new Date(dueDateTime);

      const activityData = {
        subject_id: subjectId,
        activity_name: activityName,
        title: title,
        instructions: instructions || null,
        open_date_time: openDate.toISOString(),
        due_date_time: dueDate.toISOString(),
        time_limit: timeLimit,
      };

      const response = await axios.post(
        "http://localhost:5000/instructor/activity",
        activityData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      console.log("Activity created:", response.data);
      alert("Activity created successfully!");
      
      // Reset form
      setIsCreateActivityOpen(false);
      setActivityName("");
      setOpenDateTime("");
      setDueDateTime("");
      setTimeLimit("While the activity is still open");
      setTitle("");
      setInstructions("");
    } catch (error) {
      console.error("Error creating activity:", error);
      alert(error.response?.data?.message || "Failed to create activity. Please try again.");
    } finally {
      setIsCreatingActivity(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-[#cfe3fa] via-[#e6f0ff] to-white">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col">
        <Header
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onLogout={() => {
            localStorage.clear();
            navigate("/login");
          }}
        />

        <main className="flex-1 px-6 sm:px-10 py-10 mt-12 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <button
                onClick={() =>
                  navigate("/instructor/dashboard", {
                    state: { newClass: classInfo },
                  })
                }
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                ← Back to classes
              </button>
              <h1 className="mt-4 text-3xl font-semibold text-gray-800">
                {classInfo.className}
              </h1>
              <p className="text-gray-500">
                {classInfo.section || classInfo.description || "No description"}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() =>
                  goToFeature(
                    "Class Settings",
                    "Manage class preferences, update course details, and configure collaboration options in one place."
                  )
                }
                className="px-4 py-2 rounded-lg border border-blue-500 text-blue-600 font-medium hover:bg-blue-50 transition"
              >
                Class settings
              </button>
              <button
                onClick={() => setIsShareInviteOpen(true)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold shadow hover:bg-blue-700 transition"
              >
                Share invite
              </button>
            </div>
          </div>

          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2d7bf3] via-[#37b0ff] to-[#8adFFF] text-white shadow-xl">
            <div className="absolute inset-0">
              <div className="absolute -top-24 -left-20 h-64 w-64 rounded-full bg-white/20 blur-2xl" />
              <div className="absolute -bottom-16 right-10 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
              <div className="absolute left-24 top-10 h-24 w-24 rounded-3xl border border-white/25 rotate-12" />
              <div className="absolute right-16 bottom-16 h-20 w-20 rounded-full bg-white/20" />
            </div>
            <div className="relative z-10 p-8 lg:p-12 flex flex-col gap-8">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                <div>
                  <p className="uppercase tracking-[0.25em] text-white/80 text-xs">
                    stream overview
                  </p>
                  <h2 className="mt-3 text-3xl font-semibold leading-snug">
                    Start the conversation and keep your class aligned
                  </h2>
                  <p className="mt-3 text-white/80 text-sm max-w-2xl">
                    Announcements posted here appear for everyone instantly. Pin
                    key updates, schedule reminders, or share quick resources to
                    set the tone for your course.
                  </p>
                </div>
                <div className="bg-white/15 rounded-3xl p-6 w-full sm:w-auto sm:min-w-[220px]">
                  <p className="text-white/70 uppercase tracking-wide text-xs">
                    class code
                  </p>
                  <p className="mt-3 text-3xl font-semibold tracking-[0.35em]">
                    {classInfo.code}
                  </p>
                  <button
                    onClick={handleCopyCode}
                    className={`mt-6 w-full rounded-xl py-2 text-sm font-medium transition ${
                      copiedCode
                        ? "bg-green-500/30 text-white"
                        : "bg-white/20 hover:bg-white/30"
                    }`}
                  >
                    {copiedCode ? "Copied!" : "Copy code"}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Actions bar outside the banner */}
          <div className="mt-4 lg:mt-6">
            <div className="flex flex-wrap gap-3">
              <div className="relative" ref={createMenuRef}>
                <button
                  onClick={() => setIsCreateMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-6 py-2 rounded-full bg-gradient-to-r from-[#2d7bf3] via-[#37b0ff] to-[#5bd0ff] text-sm font-semibold text-white shadow-xl shadow-black/15 hover:shadow-2xl hover:-translate-y-0.5 transition-transform duration-200"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-base font-bold">
                    +
                  </span>
                  Classwork
                </button>
                {isCreateMenuOpen && (
                  <div className="absolute left-0 top-full mt-3 w-72 rounded-3xl border border-blue-100 bg-white/95 backdrop-blur-sm shadow-2xl shadow-blue-200/40 overflow-hidden z-20">
                    <div className="bg-gradient-to-r from-[#e7f1ff] to-white px-5 py-4">
                      
                    </div>
                    <div className="divide-y divide-blue-50">
                      {createMenuItems.map((item) => (
                        <button
                          key={item.label}
                          onClick={() => {
                            if (item.label === "Assignment") {
                              setIsCreateActivityOpen(true);
                              setIsCreateMenuOpen(false);
                            }
                          }}
                          className="w-full text-left px-5 py-4 hover:bg-blue-50/70 transition-colors duration-150"
                        >
                          <p className="text-sm font-semibold text-gray-800">
                            {item.label}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {item.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={() =>
                  goToFeature(
                    "Grades Center",
                    "Track student performance, provide timely feedback, and analyze class trends across assignments."
                  )
                }
                className="px-6 py-2 rounded-full bg-white text-sm font-semibold text-[#2d7bf3] shadow-lg shadow-black/10 hover:shadow-xl hover:-translate-y-0.5 transition-transform duration-200"
              >
                Grades
              </button>
              <button
                onClick={() =>
                  goToFeature(
                    "Class People",
                    "View roster details, manage roles, and communicate with your students seamlessly."
                  )
                }
                className="px-6 py-2 rounded-full bg-white text-sm font-semibold text-[#2d7bf3] border border-white/40 shadow-lg shadow-black/10 hover:shadow-xl hover:-translate-y-0.5 transition-transform duration-200"
              >
                Class People
              </button>
            </div>
          </div>

          <section className="grid gap-8 xl:grid-cols-[1.8fr_1fr]">
            <div className="space-y-6">
              <div className="rounded-3xl bg-white shadow-lg border border-white/60 px-6 py-6">
                <div
                  onClick={() => setIsAnnouncementOpen(true)}
                  className="flex flex-col bg-gray-50 border border-gray-200 rounded-full px-5 py-3 cursor-pointer hover:bg-gray-100 transition-all"
                >
                  <span className="text-xs text-gray-400 font-medium leading-none mb-1">
                    Announcement
                  </span>
                  <span className="text-gray-500 text-sm">
                    What&apos;s on your mind
                  </span>
                </div>

                <div className="flex gap-3 px-2 mt-4">
                  <button
                    type="button"
                    onClick={triggerPhotoVideoPicker}
                    className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#E9F3FF] text-[#2173B9] font-medium text-sm shadow-sm hover:bg-[#D8EAFF] transition-colors"
                  >
                    <span className="text-lg" aria-hidden>
                      🖼️
                    </span>
                    <span>Photo/Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      goToFeature(
                        "Schedule Event",
                        "Plan announcements and reminders ahead of time to keep everyone aligned."
                      )
                    }
                    className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#CFFCE2] text-[#0B7A34] font-medium text-sm shadow-sm hover:bg-[#B9F7D4] transition-colors"
                  >
                    <span className="text-lg" aria-hidden>
                      📅
                    </span>
                    <span>Event</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerFilePicker}
                    className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#E8F6FF] text-[#2173B9] font-medium text-sm shadow-sm hover:bg-[#D4EDFF] transition-colors"
                  >
                    <span className="text-lg" aria-hidden>
                      📎
                    </span>
                    <span>File</span>
                  </button>
                </div>

                <input
                  type="file"
                  ref={photoVideoInputRef}
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    handleAttachmentSelect(event.target.files);
                    event.target.value = "";
                  }}
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    handleAttachmentSelect(event.target.files);
                    event.target.value = "";
                  }}
                />

                {/* Announcements List */}
                <div className="space-y-4">
                  {announcements.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-8">
                      No announcements yet. Create one to get started!
                    </p>
                  ) : (
                    announcements.map((announcement) => (
                      <div
                        key={announcement.announcement_id}
                        className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold text-sm flex-shrink-0">
                            {announcement.instructor_name?.charAt(0)?.toUpperCase() || "I"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-gray-800 text-sm">
                                {announcement.instructor_name || "Instructor"}
                              </span>
                              <span className="text-xs text-gray-500">
                                {announcement.created_at
                                  ? new Date(announcement.created_at).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                      hour: "numeric",
                                      minute: "2-digit",
                                    })
                                  : ""}
                              </span>
                            </div>
                            <p className="text-gray-700 text-sm whitespace-pre-wrap break-words">
                              {announcement.content}
                            </p>
                            {announcement.attachments &&
                              announcement.attachments.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {announcement.attachments.map((attachment) => (
                                    <a
                                      key={attachment.attachment_id}
                                      href={`${API_BASE_URL}/${attachment.file_path}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="group flex items-center gap-2 rounded-full bg-indigo-50 text-indigo-600 px-3 py-1 text-xs font-medium hover:bg-indigo-100 transition"
                                    >
                                      <span aria-hidden className="text-sm">
                                        {getAttachmentIcon(attachment.mime_type)}
                                      </span>
                                      <span className="max-w-[140px] truncate">
                                        {attachment.file_name}
                                      </span>
                                    </a>
                                  ))}
                                </div>
                              )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-3xl bg-white shadow-lg border border-white/60 px-6 py-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Upcoming
                </h3>
                <p className="mt-3 text-sm text-gray-500">
                  No scheduled tasks yet. Create an activity to fill this list.
                </p>
                <button
                  onClick={() =>
                    goToFeature(
                      "Assignment Planner",
                      "Design assignments, set schedules, and align expectations before publishing to your class."
                    )
                  }
                  className="mt-5 w-full rounded-xl bg-blue-600 text-white py-3 text-sm font-semibold hover:bg-blue-700 transition"
                >
                  Plan assignment
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Announcement Composer Modal */}
      {isAnnouncementOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 bg-black/20 backdrop-blur-sm"
          style={{ animation: 'fadeIn 0.2s ease-out' }}
          onClick={() => {
            setIsAnnouncementOpen(false);
            setAnnouncementText("");
            setSelectedAttachments([]);
          }}
        >
          <div
            className="bg-white rounded-3xl shadow-[0_25px_60px_rgba(15,23,42,0.18)] w-full max-w-2xl mx-4 overflow-hidden border border-indigo-50"
            style={{ animation: 'popUp 0.3s ease-out' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-[#f5f2ff] to-white border-b border-indigo-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold tracking-[0.3em] text-indigo-400">
                  INSTRUCTOR POST
                </p>
                <h2 className="text-lg font-semibold text-slate-800 mt-1">
                  New post
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAnnouncementOpen(false);
                  setAnnouncementText("");
                  setSelectedAttachments([]);
                }}
                className="h-9 w-9 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-500 hover:text-slate-700 hover:shadow transition"
              >
                <span className="text-lg leading-none">&times;</span>
              </button>
            </div>

            {/* User Row */}
            <div className="px-6 pt-5 pb-3 flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-semibold text-lg">
                {instructorName
                  .split(" ")
                  .map((n) => n.charAt(0))
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-slate-800">{instructorName}</p>
                <p className="text-xs text-slate-400">
                  What&apos;s happening in {classInfo.className}?
                </p>
              </div>
            </div>

            {/* Text Input Area */}
            <div className="px-6 pb-4">
              <textarea
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                placeholder={`Share an update with ${classInfo.className}`}
                className="w-full min-h-[180px] px-4 py-3 border-2 border-indigo-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-300 text-gray-800 placeholder-gray-400 resize-none text-base bg-indigo-50/40"
                autoFocus
              />
            </div>

            {/* Media Upload */}
            <div className="px-6 pb-3">
              <div
                className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/50 px-6 py-8 text-center text-sm text-slate-500 cursor-pointer hover:bg-indigo-50 transition-colors"
                onClick={triggerPhotoVideoPicker}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              >
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-inner text-indigo-500">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 16.5l6-6 4 4 5-5M14 7h7m0 0v7m0-7l-3.5 3.5"
                    />
                  </svg>
                </div>
                <p className="font-semibold text-slate-600">
                  Add photos or videos
                </p>
                <p className="text-xs text-slate-400">
                  Drag &amp; drop or click to browse
                </p>
              </div>
            </div>

            {selectedAttachments.length > 0 && (
              <div className="px-6 pb-4">
                <p className="text-xs font-semibold text-indigo-300 uppercase tracking-[0.25em] mb-2">
                  Attachments ({selectedAttachments.length}/6)
                </p>
                <div className="space-y-2">
                  {selectedAttachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-slate-700"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-lg" aria-hidden>
                          {getAttachmentIcon(attachment.mimeType || attachment.file.type)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{attachment.file.name}</p>
                          <p className="text-xs text-indigo-400">
                            {formatFileSize(attachment.file.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAttachmentRemove(attachment.id)}
                        className="text-xs font-semibold text-indigo-500 hover:text-indigo-700 transition"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Formatting Toolbar */}
            <div className="px-6 pb-4 flex items-center justify-between text-slate-500">
              <div className="flex items-center gap-2">
                {quickActions.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    title={item.label}
                    onClick={item.onClick}
                    className="h-10 w-10 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center hover:bg-indigo-100 transition"
                  >
                    <span className="text-lg" aria-hidden>
                      {item.icon}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="h-10 w-10 rounded-full bg-indigo-50 text-indigo-400 flex items-center justify-center hover:bg-indigo-100 transition"
                title="More options"
              >
                <span className="text-lg">⋯</span>
              </button>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 flex items-center justify-end gap-3 bg-indigo-50/40 border-t border-indigo-100">
              <button
                type="button"
                onClick={() => {
                  setIsAnnouncementOpen(false);
                  setAnnouncementText("");
                }}
                className="px-4 py-2 text-indigo-500 font-semibold hover:bg-white rounded-lg transition"
                disabled={isPosting}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!announcementText.trim() || isPosting}
                onClick={handlePostAnnouncement}
                className={`px-6 py-2 rounded-lg font-medium transition ${
                  announcementText.trim() && !isPosting
                    ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200"
                    : "bg-indigo-100 text-indigo-300 cursor-not-allowed"
                }`}
              >
                {isPosting ? "Posting..." : "Post"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Activity Modal */}
      {isCreateActivityOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 overflow-y-auto"
          onClick={() => setIsCreateActivityOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl mx-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsCreateActivityOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <h2 className="text-xl font-semibold text-gray-800">Create Activity</h2>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
                <span>29ms</span>
              </div>
            </div>

            <div className="p-6 space-y-8">
              {/* Step 1: Activity Name */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-semibold text-sm">
                    1
                  </span>
                  <h3 className="text-lg font-semibold text-gray-800">Enter the name.</h3>
                </div>
                <div>
                  <input
                    type="text"
                    value={activityName}
                    onChange={(e) => setActivityName(e.target.value)}
                    placeholder="Activity name*"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800"
                  />
                </div>
              </div>

              {/* Step 2: Time Restrictions */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-semibold text-sm">
                    2
                  </span>
                  <h3 className="text-lg font-semibold text-gray-800">Set the time restrictions for your activity.</h3>
                </div>
                <div className="space-y-6">
                  {/* Open date and time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Open date and time*
                    </label>
                    <div className="relative">
                      <input
                        type="datetime-local"
                        value={openDateTime}
                        onChange={(e) => setOpenDateTime(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800"
                      />
                      <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <p className="mt-2 text-sm text-gray-500">
                      This will be the date and time when your students can start the activity.
                    </p>
                  </div>

                  {/* Due date and time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Due date and time*
                    </label>
                    <div className="relative">
                      <input
                        type="datetime-local"
                        value={dueDateTime}
                        onChange={(e) => setDueDateTime(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800"
                      />
                      <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <p className="mt-2 text-sm text-gray-500">
                      This will be the date and time when your students cannot access the activity anymore.
                    </p>
                  </div>

                  {/* Time limit */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Time limit
                    </label>
                    <select
                      value={timeLimit}
                      onChange={(e) => setTimeLimit(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white"
                    >
                      <option>While the activity is still open</option>
                      <option>30 minutes</option>
                      <option>1 hour</option>
                      <option>2 hours</option>
                      <option>3 hours</option>
                    </select>
                    <p className="mt-2 text-sm text-gray-500">
                      This will limit how long your students can take the activity after starting it.
                    </p>
                  </div>
                </div>
              </div>

              {/* Title Section */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title *"
                  className="w-full px-4 py-3 border-0 border-b-2 border-gray-300 rounded-t-lg focus:outline-none focus:border-blue-500 text-gray-800 bg-gray-50"
                />
                <div className="mt-1 h-0.5 bg-blue-500"></div>
                <p className="mt-2 text-xs text-gray-500">*Required</p>
              </div>

              {/* Instructions Section */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Instructions (optional)
                </label>
                <div className="border border-gray-300 rounded-lg">
                  <textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Instructions (optional)"
                    rows={8}
                    className="w-full px-4 py-3 border-0 rounded-t-lg focus:outline-none text-gray-800 resize-none"
                  />
                  {/* Formatting Toolbar */}
                  <div className="border-t border-gray-200 px-4 py-2 flex items-center gap-2">
                    <button className="p-1.5 hover:bg-gray-100 rounded transition" title="Bold">
                      <span className="font-bold text-gray-700 text-sm">B</span>
                    </button>
                    <button className="p-1.5 hover:bg-gray-100 rounded transition" title="Italic">
                      <span className="italic text-gray-700 text-sm">I</span>
                    </button>
                    <button className="p-1.5 hover:bg-gray-100 rounded transition" title="Underline">
                      <span className="underline text-gray-700 text-sm">U</span>
                    </button>
                    <button className="p-1.5 hover:bg-gray-100 rounded transition" title="Bullet List">
                      <svg className="w-4 h-4 text-gray-700" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM4 15a1 1 0 100 2h12a1 1 0 100-2H4z" />
                      </svg>
                    </button>
                    <button className="p-1.5 hover:bg-gray-100 rounded transition" title="Strikethrough">
                      <span className="line-through text-gray-700 text-sm">X</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => {
                    setIsCreateActivityOpen(false);
                    setActivityName("");
                    setOpenDateTime("");
                    setDueDateTime("");
                    setTimeLimit("While the activity is still open");
                    setTitle("");
                    setInstructions("");
                  }}
                  className="px-6 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateActivity}
                  disabled={!activityName || !openDateTime || !dueDateTime || !title || isCreatingActivity}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    activityName && openDateTime && dueDateTime && title && !isCreatingActivity
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                  }`}
                >
                  {isCreatingActivity ? "Creating..." : "Create Activity"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Invite Modal */}
      {isShareInviteOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 bg-black/50"
          onClick={() => setIsShareInviteOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">
                Share Invite
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Invite students to join your class
              </p>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              {/* Class Code Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Class Code
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg font-mono text-lg font-semibold text-gray-800">
                    {classInfo.code}
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className={`px-4 py-3 rounded-lg font-medium transition ${
                      copiedCode
                        ? "bg-green-100 text-green-700"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {copiedCode ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Invite Link Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Invite Link
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 truncate">
                    {window.location.origin}/join?code={classInfo.code}
                  </div>
                  <button
                    onClick={handleCopyInviteLink}
                    className={`px-4 py-3 rounded-lg font-medium transition ${
                      copiedLink
                        ? "bg-green-100 text-green-700"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {copiedLink ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Class Info */}
              <div className="pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Class:</span>{" "}
                  {classInfo.className || "Untitled Class"}
                </p>
                {classInfo.subject && (
                  <p className="text-sm text-gray-600 mt-1">
                    <span className="font-medium">Subject:</span>{" "}
                    {classInfo.subject}
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setIsShareInviteOpen(false)}
                className="px-6 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SubClass;

