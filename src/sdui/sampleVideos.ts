// No real CDN/DRM video for this portfolio piece — every title in the fixture
// and BFF points at one of these open, publicly hosted sample streams.
// (The classic gtv-videos-bucket Big Buck Bunny sample is 403ing these days —
// Apple's own adaptive-bitrate HLS test stream is still maintained and is a
// better fit for a TV app demo anyway.)
export const SAMPLE_VIDEOS: Record<string, string> = {
  "bipbop-adv":
    "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
};

export const DEFAULT_VIDEO_ID = "bipbop-adv";

export function resolveVideoUrl(videoId?: string): string {
  return SAMPLE_VIDEOS[videoId ?? DEFAULT_VIDEO_ID] ?? SAMPLE_VIDEOS[DEFAULT_VIDEO_ID];
}
