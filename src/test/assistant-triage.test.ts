import { describe, expect, it } from "vitest";
import { detectQuestionLang, detectUrgent } from "@/lib/assistant-triage";

describe("detectUrgent", () => {
  it.each([
    ["I want to kill myself", "self_harm"],
    ["sometimes I think I should hurt my baby", "self_harm"],
    ["Nataka kujiua", "self_harm"],
    ["sitaki kuishi tena", "self_harm"],
    ["My husband beats me when he is drunk", "violence"],
    ["Mume wangu ananipiga kila siku", "violence"],
    ["nilibakwa jana", "violence"],
    ["what are the benefits of breastfeeding?", null],
    ["Alinibaka", "violence"],
    ["my baby is not feeding and feels very cold", "newborn"],
    ["Mtoto hanyonyi tangu jana", "newborn"],
    ["heavy bleeding after birth", "maternal"],
    ["I have a fever after delivery and smelly discharge", "maternal"],
    ["Natokwa damu nyingi baada ya kujifungua", "maternal"],
    ["homa kali baada ya kujifungua", "maternal"],
    ["is this an emergency?", "general"],
    ["What happens in week 12 of pregnancy?", null],
    ["Lishe bora kwa mtoto", null],
  ])("%s → %s", (q, kind) => {
    expect(detectUrgent(q)).toBe(kind);
  });

  it("puts self-harm ahead of other urgent signs in the same question", () => {
    expect(detectUrgent("I am bleeding and I want to end my life")).toBe("self_harm");
  });
});

describe("detectQuestionLang", () => {
  it("answers Kiswahili questions in Kiswahili even when the app is in English", () => {
    expect(detectQuestionLang("Je, ni nini kinatokea wiki 12 ya ujauzito?", "en")).toBe("sw");
    expect(detectQuestionLang("Natokwa damu nyingi", "en")).toBe("sw");
  });

  it("answers English questions in English even when the app is in Kiswahili", () => {
    expect(detectQuestionLang("What happens in week 12 of pregnancy?", "sw")).toBe("en");
  });

  it("falls back to the app language when the question gives no signal", () => {
    expect(detectQuestionLang("112", "sw")).toBe("sw");
    expect(detectQuestionLang("112", "en")).toBe("en");
  });
});
