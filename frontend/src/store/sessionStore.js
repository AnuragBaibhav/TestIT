import { create } from "zustand";

export const useSessionStore = create((set) => ({
  sessionId: null,
  roleTitle: null,
  durationMinutes: 30,
  elapsedSeconds: 0,
  currentRound: null,
  questionIndex: 1,
  totalQuestions: 8,
  mode: "coding",
  micState: "idle",
  aiSpeaking: false,
  captionsEnabled: true,
  currentQuestion: null,
  partialTranscript: "",
  transcript: [],
  integrity: { tabSwitches: 0, blurEvents: 0, pasteEvents: 0 },
  testResults: [],
  codeOutput: null,
  tickTimer: () =>
    set((state) => ({
      elapsedSeconds:
        state.durationMinutes > 0
          ? Math.min(state.elapsedSeconds + 1, state.durationMinutes * 60)
          : state.elapsedSeconds + 1,
    })),
  setCurrentQuestion: (currentQuestion) => set({ currentQuestion }),
  setAiSpeaking: (aiSpeaking) => set({ aiSpeaking }),
  setMicState: (micState) => set({ micState }),
  setMode: (mode) => set({ mode }),
  addTranscriptEntry: (entry) =>
    set((state) => {
      if (entry?.id && state.transcript.some((t) => t.id === entry.id)) {
        return state;
      }
      return { transcript: [...state.transcript, entry] };
    }),
  incrementIntegrity: (key) =>
    set((state) => ({
      integrity: {
        ...state.integrity,
        [key]: (state.integrity[key] || 0) + 1,
      },
    })),
  setTestResults: (testResults) => set({ testResults }),
  setCodeOutput: (codeOutput) => set({ codeOutput }),
}));
