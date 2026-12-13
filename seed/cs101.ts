// Hand-written CS101 seed questions (C++ with simplecpp, no graphics).
// Fallback for when generation fails or the bank is empty. `pnpm seed` self-checks every one.
//
// Topic shares are PLACEHOLDER estimates until `pnpm bank:generate` is run on the real
// CS101 slides and past papers; that run replaces them with the measured exam map.

export type SeedTopic = { key: string; name: string; taught: number; tested: number; summary: string };
export type SeedQuestion = {
  id: string;
  topic: string;
  type: "write_function" | "find_bug" | "predict_output";
  difficulty: "easy" | "exam" | "hard";
  title: string;
  prompt: string;
  starter: string;
  reference: string;
  tests: [stdin: string, expected: string][];
  expected?: string;
};

export const COURSE = { id: "cs101", name: "IITB CS101: Computer Programming" };

export const TOPICS: SeedTopic[] = [
  {
    key: "basics",
    name: "Variables & I/O",
    taught: 0.1,
    tested: 0.06,
    summary:
      "Programs start with #include <simplecpp> and main_program { ... }. Variables have types (int, double, char, bool); cin >> reads whitespace-separated values and cout << prints. Integer division truncates (7/2 is 3) and % gives the remainder; mixing in a double gives real division.",
  },
  {
    key: "cond",
    name: "Conditionals",
    taught: 0.08,
    tested: 0.08,
    summary:
      "if / else if / else chains choose one branch. Conditions combine with && (and), || (or) and ! (not), and && / || short-circuit. Order the branches from most specific to least specific.",
  },
  {
    key: "loops",
    name: "Loops & repeat",
    taught: 0.14,
    tested: 0.18,
    summary:
      "simplecpp's repeat(n) { ... } runs a block n times. while (cond) and for (init; cond; update) give full control. Typical patterns: accumulate a sum, count matches, peel digits with n % 10 and n / 10. Watch loop bounds (< vs <=) to avoid off-by-one errors.",
  },
  {
    key: "functions",
    name: "Functions",
    taught: 0.1,
    tested: 0.12,
    summary:
      "A function has a return type, a name and parameters, and is called with arguments. Parameters are passed by value (a copy) unless declared as references (int &x). Break a problem into small functions; return early when the answer is known. Use long long when results can exceed about 2 billion.",
  },
  {
    key: "recursion",
    name: "Recursion",
    taught: 0.1,
    tested: 0.14,
    summary:
      "A recursive function calls itself on a smaller problem and must have a base case that stops the recursion. Think of the recursive call as already working (the 'recursion fairy'). Naive recursion can repeat work exponentially; remember results (memoisation) or iterate instead.",
  },
  {
    key: "arrays",
    name: "Arrays",
    taught: 0.14,
    tested: 0.18,
    summary:
      "int a[n] stores n values indexed 0 to n-1; reading past the end is undefined behaviour. Arrays are processed with loops: find max/min, prefix sums, reverse with two indices i and n-1-i meeting in the middle. Arrays are passed to functions by reference (as a pointer).",
  },
  {
    key: "strings",
    name: "Strings & chars",
    taught: 0.08,
    tested: 0.08,
    summary:
      "char holds one character; characters are small integers, so 'a' + 1 is 'b'. std::string has length(), indexing s[i], and getline(cin, s) to read a whole line. Compare case-insensitively with tolower.",
  },
  {
    key: "pointers",
    name: "Pointers & memory",
    taught: 0.1,
    tested: 0.06,
    summary:
      "&x is the address of x, a pointer p stores an address, and *p reads or writes the value it points to. Passing a pointer lets a function change the caller's variable. new allocates memory on the heap at run time and delete[] frees an array allocated with new[].",
  },
  {
    key: "structs",
    name: "Structs & classes",
    taught: 0.08,
    tested: 0.04,
    summary:
      "struct groups related values into one type, e.g. struct Point { double x, y; };. Access members with p.x, or p->x through a pointer. Member functions and constructors make a struct behave like a class.",
  },
  {
    key: "sorting",
    name: "Sorting & searching",
    taught: 0.08,
    tested: 0.06,
    summary:
      "Linear search checks every element; binary search on a sorted array halves the range each step (lo, hi, mid) and takes O(log n). Bubble/selection sort are O(n^2); merge sort splits, sorts halves recursively and merges in O(n log n).",
  },
];

