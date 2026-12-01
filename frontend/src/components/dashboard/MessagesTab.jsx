
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Send,
  Paperclip,
  MoreVertical,
  MessageCircle,
  CheckCheck,
  ArrowLeft,
} from "lucide-react";

import {
  getConversation,
  markConversationAsRead,
  getUnreadMessageCounts,
} from "../../services/messageService";

import {
  connectSocket,
  disconnectSocket,
} from "../../services/socketService";

import "./MessagesTab.css";

export default function MessagesTab({
  currentUser,
  connections = [],
  loading = false,
}) {
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);

  const socketRef = useRef(null);
  const activeChatRef = useRef(activeChat);

  activeChatRef.current = activeChat;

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

      setSocketConnected(socket.connected);
    } catch (err) {
      console.error("Unable to initialize messaging:", err);
      setSocketConnected(false);
    }

    return () => {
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
      setMessages([]);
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
    setMobileChatOpen(true);
  };

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Send a message using the backend Socket.IO event
  const sendMessage = (e) => {
    e.preventDefault();

    const content = message.trim();

    if (!content || !activeChat) return;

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
          <p>Share ideas, ask questions and learn together.</p>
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
                    const mine =
                      msg.senderId === currentUser?.userId;

                    return (
                      <div
                        key={msg.messageId}
                        className={`messages-bubble-row ${
                          mine ? "mine" : "theirs"
                        }`}
                      >
                        <div className="messages-bubble">
                          <p>{msg.content}</p>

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

              <form
                className="messages-input-area"
                onSubmit={sendMessage}
              >
                <button
                  type="button"
                  className="messages-icon-button"
                  title="Attachments are not available yet"
                  aria-label="Attachments unavailable"
                  disabled
                >
                  <Paperclip size={19} />
                </button>

                <input
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setSendError("");
                  }}
                  placeholder="Type your message..."
                  maxLength={2000}
                />

                <button
                  type="submit"
                  className="messages-send-button"
                  disabled={!message.trim() || !socketConnected}
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </form>

              {sendError && (
                <p className="messages-send-error">
                  {sendError}
                </p>
              )}

              {!socketConnected && (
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
