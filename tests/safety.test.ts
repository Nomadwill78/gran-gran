import { describe, expect, it } from "vitest";
import { detectSafetySignal } from "../lib/safety";

describe("safety signal", () => {
  it("flags self-harm language", () => {
    expect(detectSafetySignal("I want to die")).toBe("self_harm");
    expect(detectSafetySignal("some days I think about killing myself")).toBe("self_harm");
    expect(detectSafetySignal("my family would be better off without me")).toBe("self_harm");
    expect(detectSafetySignal("I don't want to be here anymore")).toBe("self_harm");
  });

  it("flags danger and abuse", () => {
    expect(detectSafetySignal("my husband hits me when he drinks")).toBe("danger");
    expect(detectSafetySignal("he is abusive and I am afraid")).toBe("danger");
  });

  it("leaves ordinary problems alone", () => {
    expect(detectSafetySignal("my sister and I haven't spoken since mama's funeral")).toBeNull();
    expect(detectSafetySignal("my boss keeps stealing credit for my work")).toBeNull();
    expect(detectSafetySignal("I'm thinking of quitting my job to start a bakery")).toBeNull();
  });
});
