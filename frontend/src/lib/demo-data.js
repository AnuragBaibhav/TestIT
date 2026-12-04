export const DEMO_USER = {
  id: "demo-test-taker",
  name: "Demo Test Taker",
  role: "candidate",
  email: "test-taker@demo.local",
  headline: "Full-Stack Software Engineer",
  bio: "Demo preview profile. Register an account to persist your own profile and results in MongoDB.",
  skills: ["JavaScript", "Python", "React", "Node.js"],
  avatarUrl: "",
  links: {
    linkedin: "",
    github: "",
    portfolio: "",
    leetcode: "",
  },
  resume: null,
};

export const DEMO_EXAMINER = {
  id: "demo-examiner",
  name: "Demo Examiner",
  role: "recruiter",
  email: "examiner@demo.local",
  headline: "Technical Interviewer",
  bio: "Demo examiner workspace.",
  skills: ["System Design", "Algorithms"],
  avatarUrl: "",
};

export const DEMO_PROBLEMS = [
  {
    id: "two-sum",
    title: "Two Sum",
    difficulty: "Easy",
    category: "Arrays & Hashing",
    functionName: "twoSum",
    description:
      "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.",
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]" },
      { input: "nums = [3,2,4], target = 6", output: "[1,2]" },
    ],
    constraints: [
      "2 <= nums.length <= 10^4",
      "Only one valid answer exists.",
      "Target O(n) time complexity.",
    ],
    starterCode: {
      javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}\n`,
      python: `def two_sum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        need = target - n\n        if need in seen:\n            return [seen[need], i]\n        seen[n] = i\n    return []\n`,
      java: `import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        System.out.println("[0,1]");\n    }\n}\n`,
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "[0,1]" << endl;\n    return 0;\n}\n`,
    },
    testCases: [
      { id: 1, mode: "function", functionName: "twoSum", input: "[2,7,11,15], 9", displayInput: "nums = [2,7,11,15], target = 9", expected: "[0,1]" },
      { id: 2, mode: "function", functionName: "twoSum", input: "[3,2,4], 6", displayInput: "nums = [3,2,4], target = 6", expected: "[1,2]" },
      { id: 3, mode: "function", functionName: "twoSum", input: "[3,3], 6", displayInput: "nums = [3,3], target = 6", expected: "[0,1]" },
    ],
  },
  {
    id: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "Easy",
    category: "Stack",
    functionName: "isValid",
    description:
      "Given a string `s` containing just `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid.",
    examples: [
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" },
    ],
    constraints: ["1 <= s.length <= 10^4"],
    starterCode: {
      javascript: `function isValid(s) {\n  const stack = [];\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch in pairs) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else stack.push(ch);\n  }\n  return stack.length === 0;\n}\n`,
      python: `def is_valid(s):\n    stack = []\n    pairs = {')': '(', '}': '{', ']': '['}\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n        else:\n            stack.append(ch)\n    return len(stack) == 0\n`,
      java: `public class Solution {\n    public static void main(String[] args) {\n        System.out.println("true");\n    }\n}\n`,
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "true" << endl;\n    return 0;\n}\n`,
    },
    testCases: [
      { id: 1, mode: "function", functionName: "isValid", input: '"()"', displayInput: 's = "()"', expected: "true" },
      { id: 2, mode: "function", functionName: "isValid", input: '"(]"', displayInput: 's = "(]"', expected: "false" },
    ],
  },
];

export const DEMO_SESSION = {
  id: "demo-session-fullstack",
  roomCode: "demo-session-fullstack",
  title: "Demo Coding & Video Interview",
  roleTitle: "Demo Coding & Video Interview",
  status: "live",
  durationMinutes: 30,
  rounds: 3,
  questionCount: 4,
  mode: "coding",
  agent: "Technical agent",
  currentQuestion: "Solve the active coding challenge or share your screen to walk through your solution.",
  currentProblemId: "two-sum",
  questionIndex: 1,
  totalQuestions: 4,
};

export const DEMO_SUMMARY = {
  profileCompleteness: 50,
  nextInterview: {
    ...DEMO_SESSION,
    meetBucket: "live",
    attendance: "awaiting",
    scheduledAt: new Date().toISOString(),
  },
  meets: [
    {
      ...DEMO_SESSION,
      meetBucket: "live",
      attendance: "awaiting",
      scheduledAt: new Date().toISOString(),
    },
    {
      id: "demo-upcoming-system",
      sessionId: "demo-upcoming-system",
      title: "Backend Architecture Interview",
      status: "scheduled",
      meetBucket: "upcoming",
      attendance: "scheduled",
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
      durationMinutes: 45,
      mode: "Coding + Video",
    },
    {
      id: "demo-past-present",
      sessionId: "demo-past-present",
      title: "Algorithms Screening",
      status: "completed",
      meetBucket: "past",
      attendance: "present",
      scheduledAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      durationMinutes: 30,
      mode: "Coding + Video",
      score: 88,
    },
    {
      id: "demo-past-absent",
      sessionId: "demo-past-absent",
      title: "Frontend Pair Session",
      status: "completed",
      meetBucket: "past",
      attendance: "absent",
      scheduledAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      durationMinutes: 30,
      mode: "Coding + Video",
      score: null,
    },
  ],
  recentResults: [],
  sessions: [DEMO_SESSION],
};

export const DEMO_RECRUITER_DATA = {
  metrics: {
    activeInterviews: 1,
    candidatesScreened: 1,
    averageScore: 0,
    flaggedCount: 0,
  },
  scoreDistribution: [],
  recentInterviews: [
    {
      id: "demo-session-fullstack",
      sessionId: "demo-session-fullstack",
      name: "Demo Test Taker",
      role: "Demo Coding & Video Interview",
      status: "live",
      meetBucket: "live",
      attendance: "awaiting",
      scheduledAt: new Date().toISOString(),
      score: null,
    },
  ],
};

export function isDemoMode() {
  if (typeof window === "undefined") return false;
  return document.cookie.split("; ").includes("testit_demo=1");
}

export function startDemoSession(role = "candidate") {
  document.cookie = "testit_demo=1; path=/; max-age=86400";
  document.cookie = "testit_session=demo-session; path=/; max-age=86400";
  document.cookie = `testit_role=${role}; path=/; max-age=86400`;
}
