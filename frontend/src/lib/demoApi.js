// Demo build: a pretend server that lives in the browser, so the site can be hosted as plain static files.
// Matching runs the real backend scoring code on a cast of sample people.
import { rankNearbyUsers } from '../../../backend/src/services/matchingService.js';
import { createEmptyInterests, normalizeInterests } from '../../../backend/utils/interests.js';

const DB_KEY = 'socialish_demo_db';
const LATECOMER_DELAY_MS = 12000;

const person = (_id, name, username, status, profilePictureIndex, interests) => ({
  _id, name, username, status, profilePictureIndex, interests: { ...createEmptyInterests(), ...interests }
});

const PEOPLE = [
  person('p1', 'Aanya Mehta', 'aanya', 'Here for the snacks, staying for the book talk', 2, {
    hobbies: ['reading', 'art'], books: ['fiction', 'mystery'], music: ['lo-fi & chill', 'instrumental'],
    communicationStyle: ['texting', 'i prefer listening rather than talking'], friendQualities: ['understanding']
  }),
  person('p2', 'Kabir Rao', 'kabir', 'Ask me about my plant collection', 1, {
    hobbies: ['traveling', 'fitness & sports'], content: ['gaming & esports', 'movies & tv shows'],
    movies: ['action', 'sci-fi'], music: ['rock', 'rap'], friendQualities: ['loyalty & trust']
  }),
  person('p3', 'Meera Iyer', 'meera', 'Quiet, but I will laugh at your memes', 3, {
    hobbies: ['reading', 'music & singing'], books: ['romance', 'fiction'], content: ['music & podcasts'],
    communicationStyle: ['through memes', 'voice notes & calls'], music: ['pop', 'lo-fi & chill']
  }),
  person('p4', 'Arjun Nair', 'arjun', 'First time at one of these, be nice', 0, {
    hobbies: ['art', 'dancing'], content: ['content creation', 'theater'], movies: ['drama', 'romance'],
    friendQualities: ['giving me space while still being there', 'understanding']
  }),
  person('p5', 'Zoya Khan', 'zoya', 'Looking for a sci-fi book club', 2, {
    books: ['scifi', 'nonfiction'], movies: ['sci-fi', 'mystery & crime'], content: ['books & comics'],
    music: ['instrumental', 'classical'], communicationStyle: ['writing (letters)', 'texting']
  }),
  person('p6', 'Rohan Das', 'rohan', 'Will trade puns for coffee', 1, {
    hobbies: ['traveling', 'reading'], content: ['movies & tv shows', 'music & podcasts'],
    movies: ['horror & thriller', 'action'], friendQualities: ["honesty, even if it's hard to hear"]
  }),
  person('p7', 'Isha Kapoor', 'isha', 'Just got here, slowly warming up', 3, {
    hobbies: ['reading', 'art'], books: ['fiction', 'motivational'], music: ['lo-fi & chill'],
    communicationStyle: ['i prefer listening rather than talking'], friendQualities: ['understanding', 'shared interests']
  }),
  person('p8', 'Dev Malhotra', 'dev', 'Board games > small talk', 0, {
    content: ['gaming & esports'], hobbies: ['fitness & sports'], music: ['rock'],
    friendQualities: ['encouragement and motivating me to grow']
  })
];

const AT_EVENT = ['p1', 'p3', 'p5', 'p6', 'p8'];
const LATECOMER = 'p7';
const NEARBY = { p1: 18, p2: 64, p3: 35, p4: 120, p5: 52, p6: 90 };

const GUEST = {
  _id: 'me',
  name: 'Guest Visitor',
  username: 'guest',
  email: 'guest@demo.socialish',
  status: 'Just looking around',
  profilePictureIndex: 0
};

const freshDb = () => ({
  me: GUEST,
  interests: {
    ...createEmptyInterests(),
    hobbies: ['reading', 'art'], books: ['fiction'], music: ['lo-fi & chill'],
    communicationStyle: ['i prefer listening rather than talking'], friendQualities: ['understanding']
  },
  friends: ['p2', 'p4'],
  pending: [{ requestId: 'r1', from: 'p6' }],
  sent: []
});

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY)) || freshDb();
  } catch {
    return freshDb();
  }
};

