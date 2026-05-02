import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUp, MessagesSquare, Search } from 'lucide-react';
import PageShell from '../components/PageShell';
import { apiRequest, connectSocket } from '../lib/api';
import { useAuth } from '../contexts/authContext';
import { AVATARS as profileOptions } from '../data/avatars';

const EASE_OUT = [0.23, 1, 0.32, 1];


function ChatComponent() {
  const { currentUser } = useAuth();
  const { state } = useLocation();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentChat, setCurrentChat] = useState(null);
  const [socket, setSocket] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    const newSocket = connectSocket();
    setSocket(newSocket);
    return () => newSocket.disconnect();
  }, []);

  useEffect(() => {
    const fetchFriends = async () => {
      try {
        const response = await apiRequest('/api/users/friends');
        setContacts(response.friends || []);
        // Opened from a friend's chat button? Start on them; otherwise the first friend.
        const friends = response.friends || [];
        setCurrentChat(friends.find((f) => f._id === state?.friendId) || friends[0] || null);
      } finally {
        setLoading(false);
      }
    };

    fetchFriends();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- pick the starting friend once, on open

  useEffect(() => {
    if (!socket || !currentUser) return;

    socket.emit('registerUser', { userId: currentUser._id, username: currentUser.username });

    socket.on('usersOnline', (onlineUsers) => {
      setContacts((prevContacts) =>
        prevContacts.map((contact) => ({
          ...contact,
          isOnline: onlineUsers.some((user) => user.userId === contact._id)
        }))
      );
    });

    socket.on('receiveMessage', (message) => {
      if (message.sender === currentChat?._id || message.receiver === currentChat?._id) {
        setMessages((prevMessages) => {
          if (prevMessages.some((entry) => entry.id === message.id)) {
            return prevMessages;
          }
          return [...prevMessages, message];
        });
      }
    });

    socket.on('userTyping', ({ user, isTyping: typing }) => {
      if (user === currentChat?._id) {
        setIsTyping(typing);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        if (typing) typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    });

    return () => {
      socket.off('usersOnline');
      socket.off('receiveMessage');
      socket.off('userTyping');
    };
  }, [socket, currentUser, currentChat]);

  useEffect(() => {
    if (!socket || !currentChat || !currentUser) return;
    socket.emit('joinChat', { sender: currentUser._id, receiver: currentChat._id });

    const conversationKey = [currentUser._id, currentChat._id].sort().join('_');
    const savedMessages = localStorage.getItem(`chat_conversation_${conversationKey}`);
    setMessages(savedMessages ? JSON.parse(savedMessages) : []);
    setIsTyping(false);

    return () => {
      socket.emit('leaveChat', { sender: currentUser._id, receiver: currentChat._id });
    };
  }, [socket, currentChat, currentUser]);

  useEffect(() => {
    if (messages.length > 0 && currentChat && currentUser) {
      const conversationKey = [currentUser._id, currentChat._id].sort().join('_');
      localStorage.setItem(`chat_conversation_${conversationKey}`, JSON.stringify(messages));
    }
    // Scroll only the message list, never the whole page.
    const list = messagesEndRef.current?.parentElement;
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [messages, currentChat, currentUser]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket || !currentChat || !currentUser) return;

    const messageObj = {
      id: `${Date.now()}_${currentUser._id}`,
      sender: currentUser._id,
      receiver: currentChat._id,
      text: newMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    socket.emit('sendMessage', messageObj);
    setMessages((prev) => [...prev, messageObj]);
    socket.emit('typing', { sender: currentUser._id, receiver: currentChat._id, isTyping: false });
    setNewMessage('');
  };

  const filteredContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const mine = (message) => message.sender === currentUser?._id;

  return (
    <PageShell accent="people" title="Chats" icon={MessagesSquare} subtitle="Slow, low-pressure conversations. Reply whenever you like." back={{ to: '/friendspage', label: 'Friends' }} width="max-w-5xl">
      {loading ? (
        <div className="paper-card h-[60vh] animate-pulse opacity-60" />
      ) : contacts.length === 0 ? (
        <div className="paper-card mx-auto max-w-md p-8 text-center">
          <p className="font-darumadrop text-2xl text-ink">No one to chat with yet</p>
          <p className="mt-1 text-ink-soft">Once someone accepts your friend request, you can talk here.</p>
          <Link to="/findpeople" className="btn-primary mt-4">Find my people</Link>
        </div>
      ) : (
        <div className="paper-card grid h-[min(70vh,40rem)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] overflow-hidden md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-1">
          <aside className="border-b border-paper-line bg-paper/60 p-3 md:border-b-0 md:border-r" aria-label="Conversations">
            <label className="relative mb-3 hidden md:block">
              <span className="sr-only">Search friends</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
              <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search friends" className="paper-input !min-h-[40px] !rounded-full pl-9 text-sm" />
            </label>
            <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] md:flex-col md:overflow-visible">
              {filteredContacts.map((contact) => {
                const active = currentChat?._id === contact._id;
                return (
                  <button
                    key={contact._id}
                    type="button"
                    onClick={() => setCurrentChat(contact)}
                    aria-pressed={active}
                    className={`flex shrink-0 items-center gap-3 rounded-2xl p-2.5 text-left transition-colors duration-200 md:w-full ${active ? 'bg-[var(--accent-soft)]' : 'hover:bg-paper-card'}`}
                  >
                    <span className="relative shrink-0">
                      <img src={profileOptions[contact.profilePictureIndex || 0]} alt="" className="h-11 w-11 rounded-full object-cover" />
                      {contact.isOnline && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#8FAE8B] ring-2 ring-paper-card" aria-label="online" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-extrabold text-ink">{contact.name}</span>
                      <span className="hidden text-xs text-ink-faint md:block">{contact.isOnline ? 'Online' : 'Away'}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="flex min-h-0 flex-col" aria-label={`Conversation with ${currentChat?.name || 'nobody'}`}>
            <header className="flex items-center gap-3 border-b border-paper-line px-5 py-3">
              <p className="font-darumadrop text-2xl text-ink">{currentChat?.name}</p>
              <p className="text-sm text-ink-faint" aria-live="polite">{isTyping ? 'typing…' : ''}</p>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper/40 px-4 py-4">
              {messages.length === 0 && (
                <p className="mx-auto mt-8 max-w-xs text-center text-ink-soft">Say hi to {currentChat?.name.split(' ')[0]}. Short is perfectly fine.</p>
              )}
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className={`flex ${mine(message) ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 ${mine(message) ? 'rounded-br-md bg-[var(--accent-ink)] text-paper-card' : 'rounded-bl-md border border-paper-line bg-paper-card text-ink'}`}>
                    <p className="whitespace-pre-wrap">{message.text}</p>
                    <p className="mt-0.5 text-right text-[0.7rem] opacity-60">{message.time}</p>
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="flex gap-2 border-t border-paper-line bg-paper-card p-3">
              <label htmlFor="chat-message" className="sr-only">Message</label>
              <input
                id="chat-message"
                value={newMessage}
                onChange={(e) => {
                  setNewMessage(e.target.value);
                  if (socket && currentChat && currentUser) {
                    socket.emit('typing', { sender: currentUser._id, receiver: currentChat._id, isTyping: e.target.value.trim() !== '' });
                  }
                }}
                placeholder="Write a message…"
                autoComplete="off"
                className="paper-input min-w-0 flex-1"
              />
              <button type="submit" disabled={!newMessage.trim()} aria-label="Send" className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[var(--accent-ink)] text-paper-card transition-[transform,opacity] duration-150 active:scale-95 disabled:opacity-40">
                <ArrowUp size={20} />
              </button>
            </form>
          </section>
        </div>
      )}
    </PageShell>
  );
}

export default ChatComponent;
