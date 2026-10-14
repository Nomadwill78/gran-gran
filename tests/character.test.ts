import { describe, expect, it } from "vitest";
import { END, buildSystem } from "../lib/character";

describe("character prompt", () => {
  it("caches the long base prompt and keeps the closing marker out of the extras", () => {
    const blocks = buildSystem();
    expect(blocks).toHaveLength(1);
    expect(blocks[0].cache_control).toEqual({ type: "ephemeral" });
    expect(blocks[0].text).toContain(END);
    expect(blocks[0].text).toContain("Odessa Mae Whitfield");
  });

  it("adds a final-turn instruction when forcing a close", () => {
    const blocks = buildSystem({ forceClose: true });
    expect(blocks).toHaveLength(2);
    expect(blocks[1].text).toContain("final turn");
    expect(blocks[1].cache_control).toBeUndefined();
  });

  it("never asks to close when the person may be in danger", () => {
    const blocks = buildSystem({ forceClose: true, safetyNote: "careful" });
    const extra = blocks[1].text;
    expect(extra).toContain("careful");
    expect(extra).toContain("Do not wrap up");
    expect(extra).not.toContain("end with");
  });

  it("contains no em dashes", () => {
    for (const b of buildSystem({ forceClose: true, safetyNote: "x" })) {
      expect(b.text.includes("\u2014")).toBe(false);
    }
  });
});