const save = (db) => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // storage blocked: the demo still works, it just forgets on reload
  }
};

const publicPerson = ({ interests, ...rest }) => rest; // eslint-disable-line no-unused-vars
const byId = (id) => PEOPLE.find((p) => p._id === id);
const joinedAt = {}; // event code -> when this tab joined, so the latecomer can "arrive" later

const fail = (message) => {
  throw new Error(message);
};

const rank = (db, entries, weights) => {
  const excluded = new Set([...db.friends, ...db.sent, ...db.pending.map((r) => r.from)]);
  const candidates = entries.filter(({ id }) => !excluded.has(id)).map(({ id, distanceInMeters }) => ({
    ...publicPerson(byId(id)), interests: byId(id).interests, distanceInMeters
  }));
  const picked = Object.values(db.interests).flat().length;
  if (!picked) return { matches: [], meta: { totalCandidates: 0, reason: 'missing_user_interests' } };
  if (!candidates.length) return { matches: [], meta: { totalCandidates: 0, reason: 'nobody_nearby' } };

  const matches = rankNearbyUsers({ sourceInterests: db.interests, candidates, maxDistanceInMeters: 150, ...weights })
    .filter((c) => c.match.score >= 25 && c.match.totalSharedCount >= 1);
  return { matches, meta: { totalCandidates: matches.length, reason: matches.length ? 'ok' : 'no_meaningful_matches' } };
};

const eventFor = (code) => ({ code, name: localStorage.getItem(`socialish_demo_event_${code}`) || 'Saturday Meetup' });

const routes = [
  ['POST', /^\/api\/auth\/(login|signup|google)$/, (db, body) => {
    const name = body.fullName?.trim() || db.me.name;
    const handle = (body.usernameOrEmail || body.username || '').trim();
    db.me = { ...db.me, name, ...(handle && !handle.includes('@') ? { username: handle } : {}) };
    return { token: 'demo-token', user: db.me };
  }],
  ['GET', /^\/api\/auth\/me$/, (db) => ({ user: db.me })],
  ['PUT', /^\/api\/users\/me$/, (db, body) => {
    db.me = { ...db.me, ...body };
    return { user: db.me };
  }],
  ['POST', /^\/api\/auth\/(forgot|reset)-password$/, () => ({ message: 'This is a demo, so no email is sent. Any password works here.' })],

  ['GET', /^\/api\/interests\/me$/, (db) => ({ interests: db.interests })],
  ['POST', /^\/api\/interests\/save$/, (db, body) => {
    db.interests = normalizeInterests(body.interests);
    return { interests: db.interests };
  }],

  ['GET', /^\/api\/users\/friends$/, (db) => ({ friends: db.friends.map((id) => publicPerson(byId(id))) })],
  ['GET', /^\/api\/users\/search$/, (db, body, query) => {
    const q = (query.get('q') || '').toLowerCase();
    return { users: PEOPLE.filter((p) => !db.friends.includes(p._id) && `${p.name} ${p.username}`.toLowerCase().includes(q)).map(publicPerson) };
  }],
  ['GET', /^\/api\/connections\/pending$/, (db) => db.pending.map(({ requestId, from }) => ({ requestId, sender: publicPerson(byId(from)) }))],
  ['POST', /^\/api\/connections\/request$/, (db, body) => {
    if (!byId(body.receiverId)) fail('User not found.');
    db.sent = [...new Set([...db.sent, body.receiverId])];
    return { message: 'Request sent.' };
  }],
  ['POST', /^\/api\/connections\/(accept|reject)$/, (db, body, query, [, action]) => {
    const request = db.pending.find((r) => r.requestId === body.requestId) || fail('Request not found.');
    db.pending = db.pending.filter((r) => r !== request);
    if (action === 'accept') db.friends.push(request.from);
    return { message: `Request ${action}ed.` };
  }],
  ['POST', /^\/api\/connections\/remove$/, (db, body) => {
    db.friends = db.friends.filter((id) => id !== body.friendId);
    return { message: 'Friend removed.' };
  }],

  ['POST', /^\/api\/location\/broadcast$/, () => ({ success: true })],
  ['GET', /^\/api\/users\/discover-nearby$/, (db) =>
    rank(db, Object.entries(NEARBY).map(([id, distanceInMeters]) => ({ id, distanceInMeters })))],

  ['POST', /^\/api\/events$/, (db, body) => {
    const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    localStorage.setItem(`socialish_demo_event_${code}`, body.name?.trim() || 'My Gathering');
    joinedAt[code] = Date.now();
    return { event: eventFor(code) };
  }],
  ['POST', /^\/api\/events\/join$/, (db, body) => {
    const code = String(body.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) fail('Event codes are 6 letters or numbers.');
    joinedAt[code] ??= Date.now();
    return { event: eventFor(code) };
  }],
  ['POST', /^\/api\/events\/leave$/, () => ({ success: true })],
  ['GET', /^\/api\/events\/([A-Z0-9]{6})\/matches$/, (db, body, query, [, code]) => {
    const arrived = Date.now() - (joinedAt[code] ?? Date.now()) >= LATECOMER_DELAY_MS;
    const ids = arrived ? [...AT_EVENT, LATECOMER] : AT_EVENT;
    return { ...rank(db, ids.map((id) => ({ id, distanceInMeters: null })), { interestWeight: 1, proximityWeight: 0 }), event: eventFor(code) };
  }]
];

