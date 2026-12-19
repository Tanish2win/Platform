declare module "player.js" {
  export type TimeUpdate = { seconds: number; duration: number };
  export class Player {
    constructor(iframe: HTMLIFrameElement);
    on(event: "ready" | "play" | "pause" | "ended" | "seeked" | "error", cb: () => void): void;
    on(event: "timeupdate", cb: (t: TimeUpdate) => void): void;
    setCurrentTime(seconds: number): void;
    getDuration(cb: (seconds: number) => void): void;
  }
  const playerjs: { Player: typeof Player };
  export default playerjs;
}