const H = "#include <simplecpp>\n";

export const QUESTIONS: SeedQuestion[] = [
  // ---------- Loops ----------
  {
    id: "cs101-digit-sum",
    topic: "loops",
    type: "write_function",
    difficulty: "easy",
    title: "Sum of digits",
    prompt: `Write \`digitSum(n)\` that returns the sum of the decimal digits of \`n\`.

**Input:** one integer \`n\` (0 ≤ n ≤ 10^9).
**Output:** the sum of its digits.

**Example:** input \`1234\` → output \`10\``,
    starter: `${H}
int digitSum(int n) {
  // your code here
  return 0;
}

main_program {
  int n;
  cin >> n;
  cout << digitSum(n) << endl;
}
`,
    reference: `${H}
int digitSum(int n) {
  int s = 0;
  while (n > 0) { s += n % 10; n /= 10; }
  return s;
}

main_program {
  int n;
  cin >> n;
  cout << digitSum(n) << endl;
}
`,
    tests: [
      ["1234", "10"],
      ["0", "0"],
      ["9", "9"],
      ["1000000000", "1"],
      ["999999999", "81"],
    ],
  },
  {
    id: "cs101-count-primes-bug",
    topic: "loops",
    type: "find_bug",
    difficulty: "exam",
    title: "Count the primes",
    prompt: `This program should print how many primes are **at most** \`n\`, but it gives wrong answers. Find and fix the bug.

**Input:** one integer \`n\` (1 ≤ n ≤ 10000).
**Output:** the number of primes p with p ≤ n.

**Example:** input \`10\` → output \`4\` (2, 3, 5, 7)`,
    starter: `${H}
bool isPrime(int x) {
  if (x < 2) return false;
  for (int d = 2; d * d <= x; d++) {
    if (x % d == 0) return false;
  }
  return true;
}

main_program {
  int n;
  cin >> n;
  int count = 0;
  for (int i = 2; i < n; i++) {
    if (isPrime(i)) count++;
  }
  cout << count << endl;
}
`,
    reference: `${H}
bool isPrime(int x) {
  if (x < 2) return false;
  for (int d = 2; d * d <= x; d++) {
    if (x % d == 0) return false;
  }
  return true;
}

main_program {
  int n;
  cin >> n;
  int count = 0;
  for (int i = 2; i <= n; i++) {
    if (isPrime(i)) count++;
  }
  cout << count << endl;
}
`,
    tests: [
      ["10", "4"],
      ["2", "1"],
      ["1", "0"],
      ["13", "6"],
      ["100", "25"],
      ["97", "25"],
    ],
  },
  {
    id: "cs101-repeat-doubling",
    topic: "loops",
    type: "predict_output",
    difficulty: "easy",
    title: "repeat and a counter",
    prompt: `What does this program print?

\`\`\`cpp
#include <simplecpp>
main_program {
  int x = 1;
  repeat(4) {
    x = x * 2 + 1;
  }
  cout << x << endl;
}
\`\`\``,
    starter: "",
    reference: `${H}main_program {
  int x = 1;
  repeat(4) {
    x = x * 2 + 1;
  }
  cout << x << endl;
}
`,
    tests: [],
    expected: "31",
  },
  {
    id: "cs101-collatz",
    topic: "loops",
    type: "write_function",
    difficulty: "hard",
    title: "Collatz steps",
    prompt: `Starting from \`n\`, repeatedly replace n by n/2 if n is even, or by 3n+1 if n is odd, until n becomes 1.
Print how many steps that takes.

**Input:** one integer \`n\` (1 ≤ n ≤ 10^6).
**Output:** the number of steps to reach 1.

**Example:** input \`6\` → output \`8\` (6, 3, 10, 5, 16, 8, 4, 2, 1)

Careful: intermediate values can exceed the range of \`int\`.`,
    starter: `${H}
int collatzSteps(long long n) {
  // your code here
  return 0;
}

main_program {
  long long n;
  cin >> n;
  cout << collatzSteps(n) << endl;
}
`,
    reference: `${H}
int collatzSteps(long long n) {
  int steps = 0;
  while (n != 1) {
    n = (n % 2 == 0) ? n / 2 : 3 * n + 1;
    steps++;
  }
  return steps;
}

main_program {
  long long n;
  cin >> n;
  cout << collatzSteps(n) << endl;
}
`,
    tests: [
      ["1", "0"],
      ["2", "1"],
      ["6", "8"],
      ["7", "16"],
      ["27", "111"],
      ["837799", "524"],
    ],
  },

  // ---------- Arrays ----------
  {
    id: "cs101-array-max",
    topic: "arrays",
    type: "write_function",
    difficulty: "easy",
    title: "Largest element",
    prompt: `Read \`n\` integers into an array and print the largest one.

**Input:** \`n\` (1 ≤ n ≤ 1000), then \`n\` integers.
**Output:** the maximum.

**Example:** input \`5\` / \`3 9 2 7 4\` → output \`9\``,
    starter: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  // print the largest element
}
`,
    reference: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  int best = a[0];
  for (int i = 1; i < n; i++) if (a[i] > best) best = a[i];
  cout << best << endl;
}
`,
    tests: [
      ["5\n3 9 2 7 4", "9"],
      ["1\n-5", "-5"],
      ["3\n-1 -2 -3", "-1"],
      ["4\n7 7 7 7", "7"],
      ["6\n0 -100 100 50 -50 99", "100"],
    ],
  },
  {
    id: "cs101-second-largest",
    topic: "arrays",
    type: "write_function",
    difficulty: "exam",
    title: "Second largest distinct",
    prompt: `Print the second largest **distinct** value in the array, or \`NONE\` if there isn't one.

**Input:** \`n\` (1 ≤ n ≤ 1000), then \`n\` integers.
**Output:** the second largest distinct value, or \`NONE\`.

**Example:** input \`5\` / \`3 9 2 7 4\` → output \`7\`
**Example:** input \`4\` / \`5 5 5 5\` → output \`NONE\``,
    starter: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  // your code here
}
`,
    reference: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  int best = a[0];
  for (int i = 1; i < n; i++) if (a[i] > best) best = a[i];
  bool found = false;
  int second = 0;
  for (int i = 0; i < n; i++) {
    if (a[i] < best && (!found || a[i] > second)) { second = a[i]; found = true; }
  }
  if (found) cout << second << endl;
  else cout << "NONE" << endl;
}
`,
    tests: [
      ["5\n3 9 2 7 4", "7"],
      ["4\n5 5 5 5", "NONE"],
      ["2\n1 2", "1"],
      ["1\n42", "NONE"],
      ["6\n10 10 9 9 8 10", "9"],
      ["5\n-3 -1 -1 -2 -3", "-2"],
    ],
  },
  {
    id: "cs101-reverse-bug",
    topic: "arrays",
    type: "find_bug",
    difficulty: "exam",
    title: "Reverse in place",
    prompt: `This program should reverse an array in place and print it, but the output comes out unchanged. Fix it.

**Input:** \`n\` (1 ≤ n ≤ 1000), then \`n\` integers.
**Output:** the reversed array, space separated.

**Example:** input \`5\` / \`1 2 3 4 5\` → output \`5 4 3 2 1\``,
    starter: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  for (int i = 0; i < n; i++) {
    int t = a[i];
    a[i] = a[n - 1 - i];
    a[n - 1 - i] = t;
  }
  for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? " " : "\\n");
}
`,
    reference: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  for (int i = 0; i < n / 2; i++) {
    int t = a[i];
    a[i] = a[n - 1 - i];
    a[n - 1 - i] = t;
  }
  for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? " " : "\\n");
}
`,
    tests: [
      ["5\n1 2 3 4 5", "5 4 3 2 1"],
      ["1\n7", "7"],
      ["2\n1 2", "2 1"],
      ["4\n4 3 2 1", "1 2 3 4"],
      ["6\n10 20 30 40 50 60", "60 50 40 30 20 10"],
    ],
  },
  {
    id: "cs101-prefix-predict",
    topic: "arrays",
    type: "predict_output",
    difficulty: "exam",
    title: "Running total",
    prompt: `What does this program print?

\`\`\`cpp
#include <simplecpp>
main_program {
  int a[5] = {1, 2, 3, 4, 5};
  for (int i = 1; i < 5; i++) {
    a[i] = a[i] + a[i-1];
  }
  cout << a[4] << " " << a[2] << endl;
}
\`\`\``,
    starter: "",
    reference: `${H}main_program {
  int a[5] = {1, 2, 3, 4, 5};
  for (int i = 1; i < 5; i++) {
    a[i] = a[i] + a[i-1];
  }
  cout << a[4] << " " << a[2] << endl;
}
`,
    tests: [],
    expected: "15 6",
  },

  // ---------- Recursion ----------
  {
    id: "cs101-power",
    topic: "recursion",
    type: "write_function",
    difficulty: "easy",
    title: "Power, recursively",
    prompt: `Write a **recursive** function \`power(a, b)\` that returns a^b. Take a^0 = 1 (including 0^0).

**Input:** two integers \`a b\` (|a| ≤ 10, 0 ≤ b ≤ 1000, and |a^b| fits in a long long).
**Output:** a^b.

**Example:** input \`2 10\` → output \`1024\``,
    starter: `${H}
long long power(long long a, int b) {
  // your code here
  return 0;
}

main_program {
  long long a;
  int b;
  cin >> a >> b;
  cout << power(a, b) << endl;
}
`,
    reference: `${H}
long long power(long long a, int b) {
  if (b == 0) return 1;
  long long half = power(a, b / 2);
  return (b % 2 == 0) ? half * half : half * half * a;
}

main_program {
  long long a;
  int b;
  cin >> a >> b;
  cout << power(a, b) << endl;
}
`,
    tests: [
      ["2 10", "1024"],
      ["5 0", "1"],
      ["0 0", "1"],
      ["-3 3", "-27"],
      ["1 1000", "1"],
      ["3 20", "3486784401"],
    ],
  },
  {
    id: "cs101-stairs",
    topic: "recursion",
    type: "write_function",
    difficulty: "exam",
    title: "Climbing stairs",
    prompt: `You climb a staircase of \`n\` steps, taking 1 or 2 steps at a time. In how many different ways can you reach the top? (For n = 0 there is exactly 1 way: do nothing.)

**Input:** one integer \`n\` (0 ≤ n ≤ 40).
**Output:** the number of ways.

**Example:** input \`5\` → output \`8\`

Hint: plain recursion repeats a lot of work for n = 40. Remember answers you've already computed.`,
    starter: `${H}
long long ways(int n) {
  // your code here
  return 0;
}

main_program {
  int n;
  cin >> n;
  cout << ways(n) << endl;
}
`,
    reference: `${H}
long long memo[41];

long long ways(int n) {
  if (n <= 1) return 1;
  if (memo[n] != 0) return memo[n];
  return memo[n] = ways(n - 1) + ways(n - 2);
}

main_program {
  int n;
  cin >> n;
  cout << ways(n) << endl;
}
`,
    tests: [
      ["0", "1"],
      ["1", "1"],
      ["2", "2"],
      ["5", "8"],
      ["10", "89"],
      ["40", "165580141"],
    ],
  },
  {
    id: "cs101-recursion-predict",
    topic: "recursion",
    type: "predict_output",
    difficulty: "hard",
    title: "Trace the recursion",
    prompt: `What does this program print?

\`\`\`cpp
#include <simplecpp>
int f(int n) {
  if (n <= 1) return n;
  return f(n - 1) + 2 * f(n - 2);
}
main_program {
  cout << f(5) << endl;
}
\`\`\``,
    starter: "",
    reference: `${H}int f(int n) {
  if (n <= 1) return n;
  return f(n - 1) + 2 * f(n - 2);
}
main_program {
  cout << f(5) << endl;
}
`,
    tests: [],
    expected: "11",
  },
  {
    id: "cs101-count-digits-bug",
    topic: "recursion",
    type: "find_bug",
    difficulty: "exam",
    title: "Count digits recursively",
    prompt: `\`countDigits(n)\` should return how many decimal digits \`n\` has, but every answer is off. Fix the bug.

**Input:** one integer \`n\` (0 ≤ n ≤ 2·10^9).
**Output:** the number of digits.

**Example:** input \`12345\` → output \`5\``,
    starter: `${H}
int countDigits(long long n) {
  if (n < 10) return 0;
  return 1 + countDigits(n / 10);
}

main_program {
  long long n;
  cin >> n;
  cout << countDigits(n) << endl;
}
`,
    reference: `${H}
int countDigits(long long n) {
  if (n < 10) return 1;
  return 1 + countDigits(n / 10);
}

main_program {
  long long n;
  cin >> n;
  cout << countDigits(n) << endl;
}
`,
    tests: [
      ["5", "1"],
      ["0", "1"],
      ["12345", "5"],
      ["10", "2"],
      ["1000000000", "10"],
    ],
  },

  // ---------- Functions ----------
  {
    id: "cs101-leap-year",
    topic: "functions",
    type: "write_function",
    difficulty: "easy",
    title: "Leap year",
    prompt: `Write \`isLeap(y)\`. A year is a leap year if it is divisible by 4, except years divisible by 100, which are leap years only if also divisible by 400.

**Input:** one year \`y\` (1 ≤ y ≤ 10000).
**Output:** \`YES\` or \`NO\`.

**Example:** input \`1900\` → output \`NO\``,
    starter: `${H}
bool isLeap(int y) {
  // your code here
  return false;
}

main_program {
  int y;
  cin >> y;
  cout << (isLeap(y) ? "YES" : "NO") << endl;
}
`,
    reference: `${H}
bool isLeap(int y) {
  if (y % 400 == 0) return true;
  if (y % 100 == 0) return false;
  return y % 4 == 0;
}

main_program {
  int y;
  cin >> y;
  cout << (isLeap(y) ? "YES" : "NO") << endl;
}
`,
    tests: [
      ["2024", "YES"],
      ["1900", "NO"],
      ["2000", "YES"],
      ["2023", "NO"],
      ["1", "NO"],
      ["2400", "YES"],
    ],
  },
  {
    id: "cs101-gcd-lcm",
    topic: "functions",
    type: "write_function",
    difficulty: "exam",
    title: "GCD and LCM",
    prompt: `Write \`gcd(a, b)\` (Euclid's algorithm) and use it to print the GCD and LCM of two numbers.

**Input:** two integers \`a b\` (1 ≤ a, b ≤ 10^6).
**Output:** \`gcd lcm\` on one line.

**Example:** input \`12 18\` → output \`6 36\`

The LCM can be larger than an \`int\` can hold.`,
    starter: `${H}
long long gcd(long long a, long long b) {
  // your code here
  return 1;
}

main_program {
  long long a, b;
  cin >> a >> b;
  // print gcd and lcm
}
`,
    reference: `${H}
long long gcd(long long a, long long b) {
  while (b != 0) { long long t = a % b; a = b; b = t; }
  return a;
}

main_program {
  long long a, b;
  cin >> a >> b;
  long long g = gcd(a, b);
  cout << g << " " << a / g * b << endl;
}
`,
    tests: [
      ["12 18", "6 36"],
      ["7 13", "1 91"],
      ["5 5", "5 5"],
      ["1 1000000", "1 1000000"],
      ["1000000 999999", "1 999999000000"],
    ],
  },
  {
    id: "cs101-average-bug",
    topic: "functions",
    type: "find_bug",
    difficulty: "easy",
    title: "Average of three",
    prompt: `This program should print the average of three integers to 2 decimal places, but it is often wrong. Fix it.

**Input:** three integers.
**Output:** their average with exactly 2 digits after the decimal point.

**Example:** input \`1 2 2\` → output \`1.67\``,
    starter: `${H}#include <iomanip>

double average(int a, int b, int c) {
  double avg = (a + b + c) / 3;
  return avg;
}

main_program {
  int a, b, c;
  cin >> a >> b >> c;
  cout << fixed << setprecision(2) << average(a, b, c) << endl;
}
`,
    reference: `${H}#include <iomanip>

double average(int a, int b, int c) {
  double avg = (a + b + c) / 3.0;
  return avg;
}

main_program {
  int a, b, c;
  cin >> a >> b >> c;
  cout << fixed << setprecision(2) << average(a, b, c) << endl;
}
`,
    tests: [
      ["1 2 3", "2.00"],
      ["1 2 2", "1.67"],
      ["0 0 0", "0.00"],
      ["-1 -2 -2", "-1.67"],
      ["100 100 101", "100.33"],
    ],
  },

  // ---------- Conditionals ----------
  {
    id: "cs101-grade",
    topic: "cond",
    type: "write_function",
    difficulty: "easy",
    title: "Letter grade",
    prompt: `Convert marks to an IITB-style letter grade:
90+ → \`AA\`, 80+ → \`AB\`, 70+ → \`BB\`, 60+ → \`BC\`, 50+ → \`CC\`, 40+ → \`DD\`, below 40 → \`FR\`.

**Input:** one integer \`m\` (0 ≤ m ≤ 100).
**Output:** the grade.

**Example:** input \`89\` → output \`AB\``,
    starter: `${H}
main_program {
  int m;
  cin >> m;
  // print the grade
}
`,
    reference: `${H}
main_program {
  int m;
  cin >> m;
  if (m >= 90) cout << "AA";
  else if (m >= 80) cout << "AB";
  else if (m >= 70) cout << "BB";
  else if (m >= 60) cout << "BC";
  else if (m >= 50) cout << "CC";
  else if (m >= 40) cout << "DD";
  else cout << "FR";
  cout << endl;
}
`,
    tests: [
      ["95", "AA"],
      ["90", "AA"],
      ["89", "AB"],
      ["70", "BB"],
      ["40", "DD"],
      ["0", "FR"],
      ["39", "FR"],
    ],
  },
  {
    id: "cs101-cond-predict",
    topic: "cond",
    type: "predict_output",
    difficulty: "easy",
    title: "Which branch?",
    prompt: `What does this program print?

\`\`\`cpp
#include <simplecpp>
main_program {
  int a = 7, b = 3;
  if (a % b == 1 && a / b == 2) cout << "first" << endl;
  else if (a > b) cout << "second" << endl;
  else cout << "third" << endl;
}
\`\`\``,
    starter: "",
    reference: `${H}main_program {
  int a = 7, b = 3;
  if (a % b == 1 && a / b == 2) cout << "first" << endl;
  else if (a > b) cout << "second" << endl;
  else cout << "third" << endl;
}
`,
    tests: [],
    expected: "first",
  },

  // ---------- Variables & I/O ----------
  {
    id: "cs101-hms",
    topic: "basics",
    type: "write_function",
    difficulty: "easy",
    title: "Seconds to h m s",
    prompt: `Convert a number of seconds into hours, minutes and seconds.

**Input:** one integer \`s\` (0 ≤ s < 10^6).
**Output:** \`H M S\` on one line.

**Example:** input \`3661\` → output \`1 1 1\``,
    starter: `${H}
main_program {
  int s;
  cin >> s;
  // print hours, minutes, seconds
}
`,
    reference: `${H}
main_program {
  int s;
  cin >> s;
  cout << s / 3600 << " " << (s % 3600) / 60 << " " << s % 60 << endl;
}
`,
    tests: [
      ["3661", "1 1 1"],
      ["0", "0 0 0"],
      ["59", "0 0 59"],
      ["3600", "1 0 0"],
      ["999999", "277 46 39"],
    ],
  },
  {
    id: "cs101-division-predict",
    topic: "basics",
    type: "predict_output",
    difficulty: "easy",
    title: "Integer division",
    prompt: `What does this program print?

\`\`\`cpp
#include <simplecpp>
main_program {
  int a = 7, b = 2;
  double c = a / b;
  cout << c << " " << a % b << " " << 7.0 / 2 << endl;
}
\`\`\``,
    starter: "",
    reference: `${H}main_program {
  int a = 7, b = 2;
  double c = a / b;
  cout << c << " " << a % b << " " << 7.0 / 2 << endl;
}
`,
    tests: [],
    expected: "3 1 3.5",
  },

  // ---------- Strings ----------
  {
    id: "cs101-palindrome",
    topic: "strings",
    type: "write_function",
    difficulty: "exam",
    title: "Palindrome check",
    prompt: `A palindrome reads the same forwards and backwards. Print \`YES\` if the word is a palindrome, else \`NO\`.

**Input:** one word of lowercase letters (length 1 to 100).
**Output:** \`YES\` or \`NO\`.

**Example:** input \`racecar\` → output \`YES\``,
    starter: `${H}#include <string>

bool isPalindrome(string s) {
  // your code here
  return false;
}

main_program {
  string s;
  cin >> s;
  cout << (isPalindrome(s) ? "YES" : "NO") << endl;
}
`,
    reference: `${H}#include <string>

bool isPalindrome(string s) {
  int i = 0, j = s.length() - 1;
  while (i < j) {
    if (s[i] != s[j]) return false;
    i++; j--;
  }
  return true;
}

main_program {
  string s;
  cin >> s;
  cout << (isPalindrome(s) ? "YES" : "NO") << endl;
}
`,
    tests: [
      ["racecar", "YES"],
      ["ab", "NO"],
      ["a", "YES"],
      ["abba", "YES"],
      ["aa", "YES"],
      ["abca", "NO"],
    ],
  },
  {
    id: "cs101-vowels-bug",
    topic: "strings",
    type: "find_bug",
    difficulty: "exam",
    title: "Count vowels",
    prompt: `This program should count the vowels (a, e, i, o, u, in **either case**) in a line of text, but some answers are too small. Fix it.

**Input:** one line of text (up to 200 characters, may contain spaces).
**Output:** the number of vowels.

**Example:** input \`AEIOU\` → output \`5\``,
    starter: `${H}#include <string>

main_program {
  string s;
  getline(cin, s);
  int count = 0;
  for (int i = 0; i < (int)s.length(); i++) {
    char c = s[i];
    if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') count++;
  }
  cout << count << endl;
}
`,
    reference: `${H}#include <string>
#include <cctype>

main_program {
  string s;
  getline(cin, s);
  int count = 0;
  for (int i = 0; i < (int)s.length(); i++) {
    char c = tolower(s[i]);
    if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') count++;
  }
  cout << count << endl;
}
`,
    tests: [
      ["hello world", "3"],
      ["AEIOU", "5"],
      ["xyz", "0"],
      ["Programming In C++", "4"],
      ["Umbrella AND Ice", "6"],
    ],
  },

  // ---------- Pointers ----------
  {
    id: "cs101-pointer-predict",
    topic: "pointers",
    type: "predict_output",
    difficulty: "exam",
    title: "Pointers vs copies",
    prompt: `What does this program print?

\`\`\`cpp
#include <simplecpp>
void f(int *p, int q) {
  *p = *p + 10;
  q = q + 10;
}
main_program {
  int a = 1, b = 2;
  f(&a, b);
  int *r = &b;
  *r = *r * 3;
  cout << a << " " << b << endl;
}
\`\`\``,
    starter: "",
    reference: `${H}void f(int *p, int q) {
  *p = *p + 10;
  q = q + 10;
}
main_program {
  int a = 1, b = 2;
  f(&a, b);
  int *r = &b;
  *r = *r * 3;
  cout << a << " " << b << endl;
}
`,
    tests: [],
    expected: "11 6",
  },
  {
    id: "cs101-running-max",
    topic: "pointers",
    type: "write_function",
    difficulty: "hard",
    title: "Running maximum on the heap",
    prompt: `Read \`n\` integers into an array you allocate with \`new\`, then print the running maximum: the i-th number printed is the largest of the first i inputs. Free the array with \`delete[]\`.

**Input:** \`n\` (1 ≤ n ≤ 10^5), then \`n\` integers.
**Output:** \`n\` numbers, space separated.

**Example:** input \`5\` / \`1 3 2 5 4\` → output \`1 3 3 5 5\``,
    starter: `${H}
main_program {
  int n;
  cin >> n;
  int *a = new int[n];
  // read, compute and print the running maximum
  delete[] a;
}
`,
    reference: `${H}
main_program {
  int n;
  cin >> n;
  int *a = new int[n];
  for (int i = 0; i < n; i++) cin >> a[i];
  for (int i = 1; i < n; i++) if (a[i - 1] > a[i]) a[i] = a[i - 1];
  for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? " " : "\\n");
  delete[] a;
}
`,
    tests: [
      ["5\n1 3 2 5 4", "1 3 3 5 5"],
      ["1\n-7", "-7"],
      ["3\n3 2 1", "3 3 3"],
      ["4\n-1 -2 0 -3", "-1 -1 0 0"],
      ["6\n5 5 6 1 7 7", "5 5 6 6 7 7"],
    ],
  },

  // ---------- Structs ----------
  {
    id: "cs101-closest-point",
    topic: "structs",
    type: "write_function",
    difficulty: "exam",
    title: "Closest point",
    prompt: `Using \`struct Point { int x, y; };\`, read \`n\` points and print the (1-based) index of the one closest to the origin. If several are equally close, print the smallest index.

**Input:** \`n\` (1 ≤ n ≤ 1000), then \`n\` lines \`x y\` (|x|, |y| ≤ 10^4).
**Output:** the index.

**Example:** input \`3\` / \`1 1\` / \`-2 0\` / \`0 3\` → output \`1\``,
    starter: `${H}
struct Point {
  int x, y;
};

main_program {
  int n;
  cin >> n;
  Point p[1000];
  for (int i = 0; i < n; i++) cin >> p[i].x >> p[i].y;
  // print the index of the closest point
}
`,
    reference: `${H}
struct Point {
  int x, y;
};

long long dist2(Point p) { return (long long)p.x * p.x + (long long)p.y * p.y; }

main_program {
  int n;
  cin >> n;
  Point p[1000];
  for (int i = 0; i < n; i++) cin >> p[i].x >> p[i].y;
  int best = 0;
  for (int i = 1; i < n; i++) if (dist2(p[i]) < dist2(p[best])) best = i;
  cout << best + 1 << endl;
}
`,
    tests: [
      ["3\n1 1\n-2 0\n0 3", "1"],
      ["1\n5 5", "1"],
      ["2\n3 4\n-3 -4", "1"],
      ["4\n10 0\n0 -9\n5 5\n6 -6", "3"],
      ["3\n0 0\n0 0\n1 0", "1"],
    ],
  },

  // ---------- Sorting & searching ----------
  {
    id: "cs101-binary-search",
    topic: "sorting",
    type: "write_function",
    difficulty: "exam",
    title: "Binary search",
    prompt: `Given a sorted array of distinct integers, answer queries: for each value print its 0-based index, or \`-1\` if it isn't there. Use binary search.

**Input:** \`n\` (1 ≤ n ≤ 10^5), then \`n\` sorted distinct integers, then \`q\` (1 ≤ q ≤ 10^5), then \`q\` values.
**Output:** one line per query.

**Example:** input \`5\` / \`1 3 5 7 9\` / \`3\` / \`7 1 4\` → output \`3\`, \`0\`, \`-1\` on separate lines`,
    starter: `${H}
int search(int a[], int n, int x) {
  // return the index of x in a[0..n-1], or -1
  return -1;
}

main_program {
  int n;
  cin >> n;
  int *a = new int[n];
  for (int i = 0; i < n; i++) cin >> a[i];
  int q;
  cin >> q;
  repeat(q) {
    int x;
    cin >> x;
    cout << search(a, n, x) << endl;
  }
  delete[] a;
}
`,
    reference: `${H}
int search(int a[], int n, int x) {
  int lo = 0, hi = n - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == x) return mid;
    if (a[mid] < x) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

main_program {
  int n;
  cin >> n;
  int *a = new int[n];
  for (int i = 0; i < n; i++) cin >> a[i];
  int q;
  cin >> q;
  repeat(q) {
    int x;
    cin >> x;
    cout << search(a, n, x) << endl;
  }
  delete[] a;
}
`,
    tests: [
      ["5\n1 3 5 7 9\n3\n7 1 4", "3\n0\n-1"],
      ["1\n5\n2\n5 6", "0\n-1"],
      ["4\n-10 -5 0 5\n2\n-10 5", "0\n3"],
      ["3\n2 4 6\n1\n1", "-1"],
      ["6\n1 2 3 4 5 6\n3\n6 0 3", "5\n-1\n2"],
    ],
  },
  {
    id: "cs101-bubble-bug",
    topic: "sorting",
    type: "find_bug",
    difficulty: "easy",
    title: "Bubble sort",
    prompt: `This bubble sort should print the numbers in **increasing** order, but it doesn't. Fix it.

**Input:** \`n\` (1 ≤ n ≤ 1000), then \`n\` integers.
**Output:** the sorted numbers, space separated.

**Example:** input \`5\` / \`5 1 4 2 3\` → output \`1 2 3 4 5\``,
    starter: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  for (int i = 0; i < n - 1; i++) {
    for (int j = 0; j < n - 1 - i; j++) {
      if (a[j] < a[j + 1]) {
        int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
      }
    }
  }
  for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? " " : "\\n");
}
`,
    reference: `${H}
main_program {
  int n;
  cin >> n;
  int a[1000];
  for (int i = 0; i < n; i++) cin >> a[i];
  for (int i = 0; i < n - 1; i++) {
    for (int j = 0; j < n - 1 - i; j++) {
      if (a[j] > a[j + 1]) {
        int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
      }
    }
  }
  for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? " " : "\\n");
}
`,
    tests: [
      ["5\n5 1 4 2 3", "1 2 3 4 5"],
      ["1\n9", "9"],
      ["3\n1 2 3", "1 2 3"],
      ["4\n2 2 1 1", "1 1 2 2"],
      ["6\n-1 10 -5 0 3 3", "-5 -1 0 3 3 10"],
    ],
  },
];
