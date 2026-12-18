/** Round-the-clock YouTube streams, played by YouTube's own player: nothing is downloaded, nothing goes through the Pi. */
export interface LiveStation {
  name: string;
  /** Changes when the channel restarts a stream: take the new one from https://www.youtube.com/@LofiGirl/streams */
  video: string;
}

export const LOFI_GIRL: LiveStation[] = [
  { name: 'Lofi hip-hop', video: 'rFZHOHl-L8A' },
  { name: 'Synthwave', video: '4xDzrJKXOOY' },
  { name: 'Lofi house', video: '3PFJ9SETS4M' },
  { name: 'Noël', video: '4t4AQ15yj1M' },
  { name: 'Deep sleep', video: 'SzXRVyrazYs' },
  { name: 'Lofi pour dormir', video: 'JD-kMIpDfnY' },
];

export const pictureOf = ({ video }: LiveStation): string => `https://i.ytimg.com/vi/${video}/hq720.jpg`;

export type LiveState = 'playing' | 'paused' | 'failed';

/** The part of the YouTube IFrame API used here. */
interface YouTubePlayer {
  loadVideoById(video: string): void;
  pauseVideo(): void;
  stopVideo(): void;
  setVolume(percent: number): void;
}
interface YouTubeApi {
  Player: new (element: HTMLElement, options: object) => YouTubePlayer;
}
declare global {
  interface Window { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void }
}

const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;

let api: Promise<YouTubeApi> | null = null;

/** Only asked for when a stream is played: the other stations never contact YouTube's player. */
function loadApi(): Promise<YouTubeApi> {
  api ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      api = null; // the next press tries again
      script.remove();
      reject(new Error('YouTube is unreachable'));
    };
    document.head.append(script);
  });
  return api;
}

export class LivePlayer {
  onState: (state: LiveState) => void = () => {};
  private player: YouTubePlayer | null = null;
  private ready = false;
  private wanted: string | null = null;
  private volume = 1;

  constructor(private readonly host: HTMLElement) {}

  /** Always joins the stream where it is now, also after a pause. */
  async play(video: string): Promise<void> {
    this.wanted = video;
    this.host.hidden = false;
    if (this.player) {
      if (this.ready) this.player.loadVideoById(video);
      return;
    }
    try {
      const { Player } = await loadApi();
      if (this.player || !this.wanted) return;
      const slot = document.createElement('div');
      this.host.replaceChildren(slot);
      this.player = new Player(slot, {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: () => {
            this.ready = true;
            this.setVolume(this.volume);
            if (this.wanted) this.player!.loadVideoById(this.wanted);
          },
          onStateChange: ({ data }: { data: number }) => {
            if (!this.wanted) return;
            if (data === PLAYING) this.onState('playing');
            else if (data === PAUSED) this.onState('paused');
            else if (data === ENDED) this.onState('failed');
          },
          onError: ({ data }: { data: number }) => {
            console.error('YouTube refused the stream', this.wanted, data);
            if (this.wanted) this.onState('failed');
          },
        },
      });
    } catch (err) {
      console.error('No live stream', err);
      if (this.wanted) this.onState('failed');
    }
  }

  pause(): void {
    if (this.ready) this.player!.pauseVideo();
    else this.wanted = null;
  }

  /** Another station took over. */
  stop(): void {
    this.wanted = null;
    this.host.hidden = true;
    if (this.ready) this.player!.stopVideo();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.ready) this.player!.setVolume(Math.round(volume * 100));
  }
}
