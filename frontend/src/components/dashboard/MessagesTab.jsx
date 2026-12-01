import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCheck,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  MoreVertical,
  Paperclip,
  Search,
  Send,
  X,
} from "lucide-react";

import {
  downloadMessageFile,
  getConversation,
  getUnreadMessageCounts,
  markConversationAsRead,
  uploadMessageFile,
} from "../../services/messageService";

import {
  connectSocket,
  disconnectSocket,
} from "../../services/socketService";

import "./MessagesTab.css";

const FILE_MARKER_START = "[[FILE:";
const FILE_MARKER_END = "]]";
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const BLOCKED_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".com",
  ".msi",
  ".ps1",
  ".vbs",
  ".scr",
  ".dll",
  ".pif",
  ".hta",
]);

const formatFileSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const parseMessageContent = (content = "") => {
  if (!content.startsWith(FILE_MARKER_START)) {
    return { file: null, text: content };
  }

  const endIdx = content.indexOf(FILE_MARKER_END);
  if (endIdx === -1) {
    return { file: null, text: content };
  }

  try {
    const file = JSON.parse(
      content.slice(FILE_MARKER_START.length, endIdx)
    );
    const rest = content.slice(endIdx + FILE_MARKER_END.length).replace(/^\n/, "");

    if (file?.id && file?.name) {
      return { file, text: rest };
    }
  } catch {
    // Fallback to plain text if marker is malformed
  }

  return { file: null, text: content };
};