export const demoRequest = async (path, { method = 'GET', body } = {}) => {
  await new Promise((resolve) => setTimeout(resolve, 250)); // feel like a network
  const url = new URL(path, 'http://demo');
  for (const [verb, pattern, handler] of routes) {
    const params = url.pathname.match(pattern);
    if (verb !== method || !params) continue;
    const db = load();
    const result = handler(db, body ? JSON.parse(body) : {}, url.searchParams, params);
    save(db);
    return structuredClone(result);
  }
  throw new Error('This part needs the full backend, which the demo leaves out.');
};

const REPLIES = [
  'Hey! Good to hear from you 👋',
  'Haha, same here honestly.',
  'That sounds really nice. Tell me more?',
  'No rush, reply whenever you feel like it 🙂',
  'Want to grab a quiet corner at the next meetup?',
  'Okay that made me smile.'
];

// Stands in for socket.io: enough events to make chat replies and "someone just arrived" feel live.
export const createDemoSocket = () => {
  const handlers = {};
  const timers = [];
  let replyIndex = 0;
  const fire = (name, payload, delay = 0) => timers.push(setTimeout(() => handlers[name]?.forEach((fn) => fn(payload)), delay));

  return {
    on(name, fn) {
      (handlers[name] ||= new Set()).add(fn);
      if (name === 'connect') fire('connect');
    },
    off(name, fn) {
      if (fn) handlers[name]?.delete(fn);
      else delete handlers[name];
    },
    emit(name, payload = {}) {
      if (name === 'registerUser') fire('usersOnline', load().friends.map((userId) => ({ userId })));
      if (name === 'joinEvent') {
        const wait = Math.max(LATECOMER_DELAY_MS - (Date.now() - (joinedAt[payload.code] ?? Date.now())), 0);
        fire('eventUpdated', { code: payload.code }, wait + 300);
      }
      if (name === 'sendMessage') {
        const from = payload.receiver;
        fire('userTyping', { user: from, isTyping: true }, 700);
        fire('receiveMessage', {
          id: `${Date.now()}_${from}`,
          sender: from,
          receiver: payload.sender,
          text: REPLIES[replyIndex++ % REPLIES.length],
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }, 2200);
        fire('userTyping', { user: from, isTyping: false }, 2200);
      }
    },
    disconnect() {
      timers.forEach(clearTimeout);
    }
  };
};

// Visitors land already signed in as a guest, so every page works without an account.
export const ensureDemoSession = () => {
  try {
    if (!localStorage.getItem('socialish_token')) {
      localStorage.setItem('socialish_token', 'demo-token');
      localStorage.setItem('socialish_user', JSON.stringify(load().me));
    }
  } catch {
    // storage blocked: the visitor can still sign in with any details
  }
};
