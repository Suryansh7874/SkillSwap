
import { useState } from "react";
import {
  Search,
  Send,
  Paperclip,
  MoreVertical,
  MessageCircle,
  Check,
  CheckCheck,
  ArrowLeft,
} from "lucide-react";
import "./MessagesTab.css";

const INITIAL_CHATS = [
  {
    id: 1,
    name: "Aarav Sharma",
    skill: "React Development",
    avatar: "AS",
    color: "#F47721",
    online: true,
    messages: [
      { id: 1, text: "Hey! Are you available to learn React?", mine: false, time: "10:30 AM" },
      { id: 2, text: "Yes! I'd love to learn. Which topic should we start with?", mine: true, time: "10:32 AM" },
      { id: 3, text: "Let's start with React components and hooks.", mine: false, time: "10:34 AM" },
    ],
  },
  {
    id: 2,
    name: "Priya Verma",
    skill: "UI/UX Design",
    avatar: "PV",
    color: "#9B72CF",
    online: true,
    messages: [
      { id: 1, text: "I can help you with Figma!", mine: false, time: "Yesterday" },
      { id: 2, text: "That would be amazing. Thank you!", mine: true, time: "Yesterday" },
    ],
  },
  {
    id: 3,
    name: "Rohan Gupta",
    skill: "Python Programming",
    avatar: "RG",
    color: "#3B9C83",
    online: false,
    messages: [
      { id: 1, text: "Did you complete the Python exercise?", mine: false, time: "Monday" },
    ],
  },
];

export default function MessagesTab() {
  const [chats, setChats] = useState(INITIAL_CHATS);
  const [activeChat, setActiveChat] = useState(1);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const selectedChat = chats.find((chat) => chat.id === activeChat);

  const filteredChats = chats.filter((chat) =>
    chat.name.toLowerCase().includes(search.toLowerCase())
  );

  const sendMessage = (e) => {
    e.preventDefault();

    if (!message.trim() || !selectedChat) return;

    const newMessage = {
      id: Date.now(),
      text: message.trim(),
      mine: true,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setChats((previous) =>
      previous.map((chat) =>
        chat.id === activeChat
          ? { ...chat, messages: [...chat.messages, newMessage] }
          : chat
      )
    );

    setMessage("");
  };

  const openChat = (id) => {
    setActiveChat(id);
    setMobileChatOpen(true);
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
        <aside className={`messages-sidebar ${mobileChatOpen ? "mobile-hidden" : ""}`}>
          <div className="messages-sidebar-heading">
            <h2>Conversations</h2>
            <span>{chats.length}</span>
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
            {filteredChats.map((chat) => {
              const lastMessage = chat.messages[chat.messages.length - 1];

              return (
                <button
                  key={chat.id}
                  className={`messages-contact ${activeChat === chat.id ? "active" : ""}`}
                  onClick={() => openChat(chat.id)}
                >
                  <div className="messages-avatar" style={{ background: chat.color }}>
                    {chat.avatar}
                    {chat.online && <span className="online-dot" />}
                  </div>

                  <div className="messages-contact-info">
                    <div className="messages-contact-top">
                      <strong>{chat.name}</strong>
                      <span>{lastMessage?.time}</span>
                    </div>
                    <p>{lastMessage?.text}</p>
                    <small>{chat.skill}</small>
                  </div>
                </button>
              );
            })}

            {filteredChats.length === 0 && (
              <div className="messages-no-results">
                No conversations found.
              </div>
            )}
          </div>
        </aside>

        <section className={`messages-chat ${mobileChatOpen ? "mobile-visible" : ""}`}>
          {selectedChat ? (
            <>
              <div className="messages-chat-header">
                <button
                  className="messages-back"
                  onClick={() => setMobileChatOpen(false)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={20} />
                </button>

                <div className="messages-avatar" style={{ background: selectedChat.color }}>
                  {selectedChat.avatar}
                  {selectedChat.online && <span className="online-dot" />}
                </div>

                <div className="messages-chat-user">
                  <strong>{selectedChat.name}</strong>
                  <span>
                    {selectedChat.online ? "Online" : "Offline"} · {selectedChat.skill}
                  </span>
                </div>

                <button className="messages-icon-button" aria-label="More options">
                  <MoreVertical size={20} />
                </button>
              </div>

              <div className="messages-chat-body">
                <div className="messages-date-divider">
                  <span>Conversation</span>
                </div>

                {selectedChat.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`messages-bubble-row ${msg.mine ? "mine" : "theirs"}`}
                  >
                    <div className="messages-bubble">
                      <p>{msg.text}</p>
                      <span>
                        {msg.time}
                        {msg.mine && <CheckCheck size={14} />}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <form className="messages-input-area" onSubmit={sendMessage}>
                <button
                  type="button"
                  className="messages-icon-button"
                  aria-label="Attachments (not available in demo)"
                  title="Attachments are not available in this demo"
                >
                  <Paperclip size={19} />
                </button>

                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a message..."
                />

                <button
                  type="submit"
                  className="messages-send-button"
                  disabled={!message.trim()}
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          ) : (
            <div className="messages-empty">
              <MessageCircle size={42} />
              <h3>Select a conversation</h3>
              <p>Choose a student to start chatting.</p>
            </div>
          )}
        </section>
      </div>

      <p className="messages-demo-note">
        <MessageCircle size={14} />
        Demo mode · Messages are stored temporarily in this page.
      </p>
    </div>
  );
}
