import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Search, Send } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../contexts/authContext';

const profileOptions = [
  'src/Assets/blue.jpeg',
  'src/Assets/brown.jpeg',
  '/src/Assets/pink.jpeg',
  'src/Assets/green.jpeg'
];

function ChatComponent() {
  const { currentUser } = useAuth();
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
    const newSocket = io('http://localhost:3001');
    setSocket(newSocket);
    return () => newSocket.disconnect();
  }, []);

  useEffect(() => {
    const fetchFriends = async () => {
      try {
        const response = await apiRequest('/api/users/friends');
        setContacts(response.friends || []);
        if (response.friends?.length) {
          setCurrentChat(response.friends[0]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchFriends();
  }, []);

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
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading chat...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f7efe4] p-4 md:p-8">
      <div className="max-w-6xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden grid md:grid-cols-[320px_1fr] min-h-[80vh]">
        <aside className="border-r p-4">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search friends"
              className="w-full rounded-xl border py-2 pl-10 pr-3"
            />
          </div>

          <div className="space-y-2">
            {filteredContacts.map((contact) => (
              <button
                key={contact._id}
                onClick={() => setCurrentChat(contact)}
                className={`w-full flex items-center gap-3 rounded-xl p-3 text-left ${currentChat?._id === contact._id ? 'bg-stone-100' : 'hover:bg-stone-50'}`}
              >
                <img src={profileOptions[contact.profilePictureIndex || 0]} alt={contact.name} className="w-12 h-12 rounded-full object-cover" />
                <div>
                  <p className="font-semibold">{contact.name}</p>
                  <p className="text-xs text-gray-500">{contact.isOnline ? 'Online' : 'Offline'}</p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="flex flex-col">
          <div className="border-b p-4">
            <h1 className="text-xl font-semibold">{currentChat?.name || 'Select a friend'}</h1>
            {isTyping && <p className="text-sm text-gray-500">Typing...</p>}
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.sender === currentUser?._id ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${message.sender === currentUser?._id ? 'bg-black text-white' : 'bg-stone-100 text-stone-900'}`}>
                  <p>{message.text}</p>
                  <p className="mt-1 text-xs opacity-70">{message.time}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={sendMessage} className="border-t p-4 flex gap-3">
            <input
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                if (socket && currentChat && currentUser) {
                  socket.emit('typing', {
                    sender: currentUser._id,
                    receiver: currentChat._id,
                    isTyping: e.target.value.trim() !== ''
                  });
                }
              }}
              placeholder="Write a message"
              className="flex-1 rounded-xl border px-4 py-3"
            />
            <button type="submit" className="rounded-xl bg-black px-4 py-3 text-white">
              <Send size={18} />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default ChatComponent;
