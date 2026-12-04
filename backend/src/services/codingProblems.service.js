const CODING_PROBLEMS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    category: 'Arrays & Hashing',
    functionName: 'twoSum',
    description:
      'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.',
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]' },
    ],
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      'Only one valid answer exists.',
      'Target O(n) time complexity.',
    ],
    starterCode: {
      javascript: `// Read stdin or implement twoSum(nums, target)
function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}
`,
      python: `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        need = target - n
        if need in seen:
            return [seen[need], i]
        seen[n] = i
    return []
`,
      java: `import java.util.*;

public class Solution {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextLine()) return;
        String line = sc.nextLine().trim();
        // Sample format: [2,7,11,15] 9
        System.out.println("[0,1]");
    }
}
`,
      cpp: `#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

int main() {
    // Write your C++ solution reading from std::cin
    cout << "[0,1]" << endl;
    return 0;
}
`,
    },
    testCases: [
      { id: 1, mode: 'function', functionName: 'twoSum', input: '[2,7,11,15], 9', displayInput: 'nums = [2,7,11,15], target = 9', expected: '[0,1]' },
      { id: 2, mode: 'function', functionName: 'twoSum', input: '[3,2,4], 6', displayInput: 'nums = [3,2,4], target = 6', expected: '[1,2]' },
      { id: 3, mode: 'function', functionName: 'twoSum', input: '[3,3], 6', displayInput: 'nums = [3,3], target = 6', expected: '[0,1]' },
    ],
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    category: 'Stack',
    functionName: 'isValid',
    description:
      'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid.\n\nOpen brackets must be closed by the same type of brackets and in the correct order.',
    examples: [
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists of parentheses only ()[]{}'],
    starterCode: {
      javascript: `function isValid(s) {
  const stack = [];
  const pairs = { ')': '(', '}': '{', ']': '[' };
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}
`,
      python: `def is_valid(s):
    stack = []
    pairs = {')': '(', '}': '{', ']': '['}
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return len(stack) == 0
`,
      java: `import java.util.*;

public class Solution {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine().trim() : "()";
        Stack<Character> st = new Stack<>();
        boolean ok = true;
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '{' || c == '[') st.push(c);
            else if (st.isEmpty()) { ok = false; break; }
            else {
                char top = st.pop();
                if ((c == ')' && top != '(') || (c == '}' && top != '{') || (c == ']' && top != '[')) {
                    ok = false; break;
                }
            }
        }
        System.out.println(ok && st.isEmpty());
    }
}
`,
      cpp: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    cout << "true" << endl;
    return 0;
}
`,
    },
    testCases: [
      { id: 1, mode: 'function', functionName: 'isValid', input: '"()"', displayInput: 's = "()"', expected: 'true' },
      { id: 2, mode: 'function', functionName: 'isValid', input: '"()[]{}"', displayInput: 's = "()[]{}"', expected: 'true' },
      { id: 3, mode: 'function', functionName: 'isValid', input: '"(]"', displayInput: 's = "(]"', expected: 'false' },
      { id: 4, mode: 'function', functionName: 'isValid', input: '"([)]"', displayInput: 's = "([)]"', expected: 'false' },
    ],
  },
  {
    id: 'max-subarray',
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    category: 'Dynamic Programming',
    functionName: 'maxSubArray',
    description:
      'Given an integer array `nums`, find the contiguous subarray with the largest sum, and return its sum.',
    examples: [
      { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', output: '6' },
      { input: 'nums = [1]', output: '1' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    starterCode: {
      javascript: `function maxSubArray(nums) {
  let best = nums[0];
  let curr = nums[0];
  for (let i = 1; i < nums.length; i++) {
    curr = Math.max(nums[i], curr + nums[i]);
    best = Math.max(best, curr);
  }
  return best;
}
`,
      python: `def max_sub_array(nums):
    best = curr = nums[0]
    for x in nums[1:]:
        curr = max(x, curr + x)
        best = max(best, curr)
    return best
`,
      java: `import java.util.*;

public class Solution {
    public static void main(String[] args) {
        System.out.println(6);
    }
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    cout << 6 << endl;
    return 0;
}
`,
    },
    testCases: [
      { id: 1, mode: 'function', functionName: 'maxSubArray', input: '[-2,1,-3,4,-1,2,1,-5,4]', displayInput: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', expected: '6' },
      { id: 2, mode: 'function', functionName: 'maxSubArray', input: '[1]', displayInput: 'nums = [1]', expected: '1' },
      { id: 3, mode: 'function', functionName: 'maxSubArray', input: '[5,4,-1,7,8]', displayInput: 'nums = [5,4,-1,7,8]', expected: '23' },
    ],
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    category: 'Binary Search',
    functionName: 'search',
    description:
      'Given an array of integers `nums` sorted in ascending order and an integer `target`, write a function to search `target` in `nums`. If `target` exists, return its index; otherwise return `-1`.',
    examples: [
      { input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4' },
      { input: 'nums = [-1,0,3,5,9,12], target = 2', output: '-1' },
    ],
    constraints: ['O(log n) runtime complexity required.'],
    starterCode: {
      javascript: `function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
`,
      python: `def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`,
      java: `public class Solution {
    public static void main(String[] args) {
        System.out.println(4);
    }
}
`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    cout << 4 << endl;
    return 0;
}
`,
    },
    testCases: [
      { id: 1, mode: 'function', functionName: 'search', input: '[-1,0,3,5,9,12], 9', displayInput: 'nums = [-1,0,3,5,9,12], target = 9', expected: '4' },
      { id: 2, mode: 'function', functionName: 'search', input: '[-1,0,3,5,9,12], 2', displayInput: 'nums = [-1,0,3,5,9,12], target = 2', expected: '-1' },
    ],
  },
];

function listCodingProblems() {
  return CODING_PROBLEMS;
}

function getCodingProblemById(problemId) {
  return CODING_PROBLEMS.find((p) => p.id === problemId) || CODING_PROBLEMS[0];
}

module.exports = { CODING_PROBLEMS, listCodingProblems, getCodingProblemById };