export default function MessagesTab({
  currentUser,
  connections = [],
  loading = false,
}) {
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [downloadingFileId, setDownloadingFileId] = useState(null);
  const [search, setSearch] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);

  const socketRef = useRef(null);
  const activeChatRef = useRef(activeChat);
  const fileInputRef = useRef(null);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  const contacts = useMemo(
    () =>
      connections
        .map((connection) => connection.user)
        .filter(Boolean),
    [connections]
  );

  const filteredContacts = contacts.filter((contact) =>
    contact.name?.toLowerCase().includes(search.toLowerCase())
  );

  const selectedContact = contacts.find(
    (contact) => contact.userId === activeChat
  );

  // Connect Socket.IO and listen for real-time events
  useEffect(() => {
    let socket;
    let disposed = false;

    const handleNewMessage = (newMessage) => {
      const currentUserId = currentUser?.userId;

      if (!currentUserId || !newMessage) return;

      const otherUserId =
        newMessage.senderId === currentUserId
          ? newMessage.receiverId
          : newMessage.senderId;

      if (activeChatRef.current === otherUserId) {
        setMessages((previous) => {
          const alreadyExists = previous.some(
            (item) => item.messageId === newMessage.messageId
          );

          if (alreadyExists) return previous;

          return [...previous, newMessage];
        });

        // Automatically mark incoming messages as read
        if (newMessage.senderId !== currentUserId) {
          socket?.emit(
            "mark_as_read",
            { otherUserId },
            (response) => {
              if (response?.success) {
                setUnreadCounts((previous) => ({
                  ...previous,
                  [otherUserId]: 0,
                }));
              }
            }
          );
        }
      } else if (newMessage.senderId !== currentUserId) {
        setUnreadCounts((previous) => ({
          ...previous,
          [otherUserId]: (previous[otherUserId] || 0) + 1,
        }));
      }
    };

    const handleMessageRead = (data) => {
      if (!data?.readerId || !data?.readAt) return;

      setMessages((previous) =>
        previous.map((item) => {
          if (
            item.senderId === currentUser?.userId &&
            item.receiverId === data.readerId &&
            !item.readAt
          ) {
            return { ...item, readAt: data.readAt };
          }

          return item;
        })
      );
    };

    try {
      socket = connectSocket();
      socketRef.current = socket;

      socket.on("connect", () => {
        setSocketConnected(true);
      });

      socket.on("disconnect", () => {
        setSocketConnected(false);
      });

      socket.on("connect_error", (err) => {
        setSocketConnected(false);
        console.error("Socket connection error:", err.message);
      });

      socket.on("new_message", handleNewMessage);
      socket.on("message_read", handleMessageRead);

      if (socket.connected) {
        Promise.resolve().then(() => {
          if (!disposed) setSocketConnected(true);
        });
      }
    } catch (err) {
      console.error("Unable to initialize messaging:", err);
    }

    return () => {
      disposed = true;
      if (socket) {
        socket.off("new_message", handleNewMessage);
        socket.off("message_read", handleMessageRead);
        socket.off("connect");
        socket.off("disconnect");
        socket.off("connect_error");
      }

      socketRef.current = null;
      disconnectSocket();
    };
  }, [currentUser?.userId]);

  // Load unread message counts
  useEffect(() => {
    let cancelled = false;

    const loadUnreadCounts = async () => {
      try {
        const response = await getUnreadMessageCounts();

        if (!cancelled) {
          const counts = {};

          (response.data || []).forEach((item) => {
            counts[item.userId] = item.unreadCount;
          });

          setUnreadCounts(counts);
        }
      } catch (err) {
        console.error("Unable to load unread counts:", err);
      }
    };

    loadUnreadCounts();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load conversation history when a contact is selected
  useEffect(() => {
    if (!activeChat) {
      return;
    }

    let cancelled = false;

    const loadConversation = async () => {
      setChatLoading(true);
      setError("");
      setSendError("");

      try {
        const response = await getConversation(activeChat);

        if (cancelled) return;

        setMessages(response.data || []);

        // Prefer Socket.IO so the other user receives a read notification.
        if (socketRef.current?.connected) {
          socketRef.current.emit(
            "mark_as_read",
            { otherUserId: activeChat },
            (result) => {
              if (result?.success) {
                setUnreadCounts((previous) => ({
                  ...previous,
                  [activeChat]: 0,
                }));
              }
            }
          );
        } else {
          await markConversationAsRead(activeChat);

          if (!cancelled) {
            setUnreadCounts((previous) => ({
              ...previous,
              [activeChat]: 0,
            }));
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load this conversation."
          );
          setMessages([]);
        }
      } finally {
        if (!cancelled) {
          setChatLoading(false);
        }
      }
    };

    loadConversation();

    return () => {
      cancelled = true;
    };
  }, [activeChat]);

  const openChat = (userId) => {
    setActiveChat(userId);
    setMessages([]);
    setSelectedFile(null);
    setSendError("");
    setMobileChatOpen(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const extMatch = file.name.toLowerCase().match(/\.[a-z0-9]{1,10}$/);
    const ext = extMatch ? extMatch[0] : "";

    if (ext && BLOCKED_EXTENSIONS.has(ext)) {
      setSendError("Executable file types are not permitted.");
      e.target.value = "";
      return;
    }

    if (file.size === 0) {
      setSendError("Cannot upload an empty file.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSendError("File size cannot exceed 10 MB.");
      e.target.value = "";
      return;
    }

    setSendError("");
    setSelectedFile(file);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDownloadAttachment = async (file) => {
    setSendError("");
    setDownloadingFileId(file.id);
    try {
      const blob = await downloadMessageFile(file.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setSendError(
        err.response?.data?.message || "Unable to download this file."
      );
    } finally {
      setDownloadingFileId(null);
    }
  };

  // Send a message (or upload file attachment)
  const sendMessage = async (e) => {
    e.preventDefault();

    if (!activeChat || uploading) return;

    if (selectedFile) {
      const caption = message.trim();
      if (caption.length > 1000) {
        setSendError("File caption cannot exceed 1000 characters.");
        return;
      }

      setSendError("");
      setUploading(true);
      setUploadProgress(0);

      try {
        const res = await uploadMessageFile(
          activeChat,
          selectedFile,
          caption,
          (progressEvent) => {
            if (progressEvent.total) {
              setUploadProgress(
                Math.round((progressEvent.loaded * 100) / progressEvent.total)
              );
            }
          }
        );

        const created = res?.data;
        if (created?.messageId) {
          setMessages((previous) => {
            if (previous.some((m) => m.messageId === created.messageId)) {
              return previous;
            }
            return [...previous, created];
          });
        }

        clearSelectedFile();
        setMessage("");
      } catch (err) {
        setSendError(
          err.response?.data?.message || "Unable to upload your file."
        );
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
      return;
    }

    const content = message.trim();

    if (!content) return;

    const socket = socketRef.current;

    if (!socket?.connected) {
      setSendError("Connection unavailable. Please wait and try again.");
      return;
    }

    if (content.length > 2000) {
      setSendError("Messages cannot exceed 2000 characters.");
      return;
    }

    setSendError("");

    socket.emit(
      "send_message",
      {
        receiverId: activeChat,
        content,
      },
      (response) => {
        if (!response?.success) {
          setSendError(
            response?.message || "Unable to send your message."
          );
          return;
        }

        setMessage("");
      }
    );
  };

  return (
    <div className="messages-page">
      <div className="messages-heading">
        <div>
          <span className="messages-eyebrow">STAY CONNECTED</span>
          <h1>Your Messages</h1>
          <p>Share ideas, files, ask questions and learn together.</p>
        </div>

        <div className="messages-heading-icon">
          <MessageCircle size={25} />
        </div>
      </div>

      <div className="messages-container">
        <aside
          className={`messages-sidebar ${
            mobileChatOpen ? "mobile-hidden" : ""
          }`}
        >
          <div className="messages-sidebar-heading">
            <h2>Conversations</h2>
            <span>{contacts.length}</span>
          </div>

          <div className="messages-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
            />
          </div>

          <div className="messages-contact-list">
            {loading ? (
              <div className="messages-no-results">
                Loading connections...
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="messages-no-results">
                {search
                  ? "No students found."
                  : "No accepted connections yet. Connect with students to start chatting."}
              </div>
            ) : (
              filteredContacts.map((contact) => {
                const initials = contact.name
                  ?.split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <button
                    key={contact.userId}
                    className={`messages-contact ${
                      activeChat === contact.userId ? "active" : ""
                    }`}
                    onClick={() => openChat(contact.userId)}
                  >
                    <div className="messages-avatar">
                      {contact.profilePicture ? (
                        <img
                          src={contact.profilePicture}
                          alt={contact.name}
                        />
                      ) : (
                        initials || "S"
                      )}
                    </div>

                    <div className="messages-contact-info">
                      <div className="messages-contact-top">
                        <strong>{contact.name}</strong>

                        {unreadCounts[contact.userId] > 0 && (
                          <span className="messages-unread-count">
                            {unreadCounts[contact.userId]}
                          </span>
                        )}
                      </div>

                      <p>
                        {contact.department || "SkillSwap student"}
                      </p>
                      <small>
                        {contact.college || "College student"}
                      </small>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section
          className={`messages-chat ${
            mobileChatOpen ? "mobile-visible" : ""
          }`}
        >
          {selectedContact ? (
            <>
              <div className="messages-chat-header">
                <button
                  className="messages-back"
                  onClick={() => setMobileChatOpen(false)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={20} />
                </button>

                <div className="messages-avatar">
                  {selectedContact.profilePicture ? (
                    <img
                      src={selectedContact.profilePicture}
                      alt={selectedContact.name}
                    />
                  ) : (
                    selectedContact.name?.charAt(0)?.toUpperCase() || "S"
                  )}
                </div>

                <div className="messages-chat-user">
                  <strong>{selectedContact.name}</strong>
                  <span>
                    {selectedContact.department || "SkillSwap student"}
                    {selectedContact.college
                      ? ` · ${selectedContact.college}`
                      : ""}
                  </span>
                </div>

                <button
                  className="messages-icon-button"
                  aria-label="More options"
                  type="button"
                >
                  <MoreVertical size={20} />
                </button>
              </div>

              <div className="messages-chat-body">
                <div className="messages-date-divider">
                  <span>Conversation</span>
                </div>

                {chatLoading ? (
                  <div className="messages-empty">
                    Loading messages...
                  </div>
                ) : error ? (
                  <div className="messages-empty">
                    <p>{error}</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="messages-empty">
                    <MessageCircle size={38} />
                    <h3>No messages yet</h3>
                    <p>Your conversation will appear here.</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const mine = msg.senderId === currentUser?.userId;
                    const { file, text } = parseMessageContent(msg.content);
                    const isImage = file?.mime?.startsWith("image/");

                    return (
                      <div
                        key={msg.messageId}
                        className={`messages-bubble-row ${
                          mine ? "mine" : "theirs"
                        }`}
                      >
                        <div className="messages-bubble">
                          {file && (
                            <div className="messages-attachment-card">
                              <div className="messages-attachment-icon">
                                {isImage ? (
                                  <ImageIcon size={18} />
                                ) : (
                                  <FileText size={18} />
                                )}
                              </div>

                              <div className="messages-attachment-meta">
                                <strong title={file.name}>{file.name}</strong>
                                <small>{formatFileSize(file.size)}</small>
                              </div>

                              <button
                                type="button"
                                className="messages-attachment-download"
                                onClick={() => handleDownloadAttachment(file)}
                                disabled={downloadingFileId === file.id}
                                aria-label={`Download ${file.name}`}
                                title="Download file"
                              >
                                {downloadingFileId === file.id ? (
                                  <Loader2
                                    size={15}
                                    className="messages-spinner"
                                  />
                                ) : (
                                  <Download size={15} />
                                )}
                              </button>
                            </div>
                          )}

                          {text && <p>{text}</p>}

                          <span>
                            {formatTime(msg.createdAt)}

                            {mine && (
                              <CheckCheck
                                size={14}
                                title={
                                  msg.readAt
                                    ? "Read"
                                    : "Sent"
                                }
                              />
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {selectedFile && (
                <div className="messages-selected-file">
                  <div className="messages-selected-file-info">
                    <Paperclip size={15} />
                    <strong title={selectedFile.name}>
                      {selectedFile.name}
                    </strong>
                    <small>{formatFileSize(selectedFile.size)}</small>
                    {uploading && (
                      <small className="messages-upload-progress">
                        Uploading {uploadProgress}%
                      </small>
                    )}
                  </div>

                  <button
                    type="button"
                    className="messages-selected-file-clear"
                    onClick={clearSelectedFile}
                    disabled={uploading}
                    aria-label="Remove attachment"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              <form
                className="messages-input-area"
                onSubmit={sendMessage}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  onChange={handleFileSelect}
                  disabled={uploading}
                />

                <button
                  type="button"
                  className="messages-icon-button"
                  title="Attach a file (max 10 MB)"
                  aria-label="Attach a file"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <Paperclip size={19} />
                </button>

                <input
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setSendError("");
                  }}
                  placeholder={
                    selectedFile
                      ? "Add an optional caption..."
                      : "Type your message..."
                  }
                  maxLength={selectedFile ? 1000 : 2000}
                  disabled={uploading}
                />

                <button
                  type="submit"
                  className="messages-send-button"
                  disabled={
                    uploading ||
                    (!message.trim() && !selectedFile) ||
                    (!selectedFile && !socketConnected)
                  }
                  aria-label={selectedFile ? "Send file" : "Send message"}
                >
                  {uploading ? (
                    <Loader2 size={18} className="messages-spinner" />
                  ) : (
                    <Send size={18} />
                  )}
                </button>
              </form>

              {sendError && (
                <p className="messages-send-error">
                  {sendError}
                </p>
              )}

              {!socketConnected && !selectedFile && (
                <p className="messages-send-error">
                  Connecting to messaging server...
                </p>
              )}
            </>
          ) : (
            <div className="messages-empty">
              <MessageCircle size={42} />
              <h3>Select a conversation</h3>
              <p>
                Choose a connected student to view your messages.
              </p>
            </div>
          )}
        </section>
      </div>

      <p className="messages-demo-note">
        <MessageCircle size={14} />
        Real-time SkillSwap messaging
      </p>
    </div>
  );
}
