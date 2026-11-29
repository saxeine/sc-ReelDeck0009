import { describe, expect, it } from "vitest";
import { parseChoreographyShow } from "../src/components/ledStudio/engine/showFile";

const SCHEMA = "gridline.choreography/v2";
const show = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ schema: SCHEMA, bpm: 120, timeScale: 1, loop: true, cues: [{ assetUrls: [] }], ...overrides });

describe("choreography show import", () => {
  it("explains malformed JSON instead of leaking a SyntaxError", () => {
    expect(() => parseChoreographyShow("{not json")).toThrow(/not valid JSON/);
    expect(() => parseChoreographyShow("null")).toThrow(/Invalid show file structure/);
    expect(() => parseChoreographyShow("[]")).toThrow(/Invalid show file structure/);
    expect(() => parseChoreographyShow('{"schema":"other","cues":[{"assetUrls":[]}]}')).toThrow(
      /Unsupported choreography schema: other/,
    );
  });

  it("rejects shows with no cues or an unreasonable number of them", () => {
    expect(() => parseChoreographyShow(show({ cues: [] }))).toThrow(/no cues/);
    const many = Array.from({ length: 201 }, () => ({ assetUrls: [] }));
    expect(() => parseChoreographyShow(show({ cues: many }))).toThrow(/limit is 200/);
  });

  it("drops asset URLs with an unsafe or non-image scheme", () => {
    const parsed = parseChoreographyShow(
      show({
        cues: [
          {
            assetUrls: [
              "javascript:alert(1)",
              "data:text/html,<script>alert(1)</script>",
              "file:///etc/passwd",
              "data:image/png;base64,AAAA",
              "https://example.com/ad.jpg",
              "blob:https://app/1234",
              "/local/ad.jpg",
            ],
          },
        ],
      }),
    );
    expect(parsed.cues[0].assetUrls).toEqual([
      "data:image/png;base64,AAAA",
      "https://example.com/ad.jpg",
      "blob:https://app/1234",
      "/local/ad.jpg",
    ]);
  });

  it("replaces non-finite numbers and unknown behaviours with safe defaults", () => {
    const parsed = parseChoreographyShow(
      JSON.stringify({
        schema: SCHEMA,
        bpm: Number.POSITIVE_INFINITY,
        timeScale: 99,
        loop: "yes",
        cues: [
          {
            assetUrls: ["data:image/png;base64,AAAA"],
            motion: "teleport",
            formation: "pyramid",
            transition: "explode",
            direction: 7,
            durationBeats: Number.NaN,
            speed: -4,
            intensity: 12,
            transitionMs: Number.POSITIVE_INFINITY,
            accent: "chartreuse",
            castSlots: [1, Number.NaN, 99],
          },
        ],
      }),
    );
    expect(parsed.bpm).toBe(120);
    expect(parsed.timeScale).toBe(1.5);
    expect(parsed.loop).toBe(true);
    expect(parsed.cues[0]).toMatchObject({
      motion: "orbit",
      formation: "troupe",
      transition: "glide",
      direction: 1,
      durationBeats: 8,
      speed: 0.1,
      intensity: 1,
      transitionMs: 1200,
      accent: "#22d3ee",
    });
    expect(parsed.cues[0].castSlots.every((slot) => Number.isFinite(slot))).toBe(true);
  });

  it("rejects cues that are not objects", () => {
    expect(() => parseChoreographyShow(show({ cues: [42] }))).toThrow(/Cue 1 is not an object/);
  });
});
