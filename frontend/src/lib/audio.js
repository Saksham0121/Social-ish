// Audio streams from jsDelivr (a free CDN serving files from the public GitHub repo) so the site
// itself stays small. Pinned to the commit that added /audio, so the URLs never change underneath us.
const AUDIO_COMMIT = 'a8f6e398a15c9cfb8394064f817255d6413fb59d';

export const audioUrl = (name) => `https://cdn.jsdelivr.net/gh/Saksham0121/Social-ish@${AUDIO_COMMIT}/audio/${name}.m4a`;
